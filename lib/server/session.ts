import "server-only";
import { randomBytes } from "node:crypto";
import { ObjectId } from "mongodb";
import { jwtVerify, SignJWT } from "jose";
import type { NextRequest, NextResponse } from "next/server";
import { getEnv, isProduction } from "@/env";
import { collections } from "@/lib/server/mongodb";
import { safeEqual, sha256 } from "@/lib/server/crypto";
import { clientIp, json, unauthorized } from "@/lib/server/http";
import type { Audience } from "@/lib/server/db-types";

const ACCESS_TTL = 10 * 60;
const LIFETIME_MS: Record<Audience, number> = { customer: 30 * 86_400_000, admin: 12 * 3_600_000 };
const GRACE_MS = 20_000;

const jwtKey = () => new TextEncoder().encode(getEnv().APP_SECRET);

export async function signToken(type: string, payload: Record<string, unknown>, ttlSeconds: number) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256", typ: type })
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + ttlSeconds)
    .sign(jwtKey());
}

export async function readToken(type: string, token: string) {
  try {
    return (await jwtVerify(token, jwtKey(), { algorithms: ["HS256"], typ: type })).payload;
  } catch {
    throw unauthorized("Your session expired. Please try again.");
  }
}

const cookieName = (aud: Audience) => `sb_${aud}_rt`;
export const hintCookie = (aud: Audience) => `sb_${aud}_auth`;

function setCookies(res: NextResponse, aud: Audience, value: string, expires: Date) {
  const base = { secure: isProduction, expires };
  res.cookies.set(cookieName(aud), value, { ...base, httpOnly: true, sameSite: "strict", path: "/api/auth" });
  res.cookies.set(hintCookie(aud), value ? "1" : "", { ...base, sameSite: "lax", path: "/" });
}

async function respond(aud: Audience, userId: ObjectId, sessionId: ObjectId, refresh: string | null, expiresAt: Date) {
  const accessToken = await signToken("at+jwt", { sub: userId.toHexString(), sid: sessionId.toHexString(), aud }, ACCESS_TTL);
  const res = json({ accessToken });
  if (refresh) setCookies(res, aud, `${sessionId.toHexString()}.${refresh}`, expiresAt);
  return res;
}

export async function startSession(req: NextRequest, audience: Audience, userId: ObjectId, identifier: string) {
  const { sessions } = await collections();
  const secret = randomBytes(32).toString("base64url");
  const now = new Date();
  const doc = {
    _id: new ObjectId(), audience, userId, tokenHash: sha256(secret), prevTokenHash: null, rotatedAt: null,
    createdAt: now, expiresAt: new Date(now.getTime() + LIFETIME_MS[audience]), revokedAt: null,
    userAgent: req.headers.get("user-agent")?.slice(0, 200) ?? "", ip: clientIp(req),
  };
  await sessions.insertOne(doc);
  await recordLogin(req, audience, userId, identifier, true, "signed in");
  return respond(audience, userId, doc._id, secret, doc.expiresAt);
}

export async function recordLogin(req: NextRequest, audience: Audience, userId: ObjectId | null, identifier: string, success: boolean, detail: string) {
  const { logins } = await collections();
  await logins.insertOne({
    _id: new ObjectId(), audience, userId, identifier, success, detail,
    ip: clientIp(req), userAgent: req.headers.get("user-agent")?.slice(0, 200) ?? "", at: new Date(),
  });
}

function readCookie(req: NextRequest, aud: Audience) {
  const m = /^([a-f\d]{24})\.([\w-]{43})$/.exec(req.cookies.get(cookieName(aud))?.value ?? "");
  return m ? { id: new ObjectId(m[1]), secret: m[2]! } : null;
}

/** Rotating refresh token with reuse detection (a replayed old token kills the session). */
export async function rotateSession(req: NextRequest, audience: Audience) {
  const cookie = readCookie(req, audience);
  const { sessions } = await collections();
  const s = cookie && (await sessions.findOne({ _id: cookie.id, audience, revokedAt: null, expiresAt: { $gt: new Date() } }));
  if (!cookie || !s) return signedOut(audience, 401);
  const presented = sha256(cookie.secret);

  if (safeEqual(s.tokenHash, presented)) {
    const secret = randomBytes(32).toString("base64url");
    const swapped = await sessions.updateOne(
      { _id: s._id, tokenHash: presented },
      { $set: { tokenHash: sha256(secret), prevTokenHash: presented, rotatedAt: new Date() } },
    );
    return respond(audience, s.userId, s._id, swapped.modifiedCount ? secret : null, s.expiresAt);
  }
  if (s.prevTokenHash && safeEqual(s.prevTokenHash, presented) && Date.now() - (s.rotatedAt?.getTime() ?? 0) < GRACE_MS) {
    return respond(audience, s.userId, s._id, null, s.expiresAt);
  }
  await sessions.updateOne({ _id: s._id }, { $set: { revokedAt: new Date() } });
  return signedOut(audience, 401);
}

function signedOut(audience: Audience, status = 200) {
  const res = json(status === 200 ? { ok: true } : { error: { code: "unauthenticated", message: "Signed out" } }, { status });
  setCookies(res, audience, "", new Date(0));
  return res;
}

export async function endSession(req: NextRequest, audience: Audience) {
  const cookie = readCookie(req, audience);
  if (cookie) {
    const { sessions } = await collections();
    await sessions.updateOne(
      { _id: cookie.id, $or: [{ tokenHash: sha256(cookie.secret) }, { prevTokenHash: sha256(cookie.secret) }] },
      { $set: { revokedAt: new Date() } },
    );
  }
  return signedOut(audience);
}

export async function revokeAll(userId: ObjectId) {
  const { sessions } = await collections();
  await sessions.updateMany({ userId, revokedAt: null }, { $set: { revokedAt: new Date() } });
}

/** Verifies the bearer token AND that its session is still live, so force-logout is immediate. */
export async function authenticate(req: NextRequest, audience: Audience): Promise<ObjectId> {
  const token = req.headers.get("authorization")?.replace(/^Bearer /i, "");
  if (!token) throw unauthorized();
  const claims = await readToken("at+jwt", token);
  if (claims.aud !== audience) throw unauthorized();
  const { sessions } = await collections();
  const live = await sessions.countDocuments({ _id: new ObjectId(String(claims.sid)), revokedAt: null, expiresAt: { $gt: new Date() } });
  if (!live) throw unauthorized("You've been signed out");
  return new ObjectId(String(claims.sub));
}
