import { z } from "zod";
import { badRequest, handler, parseBody } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/auth";
import { imageUrl } from "@/lib/server/cloudinary";
import { collections } from "@/lib/server/mongodb";
import { audit } from "@/lib/server/audit";
import { revokeAll } from "@/lib/server/session";
import { getBusiness } from "@/lib/server/repos/settings";
import { hashPassword, verifyPassword } from "@/lib/password";
import { totals } from "@/lib/policy";
import { addDays, isDate, toLocal, toUtc } from "@/lib/time";

/** Own sign-ins, plus the earnings statement for stylist accounts. ?from&to (YYYY-MM-DD, salon time). */
export const GET = handler(async (req) => {
  const { admin, stylistId } = await requireAdmin(req);
  const { logins, appointments } = await collections();
  const { timezone } = await getBusiness();
  const today = toLocal(new Date(), timezone).date;
  const q = req.nextUrl.searchParams;
  const from = isDate(q.get("from") ?? "") ? q.get("from")! : `${today.slice(0, 8)}01`;
  const to = isDate(q.get("to") ?? "") ? q.get("to")! : today;
  if (from > to) throw badRequest("The start date is after the end date");

  const history = await logins.find({ audience: "admin", userId: admin._id }).sort({ at: -1 }).limit(15).toArray();

  let earnings = null;
  if (stylistId) {
    const done = await appointments
      .find({ stylistId, status: "completed", startAt: { $gte: toUtc(from, 0, timezone), $lt: toUtc(addDays(to, 1), 0, timezone) } })
      .sort({ startAt: 1 })
      .limit(1000)
      .toArray();
    const byService = new Map<string, { name: string; nameBn?: string; count: number; value: number }>();
    for (const a of done) {
      for (const l of a.lines) {
        const cur = byService.get(l.name) ?? { name: l.name, nameBn: l.nameBn, count: 0, value: 0 };
        byService.set(l.name, { ...cur, count: cur.count + 1, value: cur.value + l.price });
      }
    }
    const worth = (a: (typeof done)[number]) => a.lines.reduce((x, l) => x + l.price, 0);
    earnings = {
      from, to, visits: done.length,
      services: done.reduce((s, a) => s + worth(a), 0),
      tips: done.reduce((s, a) => s + a.tip, 0),
      billed: done.reduce((s, a) => s + totals(a).total, 0),
      byService: [...byService.values()].sort((a, b) => b.value - a.value),
      items: done.map((a) => ({
        id: a._id.toHexString(), code: a.code, at: a.startAt.toISOString(), customer: a.customerName,
        services: a.lines.map((l) => ({ name: l.name, nameBn: l.nameBn })), amount: worth(a), tip: a.tip,
      })),
    };
  }
  return {
    twofa: admin.totpEnabled,
    mustChangePassword: !!admin.mustChangePassword,
    logins: history.map((l) => ({ id: l._id.toHexString(), success: l.success, detail: l.detail, ip: l.ip, userAgent: l.userAgent, at: l.at.toISOString() })),
    earnings,
  };
});

const schema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  email: z.email().optional(),
  avatar: imageUrl.optional(),
  currentPassword: z.string().max(200).optional(),
  newPassword: z.string().min(10, "Use at least 10 characters").max(200).optional(),
});

export const PUT = handler(async (req) => {
  const { admin } = await requireAdmin(req);
  const input = await parseBody(req, schema);
  const { admins, settings } = await collections();
  const set: Record<string, unknown> = {};
  if (input.name !== undefined) set.name = input.name;
  if (input.avatar !== undefined) set.avatar = input.avatar;
  if (input.email !== undefined && input.email.toLowerCase() !== admin.email) {
    const email = input.email.toLowerCase();
    const exists = await admins.findOne({ email, _id: { $ne: admin._id } });
    if (exists) throw badRequest("That email already has an account");
    set.email = email;
  }
  if (input.newPassword) {
    if (!input.currentPassword || !(await verifyPassword(input.currentPassword, admin.passwordHash))) throw badRequest("Your current password is wrong");
    set.passwordHash = await hashPassword(input.newPassword);
    set.mustChangePassword = false;
  }
  if (Object.keys(set).length) await admins.updateOne({ _id: admin._id }, { $set: set });
  if (set.passwordHash) {
    // Setup is done: remove the temporary credentials and force every device to sign in again.
    await settings.deleteOne({ _id: "setup" });
    await revokeAll(admin._id);
    await audit("password_change", admin.email, admin.email);
  }
  return { signedOut: !!set.passwordHash };
});
