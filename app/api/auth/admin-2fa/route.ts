import { ObjectId } from "mongodb";
import { z } from "zod";
import { handler, parseBody, unauthorized } from "@/lib/server/http";
import { rateLimit } from "@/lib/server/rate-limit";
import { collections } from "@/lib/server/mongodb";
import { readToken, recordLogin, startSession } from "@/lib/server/session";
import { decrypt } from "@/lib/server/crypto";
import { verifyTotp } from "@/lib/totp";

export const POST = handler(async (req) => {
  const input = await parseBody(req, z.object({ challenge: z.string(), code: z.string().regex(/^\d{6}$/, "Enter the 6-digit code") }));
  const { sub } = await readToken("2fa", input.challenge);
  const id = new ObjectId(String(sub));
  await rateLimit(`2fa:${id}`, 6, 300);
  const { admins } = await collections();
  const admin = await admins.findOne({ _id: id, status: "active" });
  const step = admin?.totpSecret ? verifyTotp(decrypt(admin.totpSecret), input.code) : null;
  // Each code works once.
  const used = step !== null && (await admins.updateOne({ _id: id, totpLastStep: { $lt: step } }, { $set: { totpLastStep: step, totpEnabled: true } })).modifiedCount;
  if (!admin || !used) {
    await recordLogin(req, "admin", id, admin?.email ?? "", false, "wrong 2FA code");
    throw unauthorized("That code is wrong or already used. Wait for the next one.");
  }
  return startSession(req, "admin", id, admin.email);
});
