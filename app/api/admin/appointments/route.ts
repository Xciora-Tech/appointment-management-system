import { z } from "zod";
import type { Filter } from "mongodb";
import { badRequest, forbidden, handler, oid, parseBody } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/auth";
import { collections } from "@/lib/server/mongodb";
import { bookDirect, upsertCustomer } from "@/lib/server/repos/appointments";
import { getBusiness } from "@/lib/server/repos/settings";
import { toAppointment } from "@/lib/server/serialize";
import { normalizePhone } from "@/lib/phone";
import { STATUSES, type Status } from "@/lib/policy";
import { addDays, isDate, toUtc } from "@/lib/time";
import type { AppointmentDoc } from "@/lib/server/db-types";

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Calendar and list share this: ?from&to&status&stylistId&q */
export const GET = handler(async (req) => {
  const ctx = await requireAdmin(req, "appointments.view");
  const p = req.nextUrl.searchParams;
  const { timezone } = await getBusiness();
  const filter: Filter<AppointmentDoc> = {};
  const from = p.get("from");
  const to = p.get("to");
  if (from && isDate(from)) filter.startAt = { $gte: toUtc(from, 0, timezone) };
  if (to && isDate(to)) filter.startAt = { ...(filter.startAt as object), $lt: toUtc(addDays(to, 1), 0, timezone) };
  const status = p.get("status") as Status | null;
  if (status && STATUSES.includes(status)) filter.status = status;
  if (p.get("stylistId")) filter.stylistId = oid(p.get("stylistId")!);
  // A stylist's account only ever sees its own bookings, whatever the request says.
  if (ctx.stylistId) filter.stylistId = ctx.stylistId;
  const q = p.get("q")?.trim().slice(0, 50);
  if (q) {
    const re = new RegExp(escape(q.replace(/^0(?=1)/, "")), "i");
    filter.$or = [{ code: re }, { customerName: re }, { phone: re }];
  }
  const { appointments } = await collections();
  const docs = await appointments.find(filter).sort({ startAt: from ? 1 : -1 }).limit(500).toArray();
  return docs.map((a) => toAppointment(a, { staff: true }));
});

const schema = z.object({
  phone: z.string(),
  name: z.string().trim().min(2, "Enter the client's name").max(80),
  source: z.enum(["walkin", "phone"]),
  serviceIds: z.array(z.string()).min(1),
  stylistId: z.string().default("any"),
  date: z.string(),
  startMin: z.number().int().min(0).max(1439),
  notes: z.string().trim().max(500).default(""),
  idempotencyKey: z.string().min(8).max(80),
});

export const POST = handler(async (req) => {
  const { admin, stylistId } = await requireAdmin(req, "appointments.create");
  if (stylistId) throw forbidden("Stylist accounts can't create bookings");
  const input = await parseBody(req, schema);
  const phone = normalizePhone(input.phone);
  if (!phone) throw badRequest("Enter a valid Bangladeshi mobile number");
  const customer = await upsertCustomer(phone, input.name);
  const a = await bookDirect({ ...input, customer, actor: admin.email, idempotencyKey: `staff:${input.idempotencyKey}` });
  return toAppointment(a, { staff: true });
});
