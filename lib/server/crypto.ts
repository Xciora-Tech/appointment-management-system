import "server-only";
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { getEnv } from "@/env";

const key = (purpose: string) => createHash("sha256").update(`${purpose}:${getEnv().APP_SECRET}`).digest();

export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
export const hmac = (purpose: string, s: string) => createHmac("sha256", key(purpose)).update(s).digest("base64url");

export function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function encrypt(plain: string) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key("enc"), iv);
  const data = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return [iv, c.getAuthTag(), data].map((b) => b.toString("base64url")).join(".");
}

export function decrypt(payload: string) {
  const [iv, tag, data] = payload.split(".").map((p) => Buffer.from(p ?? "", "base64url"));
  const d = createDecipheriv("aes-256-gcm", key("enc"), iv!);
  d.setAuthTag(tag!);
  return Buffer.concat([d.update(data!), d.final()]).toString("utf8");
}

/** The manage-booking link needs no storage: id + HMAC. */
export const manageToken = (id: string) => `${id}.${hmac("manage", id).slice(0, 24)}`;
export function readManageToken(token: string) {
  const [id = ""] = token.split(".");
  return /^[a-f\d]{24}$/.test(id) && safeEqual(token, manageToken(id)) ? id : null;
}
