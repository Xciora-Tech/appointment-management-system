import "server-only";
import { cancellationQuote, OPEN_STATUSES, rescheduleCheck, totals } from "@/lib/policy";
import { manageToken } from "@/lib/server/crypto";
import type { AppointmentDoc } from "@/lib/server/db-types";
import type { AppointmentView } from "@/types";

export function toAppointment(a: AppointmentDoc, opts: { staff?: boolean } = {}): AppointmentView {
  const t = totals(a);
  const open = OPEN_STATUSES.includes(a.status) && a.startAt > new Date();
  return {
    id: a._id.toHexString(),
    code: a.code,
    token: manageToken(a._id.toHexString()),
    customerId: a.customerId.toHexString(),
    customerName: a.customerName,
    phone: a.phone,
    stylistId: a.stylistId.toHexString(),
    stylistName: a.stylistName,
    startAt: a.startAt.toISOString(),
    endAt: a.endAt.toISOString(),
    status: a.status,
    source: a.source,
    notes: a.notes,
    trxClaim: a.trxClaim,
    lines: a.lines.map((l) => ({ ...l, serviceId: l.serviceId.toHexString() })),
    deposit: a.lines.reduce((s, l) => s + l.deposit, 0),
    taxPercent: a.taxPercent,
    tip: a.tip,
    totals: t,
    payments: a.payments.map((p) => ({
      id: p.id, kind: p.kind, amount: p.amount, status: p.status, method: p.method, trxId: p.trxId,
      note: opts.staff ? p.note : "", at: p.at.toISOString(),
    })),
    history: opts.staff ? a.history.map((h) => ({ ...h, at: h.at.toISOString() })) : [],
    cancel: open ? cancellationQuote(a.lines, a.startAt, Math.max(0, t.paid - t.refunded - t.refundDue)) : null,
    reschedule: open ? rescheduleCheck(a.lines, a.startAt, a.rescheduleCount) : null,
  };
}
