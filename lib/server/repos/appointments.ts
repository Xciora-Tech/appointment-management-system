import "server-only";
import { randomBytes, randomUUID } from "node:crypto";
import { MongoServerError, ObjectId } from "mongodb";
import { collections } from "@/lib/server/mongodb";
import { badRequest, conflict, forbidden, notFound } from "@/lib/server/http";
import { audit } from "@/lib/server/audit";
import { notify } from "@/lib/server/notifications";
import { getBusiness } from "@/lib/server/repos/settings";
import { acquireLocks, candidates, findHold, loadServices, releaseLocks, reserve } from "@/lib/server/repos/availability";
import { cancellationQuote, NEXT_STATUS, OPEN_STATUSES, rescheduleCheck, totals, type Status } from "@/lib/policy";
import { visitLength } from "@/lib/slots";
import { fmtDateTime, toUtc } from "@/lib/time";
import type { AppointmentDoc, CustomerDoc, LineDoc, PaymentDoc, ServiceDoc } from "@/lib/server/db-types";

const toLine = (s: ServiceDoc): LineDoc => ({
  serviceId: s._id, name: s.name, nameBn: s.nameBn, durationMin: s.durationMin, bufferMin: s.bufferMin, price: s.price,
  // The policy is snapshotted: later rule changes don't rewrite an agreed booking.
  deposit: Math.min(s.deposit, s.price), cancelWindowHours: s.cancelWindowHours, refundLate: s.refundLate,
  rescheduleEnabled: s.rescheduleEnabled, rescheduleLimit: s.rescheduleLimit,
});

const newCode = () => {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return `SB-${Array.from(randomBytes(6), (b) => alphabet[b % alphabet.length]).join("")}`;
};

/** Client records are created automatically from bookings, keyed by phone. */
export async function upsertCustomer(phone: string, name: string, language: "en" | "bn" = "en"): Promise<CustomerDoc> {
  const { customers } = await collections();
  const doc = await customers.findOneAndUpdate(
    { phone },
    { $setOnInsert: { _id: new ObjectId(), name, email: "", language, allergies: "", preferences: "", status: "active", createdAt: new Date() } },
    { upsert: true, returnDocument: "after" },
  );
  if (doc && !doc.name && name) {
    await customers.updateOne({ _id: doc._id }, { $set: { name } });
    doc.name = name;
  }
  return doc!;
}

interface Common {
  customer: CustomerDoc;
  notes: string;
  idempotencyKey: string;
  source: AppointmentDoc["source"];
  actor: string;
  trxClaim?: string;
}

async function insert(input: Common & {
  id: ObjectId; services: ServiceDoc[]; stylist: { _id: ObjectId; name: string }; startAt: Date; endAt: Date; busyUntil: Date; status: Status;
}) {
  const business = await getBusiness();
  const { appointments } = await collections();
  const now = new Date();
  const doc: AppointmentDoc = {
    _id: input.id, code: newCode(), customerId: input.customer._id, customerName: input.customer.name, phone: input.customer.phone,
    stylistId: input.stylist._id, stylistName: input.stylist.name, startAt: input.startAt, endAt: input.endAt, busyUntil: input.busyUntil,
    lines: input.services.map(toLine), status: input.status, source: input.source, notes: input.notes, trxClaim: input.trxClaim ?? "",
    discount: 0, taxPercent: business.taxPercent, tip: 0, payments: [], rescheduleCount: 0,
    history: [{ status: input.status, at: now, by: input.actor, note: "Created" }],
    version: 1, idempotencyKey: input.idempotencyKey, createdAt: now, updatedAt: now,
  };
  await appointments.insertOne(doc);
  return doc;
}

async function replay(idempotencyKey: string) {
  const { appointments } = await collections();
  return appointments.findOne({ idempotencyKey });
}

/** Online booking: turns the caller's 10-minute hold into an appointment. */
export async function bookFromHold(input: Omit<Common, "source" | "actor"> & { holdId: string; secret: string }) {
  const key = `${input.customer._id.toHexString()}:${input.idempotencyKey}`;
  const existing = await replay(key);
  if (existing) return existing;

  const hold = await findHold(input.holdId, input.secret);
  if (!hold) throw conflict("Your 10-minute hold expired. Please pick the time again.", "hold_expired");
  const services = await loadServices(hold.serviceIds.map(String));
  const { service, busy } = visitLength(services);
  const { holds, locks, stylists } = await collections();
  const stylist = await stylists.findOne({ _id: hold.stylistId, active: true });
  if (!stylist) throw conflict("That stylist is no longer available", "slot_taken");

  // Claim the hold exactly once, then make its locks permanent.
  if (!(await holds.deleteOne({ _id: hold._id })).deletedCount) throw conflict("This hold was already used", "hold_expired");
  const busyUntil = new Date(hold.startAt.getTime() + busy * 60_000);
  try {
    // Drop the expiry first so TTL can't remove units, then make sure none are missing.
    await locks.updateMany({ ownerId: hold._id }, { $unset: { expiresAt: "" } });
    await acquireLocks(hold._id, stylist._id, hold.startAt, busyUntil);
    const needsDeposit = services.some((s) => s.deposit > 0);
    const doc = await insert({
      ...input, idempotencyKey: key, id: hold._id, services, stylist, startAt: hold.startAt,
      endAt: new Date(hold.startAt.getTime() + service * 60_000), busyUntil,
      status: needsDeposit ? "pending" : "booked", source: "online", actor: `customer:${input.customer.phone}`,
    });
    await notify(doc, "created");
    return doc;
  } catch (err) {
    await releaseLocks(hold._id);
    throw err;
  }
}

/** Walk-in and phone bookings by staff. */
export async function bookDirect(input: Common & { serviceIds: string[]; stylistId: string; date: string; startMin: number }) {
  const existing = await replay(input.idempotencyKey);
  if (existing) return existing;
  const services = await loadServices(input.serviceIds);
  const id = new ObjectId();
  const r = await reserve({ ...input, ownerId: id, services, admin: true });
  try {
    const doc = await insert({ ...input, id, services, stylist: r.stylist, startAt: r.startAt, endAt: r.endAt, busyUntil: r.busyUntil, status: "booked" });
    await notify(doc, "created");
    return doc;
  } catch (err) {
    await releaseLocks(id);
    if (err instanceof MongoServerError && err.code === 11000) {
      const again = await replay(input.idempotencyKey);
      if (again) return again;
    }
    throw err;
  }
}

export async function getAppointment(id: ObjectId) {
  const { appointments } = await collections();
  const a = await appointments.findOne({ _id: id });
  if (!a) throw notFound("Booking not found");
  return a;
}

/** Optimistic concurrency: the write only lands if nobody changed the booking meanwhile. */
async function save(a: AppointmentDoc, set: Partial<AppointmentDoc>, history?: { status: string; by: string; note: string }) {
  const { appointments } = await collections();
  const next = await appointments.findOneAndUpdate(
    { _id: a._id, version: a.version },
    {
      $set: { ...set, updatedAt: new Date() },
      $inc: { version: 1 },
      ...(history ? { $push: { history: { ...history, at: new Date() } } } : {}),
    },
    { returnDocument: "after" },
  );
  if (!next) throw conflict("This booking was just changed by someone else. Refresh and try again.");
  return next;
}

/** After a failed change, make the chair locks match whatever the booking now says. */
async function resyncLocks(id: ObjectId) {
  const a = await getAppointment(id);
  if (a.status === "cancelled" || a.status === "no_show") return releaseLocks(id);
  await releaseLocks(id, await acquireLocks(id, a.stylistId, a.startAt, a.busyUntil));
}

const payment = (p: Partial<PaymentDoc> & Pick<PaymentDoc, "kind" | "amount" | "status" | "by">): PaymentDoc => ({
  id: randomUUID(), key: randomUUID(), method: "", trxId: "", note: "", at: new Date(), paidAt: p.status === "done" ? new Date() : null, ...p,
});

export async function cancelAppointment(
  a: AppointmentDoc,
  opts: { by: "customer" | "salon"; actor: string; reason: string; override?: boolean },
) {
  const cancellable: Status[] = opts.by === "customer" ? OPEN_STATUSES : [...OPEN_STATUSES, "checked_in", "in_progress"];
  if (!cancellable.includes(a.status)) throw conflict("This booking can no longer be cancelled");
  if (opts.by === "customer" && a.startAt <= new Date()) throw conflict("This appointment has already started");

  const t = totals(a);
  const paid = Math.max(0, t.paid - t.refunded - t.refundDue);
  const quote = cancellationQuote(a.lines, a.startAt, paid);
  // The salon cancelling, or an approved override, refunds everything.
  const refund = opts.by === "salon" || opts.override ? paid : quote.refund;
  const note = [`Cancelled by ${opts.by}`, opts.override ? "(cutoff overridden)" : "", opts.reason].filter(Boolean).join(" ");
  const next = await save(
    a,
    {
      status: "cancelled",
      payments: refund > 0
        ? [...a.payments, payment({ kind: "refund", amount: refund, status: "due", by: opts.actor, note })]
        : a.payments,
    },
    { status: "cancelled", by: opts.actor, note },
  );
  await releaseLocks(a._id);
  if (opts.override) await audit("refund_override", opts.actor, a.code, `${opts.reason} (policy ${quote.refund}, refunded ${refund})`);
  await notify(next, "cancelled", refund);
  return next;
}

export async function rescheduleAppointment(
  a: AppointmentDoc,
  opts: { date: string; startMin: number; stylistId?: string; by: "customer" | "salon"; actor: string; reason: string },
) {
  if (!OPEN_STATUSES.includes(a.status)) throw conflict("This booking can no longer be rescheduled");
  if (opts.by === "customer") {
    const check = rescheduleCheck(a.lines, a.startAt, a.rescheduleCount);
    if (!check.ok) throw forbidden(check.reason);
  }
  const lengths = visitLength(a.lines);
  const services = a.lines.map((l) => ({ ...l, _id: l.serviceId })) as unknown as ServiceDoc[];
  const { business, stylists } = await candidates({
    date: opts.date, startMin: opts.startMin, services, stylistId: opts.stylistId || a.stylistId.toHexString(),
    admin: opts.by === "salon", ignoreOwner: a._id,
  });
  const stylist = stylists[0]!;
  const startAt = toUtc(opts.date, opts.startMin, business.timezone);
  const busyUntil = new Date(startAt.getTime() + lengths.busy * 60_000);

  const newKeys = await acquireLocks(a._id, stylist._id, startAt, busyUntil);
  let next: AppointmentDoc;
  try {
    next = await save(
      a,
      {
        startAt, busyUntil, endAt: new Date(startAt.getTime() + lengths.service * 60_000),
        stylistId: stylist._id, stylistName: stylist.name,
        rescheduleCount: a.rescheduleCount + (opts.by === "customer" ? 1 : 0),
      },
      { status: a.status, by: opts.actor, note: `Rescheduled to ${fmtDateTime(startAt, business.timezone)} ${opts.reason}`.trim() },
    );
  } catch (err) {
    await resyncLocks(a._id);
    throw err;
  }
  await releaseLocks(a._id, newKeys);
  await notify(next, "rescheduled");
  return next;
}

export async function setStatus(a: AppointmentDoc, status: Status, actor: string) {
  if (!NEXT_STATUS[a.status].includes(status)) throw conflict(`Can't move from ${a.status} to ${status}`);
  if (status === "no_show" && a.startAt > new Date()) throw conflict("A no-show can only be marked after the start time");
  const next = await save(a, { status }, { status, by: actor, note: "" });
  if (status === "no_show") await releaseLocks(a._id);
  if (status !== "confirmed" || a.status !== "booked") await notify(next, "closed");
  return next;
}

/** Staff edits of notes, services and invoice adjustments. */
export async function editAppointment(
  a: AppointmentDoc,
  edit: { notes?: string; serviceIds?: string[]; discount?: number; tip?: number; reason: string },
  actor: string,
) {
  if (a.status === "cancelled" || a.status === "no_show") throw conflict("This booking is closed");
  const set: Partial<AppointmentDoc> = {};
  if (edit.notes !== undefined) set.notes = edit.notes;
  if (edit.discount !== undefined) set.discount = edit.discount;
  if (edit.tip !== undefined) set.tip = edit.tip;
  let keep: string[] | null = null;
  if (edit.serviceIds) {
    if (a.status === "completed") throw conflict("Services of a completed visit can't change");
    const same = new Map(a.lines.map((l) => [l.serviceId.toHexString(), l]));
    const fresh = await loadServices(edit.serviceIds.filter((id) => !same.has(id))).catch((err) => {
      if (edit.serviceIds!.every((id) => same.has(id))) return [];
      throw err;
    });
    // Keep agreed prices for services already on the booking.
    set.lines = edit.serviceIds.map((id) => same.get(id) ?? toLine(fresh.find((s) => s._id.toHexString() === id)!));
    const { service, busy } = visitLength(set.lines);
    set.endAt = new Date(a.startAt.getTime() + service * 60_000);
    set.busyUntil = new Date(a.startAt.getTime() + busy * 60_000);
    keep = await acquireLocks(a._id, a.stylistId, a.startAt, set.busyUntil);
  }
  const next = await save(a, set, { status: a.status, by: actor, note: `Edited: ${edit.reason}` }).catch(async (err) => {
    if (keep) await resyncLocks(a._id);
    throw err;
  });
  if (keep) await releaseLocks(a._id, keep);
  return next;
}

export async function recordPayment(
  a: AppointmentDoc,
  input: { amount: number; method: "cash" | "bkash" | "nagad"; trxId: string; note: string; key: string },
  actor: string,
) {
  if (a.payments.some((p) => p.key === input.key)) return a;
  if (a.status === "cancelled" || a.status === "no_show") throw conflict("This booking is closed");
  if (input.method !== "cash" && !input.trxId) throw badRequest("Enter the bKash/Nagad TrxID");
  const t = totals(a);
  if (input.amount > t.balance) throw badRequest("That's more than the balance due");
  const payments = [...a.payments, payment({ ...input, kind: "payment", status: "done", by: actor })];
  const deposit = a.lines.reduce((s, l) => s + l.deposit, 0);
  const depositMet = a.status === "pending" && totals({ ...a, payments }).paid >= Math.min(deposit, t.total);
  const next = await save(
    a,
    { payments, ...(depositMet ? { status: "confirmed" as const } : {}) },
    depositMet ? { status: "confirmed", by: actor, note: "Deposit received" } : undefined,
  );
  if (depositMet) await notify(next, "confirmed");
  return next;
}

/** Marks a due refund as actually paid out. */
export async function settleRefund(
  a: AppointmentDoc,
  input: { paymentId: string; method: "cash" | "bkash" | "nagad"; trxId: string },
  actor: string,
) {
  const target = a.payments.find((p) => p.id === input.paymentId && p.kind === "refund" && p.status === "due");
  if (!target) throw notFound("No such pending refund");
  if (input.method !== "cash" && !input.trxId) throw badRequest("Enter the bKash/Nagad TrxID");
  return save(a, {
    payments: a.payments.map((p) =>
      p === target ? { ...p, status: "done" as const, method: input.method, trxId: input.trxId, paidAt: new Date(), by: actor } : p,
    ),
  });
}
