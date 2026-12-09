import { z } from "zod";
import { forbidden, handler, notFound, oid, parseBody } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/auth";
import { cancelAppointment, editAppointment, getAppointment, recordPayment, rescheduleAppointment, setStatus, settleRefund } from "@/lib/server/repos/appointments";
import { toAppointment } from "@/lib/server/serialize";
import { STATUSES } from "@/lib/policy";

export const GET = handler(async (req, { id }) => {
  const ctx = await requireAdmin(req, "appointments.view");
  const a = await getAppointment(oid(id!));
  if (ctx.stylistId && !a.stylistId.equals(ctx.stylistId)) throw notFound("Booking not found");
  return toAppointment(a, { staff: true });
});

const reason = z.string().trim().min(3, "A reason is required").max(300);
const method = z.enum(["cash", "bkash", "nagad"]);
const trxId = z.string().trim().max(60).default("");
const money = z.number().int().min(0).max(100_000_000);

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("status"), status: z.enum(STATUSES) }),
  z.object({ action: z.literal("cancel"), by: z.enum(["salon", "customer"]), override: z.boolean().default(false), reason }),
  z.object({ action: z.literal("reschedule"), date: z.string(), startMin: z.number().int(), stylistId: z.string().optional(), reason }),
  z.object({ action: z.literal("edit"), notes: z.string().max(500).optional(), serviceIds: z.array(z.string()).min(1).optional(), reason }),
  z.object({ action: z.literal("adjust"), discount: money, tip: money }),
  z.object({ action: z.literal("payment"), amount: money.min(1), method, trxId, note: z.string().max(200).default(""), key: z.string().min(8).max(80) }),
  z.object({ action: z.literal("refund"), paymentId: z.string(), method, trxId }),
]);

export const POST = handler(async (req, { id }) => {
  const ctx = await requireAdmin(req, "appointments.view");
  const input = await parseBody(req, schema);
  const a = await getAppointment(oid(id!));
  const actor = ctx.admin.email;
  if (ctx.stylistId) {
    // Stylists see their own bookings and move them along (start, complete); money and changes stay with the front desk.
    if (!a.stylistId.equals(ctx.stylistId)) throw notFound("Booking not found");
    if (input.action !== "status") throw forbidden("Stylist accounts can only update the status");
  }

  const run = () => {
    switch (input.action) {
      case "status":
        ctx.require("appointments.edit");
        return setStatus(a, input.status, actor);
      case "cancel":
        ctx.require("appointments.edit");
        // Waiving the cutoff is an approval.
        if (input.override) ctx.require("appointments.approve");
        return cancelAppointment(a, { ...input, actor });
      case "reschedule":
        ctx.require("appointments.edit");
        return rescheduleAppointment(a, { ...input, by: "salon", actor });
      case "edit":
        ctx.require("appointments.edit");
        return editAppointment(a, input, actor);
      case "adjust":
        ctx.require("payments.edit");
        return editAppointment(a, { ...input, reason: "invoice adjustment" }, actor);
      case "payment":
        ctx.require("payments.create");
        return recordPayment(a, input, actor);
      case "refund":
        ctx.require("payments.approve");
        return settleRefund(a, input, actor);
    }
  };
  return toAppointment(await run(), { staff: true });
});
