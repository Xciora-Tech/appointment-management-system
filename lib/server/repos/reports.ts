import "server-only";
import type { ObjectId } from "mongodb";
import { collections } from "@/lib/server/mongodb";
import { badRequest } from "@/lib/server/http";
import { getBusiness } from "@/lib/server/repos/settings";
import { toAppointment } from "@/lib/server/serialize";
import { totals, type Status } from "@/lib/policy";
import { addDays, isDate, toLocal, toUtc } from "@/lib/time";
import type { DashboardData, ReportData } from "@/types";

export async function dailyData(requested?: string, stylistId: ObjectId | null = null): Promise<{ dashboard: DashboardData; report: ReportData }> {
  const business = await getBusiness();
  const date = requested ?? toLocal(new Date(), business.timezone).date;
  if (!isDate(date)) throw badRequest("Invalid date");
  const from = toUtc(date, 0, business.timezone);
  const to = toUtc(addDays(date, 1), 0, business.timezone);
  const { appointments, notifications } = await collections();
  const mine = stylistId ? { stylistId } : {};

  const [day, moved, failedMessages] = await Promise.all([
    appointments.find({ startAt: { $gte: from, $lt: to }, ...mine }).sort({ startAt: 1 }).toArray(),
    // Cash closing goes by when money moved, not when the visit is.
    stylistId ? Promise.resolve([]) : appointments.find({ "payments.paidAt": { $gte: from, $lt: to } }).toArray(),
    notifications.countDocuments({ status: "failed" }),
  ]);

  const entries: ReportData["entries"] = moved.flatMap((a) =>
    a.payments
      .filter((p) => p.status === "done" && p.paidAt && p.paidAt >= from && p.paidAt < to)
      .map((p) => ({ code: a.code, customer: a.customerName, kind: p.kind, method: p.method, trxId: p.trxId, amount: p.amount, at: p.paidAt!.toISOString(), by: p.by })),
  ).sort((a, b) => a.at.localeCompare(b.at));

  const cash = ["cash", "bkash", "nagad"].map((method) => {
    const sum = (kind: string) => entries.filter((e) => e.method === method && e.kind === kind).reduce((s, e) => s + e.amount, 0);
    const received = sum("payment");
    const refunded = sum("refund");
    return { method, received, refunded, net: received - refunded };
  });

  const counts: Partial<Record<Status, number>> = {};
  for (const a of day) counts[a.status] = (counts[a.status] ?? 0) + 1;

  const live = day.filter((a) => a.status !== "cancelled" && a.status !== "no_show");
  const group = (rows: { name: string; value: number }[]) =>
    [...rows.reduce((m, r) => {
      const cur = m.get(r.name) ?? { name: r.name, count: 0, value: 0 };
      return m.set(r.name, { name: r.name, count: cur.count + 1, value: cur.value + r.value });
    }, new Map<string, { name: string; count: number; value: number }>()).values()].sort((a, b) => b.value - a.value);

  const completed = day.filter((a) => a.status === "completed");
  const billed = completed.reduce((s, a) => s + totals(a).total, 0);

  return {
    dashboard: {
      date, counts, scoped: !!stylistId, failedMessages: stylistId ? 0 : failedMessages,
      collected: cash.reduce((s, c) => s + c.received, 0),
      refunded: cash.reduce((s, c) => s + c.refunded, 0),
      completedValue: billed,
      expected: live.reduce((s, a) => s + totals(a).total, 0),
      appointments: day.map((a) => toAppointment(a, { staff: true })),
    },
    report: {
      date, counts, cash, entries, billed,
      byService: group(live.flatMap((a) => a.lines.map((l) => ({ name: l.name, value: l.price })))),
      byStylist: group(live.map((a) => ({ name: a.stylistName, value: totals(a).total }))),
    },
  };
}
