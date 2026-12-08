/** Pure booking rules: totals, cancellation refunds and reschedule eligibility. */
export interface PolicyLine {
  price: number;
  deposit: number;
  cancelWindowHours: number;
  refundLate: boolean;
  rescheduleEnabled: boolean;
  rescheduleLimit: number;
}

export interface Payment {
  kind: "payment" | "refund";
  amount: number;
  status: "done" | "due";
}

export function totals(a: { lines: { price: number }[]; discount: number; taxPercent: number; tip: number; payments: Payment[]; status: string }) {
  const subtotal = a.lines.reduce((s, l) => s + l.price, 0);
  const discount = Math.min(a.discount, subtotal);
  const tax = Math.round(((subtotal - discount) * a.taxPercent) / 100);
  const total = subtotal - discount + tax + a.tip;
  const sum = (kind: Payment["kind"], status: Payment["status"]) =>
    a.payments.filter((p) => p.kind === kind && p.status === status).reduce((s, p) => s + p.amount, 0);
  const paid = sum("payment", "done");
  const refunded = sum("refund", "done");
  const refundDue = sum("refund", "due");
  const balance = a.status === "cancelled" || a.status === "no_show" ? 0 : total - paid + refunded + refundDue;
  return { subtotal, discount, tax, total, paid, refunded, refundDue, balance };
}

const hoursUntil = (startAt: Date, now: Date) => (startAt.getTime() - now.getTime()) / 3_600_000;

/**
 * What a customer gets back if they cancel now. Each service's deposit is
 * judged against its own window; money paid beyond the deposits is always returned.
 */
export function cancellationQuote(lines: PolicyLine[], startAt: Date, paid: number, now = new Date()) {
  const hours = hoursUntil(startAt, now);
  const withheldDeposits = lines
    .filter((l) => hours < l.cancelWindowHours && !l.refundLate)
    .reduce((s, l) => s + l.deposit, 0);
  const withheld = Math.min(paid, withheldDeposits);
  return {
    paid,
    refund: paid - withheld,
    withheld,
    late: lines.some((l) => hours < l.cancelWindowHours),
    windowHours: Math.max(0, ...lines.map((l) => l.cancelWindowHours)),
  };
}

/** Customer self-service reschedule. Blocked inside the cancellation window so it can't dodge a forfeit. */
export function rescheduleCheck(lines: PolicyLine[], startAt: Date, count: number, now = new Date()): { ok: boolean; reason: string; left: number } {
  const limit = Math.min(...lines.map((l) => l.rescheduleLimit));
  const left = Math.max(0, limit - count);
  const window = Math.max(0, ...lines.map((l) => l.cancelWindowHours));
  if (!lines.every((l) => l.rescheduleEnabled)) return { ok: false, reason: "Rescheduling isn't available for this booking", left: 0 };
  if (left === 0) return { ok: false, reason: "Reschedule limit reached", left };
  if (hoursUntil(startAt, now) < window) return { ok: false, reason: `Rescheduling closes ${window}h before the appointment`, left };
  return { ok: true, reason: "", left };
}

export const STATUSES = ["pending", "booked", "confirmed", "checked_in", "in_progress", "completed", "cancelled", "no_show"] as const;
export type Status = (typeof STATUSES)[number];
/** Forward moves an admin can make; "cancelled" goes through the cancel action, which needs a reason. */
export const NEXT_STATUS: Record<Status, Status[]> = {
  pending: [],
  booked: ["confirmed", "checked_in", "no_show"],
  confirmed: ["checked_in", "no_show"],
  checked_in: ["in_progress", "completed"],
  in_progress: ["completed"],
  completed: [],
  cancelled: [],
  no_show: [],
};
export const OPEN_STATUSES: Status[] = ["pending", "booked", "confirmed"];
