import QRCode from "qrcode";
import { z } from "zod";
import { handler, parseBody, unauthorized } from "@/lib/server/http";
import { rateLimit } from "@/lib/server/rate-limit";
import { requireAdmin } from "@/lib/server/auth";
import { collections } from "@/lib/server/mongodb";
import { decrypt, encrypt } from "@/lib/server/crypto";
import { getBusiness } from "@/lib/server/repos/settings";
import { newTotpSecret, otpauthUrl, verifyTotp } from "@/lib/totp";
import { audit } from "@/lib/server/audit";

/** Start 2FA enrolment (returns QR) or confirm it with a code. */
export const POST = handler(async (req) => {
  const { admin } = await requireAdmin(req);
  await rateLimit(`2fa-enable:${admin._id}`, 10, 300);
  const input = await parseBody(req, z.object({ code: z.string().optional() }));
  const { admins } = await collections();

  if (!input.code) {
    const secret = newTotpSecret();
    await admins.updateOne({ _id: admin._id }, { $set: { totpSecret: encrypt(secret), totpEnabled: false, totpLastStep: 0 } });
    const { name } = await getBusiness();
    return { secret, qr: await QRCode.toDataURL(otpauthUrl(secret, admin.email, name), { margin: 1, width: 220 }) };
  }

  const fresh = await admins.findOne({ _id: admin._id });
  const step = fresh?.totpSecret ? verifyTotp(decrypt(fresh.totpSecret), input.code) : null;
  if (step === null) throw unauthorized("That code is wrong. Wait for the next one.");
  await admins.updateOne({ _id: admin._id }, { $set: { totpEnabled: true, totpLastStep: step } });
  await audit("2fa_enable", admin.email, admin.email);
  return { enabled: true };
});
