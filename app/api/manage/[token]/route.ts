import { z } from "zod";
import { clientIp, handler, notFound, oid, parseBody } from "@/lib/server/http";
import { rateLimit } from "@/lib/server/rate-limit";
import { readManageToken } from "@/lib/server/crypto";
import { cancelAppointment, getAppointment, rescheduleAppointment } from "@/lib/server/repos/appointments";
import { availability } from "@/lib/server/repos/availability";
import { toAppointment } from "@/lib/server/serialize";
import type { NextRequest } from "next/server";

/** The signed link from the SMS: view, cancel or reschedule without logging in. */
async function load(req: NextRequest, token: string) {
  await rateLimit(`manage:${clientIp(req)}`, 120, 600);
  const id = readManageToken(token);
  if (!id) throw notFound("This link isn't valid");
  return getAppointment(oid(id));
}

export const GET = handler(async (req, { token }) => {
  const a = await load(req, token!);
  const date = req.nextUrl.searchParams.get("date");
  if (!date) return toAppointment(a);
  if (!toAppointment(a).reschedule?.ok) return { slots: [] };
  return {
    slots: await availability({ date, serviceIds: a.lines.map((l) => l.serviceId.toHexString()), stylistId: a.stylistId.toHexString(), ignoreOwner: a._id }),
  };
});

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("cancel"), reason: z.string().trim().max(300).default(""), expectedRefund: z.number().int() }),
  z.object({ action: z.literal("reschedule"), date: z.string(), startMin: z.number().int().min(0).max(1439) }),
]);

export const POST = handler(async (req, { token }) => {
  const a = await load(req, token!);
  const input = await parseBody(req, schema);
  const actor = `customer:${a.phone}`;
  if (input.action === "reschedule") {
    return toAppointment(await rescheduleAppointment(a, { ...input, by: "customer", actor, reason: "" }));
  }
  const quote = toAppointment(a).cancel;
  // Never refund less than what the customer was just shown.
  if (quote && quote.refund !== input.expectedRefund) {
    return Response.json({ error: { code: "quote_changed", message: "The refund amount changed. Please review it again." } }, { status: 409 });
  }
  return toAppointment(await cancelAppointment(a, { by: "customer", actor, reason: input.reason }));
});
