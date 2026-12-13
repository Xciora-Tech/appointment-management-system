import { z } from "zod";
import { clientIp, handler, parseBody, unauthorized } from "@/lib/server/http";
import { rateLimit } from "@/lib/server/rate-limit";
import { collections } from "@/lib/server/mongodb";
import { recordLogin, signToken, startSession } from "@/lib/server/session";
import { hashPassword, verifyPassword } from "@/lib/password";

const schema = z.object({ email: z.string().max(120), password: z.string().max(200) });
let dummy: Promise<string> | undefined;

/** Step 1 of sign-in. If 2FA is enabled, returns a challenge; otherwise signs in. */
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
  if (admin.totpEnabled) {
    const challenge = await signToken("2fa", { sub: admin._id.toHexString() }, 300);
    return { challenge, need2fa: true };
  }
  return startSession(req, "admin", admin._id, admin.email);
});
