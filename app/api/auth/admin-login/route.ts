import QRCode from "qrcode";
import { z } from "zod";
import { clientIp, handler, parseBody, unauthorized } from "@/lib/server/http";
import { rateLimit } from "@/lib/server/rate-limit";
import { collections } from "@/lib/server/mongodb";
import { recordLogin, signToken } from "@/lib/server/session";
import { decrypt, encrypt } from "@/lib/server/crypto";
import { getBusiness } from "@/lib/server/repos/settings";
import { hashPassword, verifyPassword } from "@/lib/password";
import { newTotpSecret, otpauthUrl } from "@/lib/totp";

const schema = z.object({ email: z.string().max(120), password: z.string().max(200) });
let dummy: Promise<string> | undefined;

/** Step 1 of the mandatory two-factor sign-in. */
export const POST = handler(async (req) => {
  const input = await parseBody(req, schema);
  const email = input.email.trim().toLowerCase();
  await rateLimit(`admin-login:${clientIp(req)}`, 20, 900);
  await rateLimit(`admin-login:${email}`, 8, 900);
  const { admins } = await collections();
  const admin = await admins.findOne({ email });
  // Always spend the hashing time so response timing doesn't reveal which emails exist.
  const ok = await verifyPassword(input.password, admin?.passwordHash ?? (await (dummy ??= hashPassword("not-a-password"))));
  if (!admin || !ok || admin.status !== "active") {
    await recordLogin(req, "admin", admin?._id ?? null, email, false, admin && ok ? "account suspended" : "wrong password");
    throw unauthorized("Wrong email or password");
  }
  const challenge = await signToken("2fa", { sub: admin._id.toHexString() }, 300);
  if (admin.totpEnabled) return { challenge };

  // First sign-in: enrol an authenticator app.
  const secret = admin.totpSecret ? decrypt(admin.totpSecret) : newTotpSecret();
  if (!admin.totpSecret) await admins.updateOne({ _id: admin._id }, { $set: { totpSecret: encrypt(secret) } });
  const { name } = await getBusiness();
  return { challenge, enroll: { secret, qr: await QRCode.toDataURL(otpauthUrl(secret, email, name), { margin: 1, width: 220 }) } };
});
