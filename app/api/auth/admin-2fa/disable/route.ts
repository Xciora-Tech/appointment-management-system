import { z } from "zod";
import { badRequest, handler, parseBody } from "@/lib/server/http";
import { rateLimit } from "@/lib/server/rate-limit";
import { requireAdmin } from "@/lib/server/auth";
import { collections } from "@/lib/server/mongodb";
import { verifyPassword } from "@/lib/password";
import { audit } from "@/lib/server/audit";

/** Turn 2FA off (requires the current password). */
export const POST = handler(async (req) => {
  const { admin } = await requireAdmin(req);
  await rateLimit(`2fa-disable:${admin._id}`, 10, 300);
  const input = await parseBody(req, z.object({ password: z.string().min(1).max(200) }));
  if (!(await verifyPassword(input.password, admin.passwordHash))) throw badRequest("Your current password is wrong");
  const { admins } = await collections();
  await admins.updateOne({ _id: admin._id }, { $set: { totpEnabled: false, totpSecret: null, totpLastStep: 0 } });
  await audit("2fa_disable", admin.email, admin.email);
  return { enabled: false };
});
