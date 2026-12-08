import "server-only";
import { randomBytes } from "node:crypto";
import { MongoBulkWriteError, ObjectId } from "mongodb";
import { collections } from "@/lib/server/mongodb";
import { badRequest, conflict, oid } from "@/lib/server/http";
import { safeEqual, sha256 } from "@/lib/server/crypto";
import { getBusiness } from "@/lib/server/repos/settings";
import { ceilUnit, freeStarts, intersect, UNIT, visitLength, type Range } from "@/lib/slots";
import { addDays, isDate, toLocal, toUtc, weekday } from "@/lib/time";
import type { Business } from "@/lib/salon-template";
import type { ServiceDoc, StylistDoc } from "@/lib/server/db-types";

export async function loadServices(ids: string[], opts: { includeInactive?: boolean } = {}) {
  if (!ids.length || ids.length > 10) throw badRequest("Pick between 1 and 10 services");
  if (new Set(ids).size !== ids.length) throw badRequest("Each service can only be picked once");
  const { services } = await collections();
  const docs = await services.find({ _id: { $in: ids.map(oid) }, ...(opts.includeInactive ? {} : { active: true }) }).toArray();
  if (docs.length !== ids.length) throw badRequest("One of the services is no longer available");
  return ids.map((id) => docs.find((d) => d._id.toHexString() === id)!);
}

async function eligibleStylists(services: ServiceDoc[], stylistId: string) {
  const { stylists } = await collections();
  return stylists
    .find({
      active: true,
      serviceIds: { $all: services.map((s) => s._id) },
      ...(stylistId && stylistId !== "any" ? { _id: oid(stylistId) } : {}),
    })
    .sort({ name: 1 })
    .toArray();
}

export interface SlotQuery {
  date: string;
  services: { durationMin: number; bufferMin: number }[];
  stylists: StylistDoc[];
  business: Business;
  /** Staff may ignore notice and the booking window (walk-ins). */
  admin?: boolean;
  /** An appointment being moved doesn't block itself. */
  ignoreOwner?: ObjectId;
}

function openRange(stylist: StylistDoc, date: string, business: Business): { open: Range; breaks: Range[] } | null {
  const day = stylist.week[weekday(date)];
  if (!day || day.off || stylist.daysOff.includes(date)) return null;
  if (business.weeklyOffDays.includes(weekday(date)) || business.holidays.some((h) => h.date === date)) return null;
  const open = intersect(day, { start: business.openMin, end: business.closeMin });
  return open ? { open, breaks: day.breaks } : null;
}

/** Map of free start minute → stylists able to take it. */
export async function freeSlots(q: SlotQuery) {
  if (!isDate(q.date)) throw badRequest("Invalid date");
  const { business, date } = q;
  const result = new Map<number, StylistDoc[]>();
  const now = new Date();
  const today = toLocal(now, business.timezone).date;
  if (date < today || (!q.admin && date > addDays(today, business.windowDays))) return result;

  const notBefore = new Date(now.getTime() + (q.admin ? -UNIT : business.minNoticeMin) * 60_000);
  const earliestLocal = toLocal(notBefore, business.timezone);
  if (earliestLocal.date > date) return result;
  const earliest = earliestLocal.date === date ? earliestLocal.minutes : 0;

  const dayStart = toUtc(date, 0, business.timezone);
  const { locks } = await collections();
  const taken = await locks
    .find({
      stylistId: { $in: q.stylists.map((s) => s._id) },
      at: { $gte: dayStart, $lt: new Date(dayStart.getTime() + 36 * 3_600_000) },
      $or: [{ expiresAt: { $exists: false } }, { expiresAt: { $gt: now } }],
      ...(q.ignoreOwner ? { ownerId: { $ne: q.ignoreOwner } } : {}),
    })
    .toArray();

  const { service, busy } = visitLength(q.services);
  for (const stylist of q.stylists) {
    const hours = openRange(stylist, date, business);
    if (!hours) continue;
    const booked = taken
      .filter((l) => l.stylistId.equals(stylist._id))
      .map((l) => {
        const start = (l.at.getTime() - dayStart.getTime()) / 60_000;
        return { start, end: start + UNIT };
      });
    for (const m of freeStarts({ open: hours.open, taken: [...hours.breaks, ...booked], service, busy, step: business.slotStepMin, earliest })) {
      result.set(m, [...(result.get(m) ?? []), stylist]);
    }
  }
  return result;
}

export async function availability(opts: { date: string; serviceIds: string[]; stylistId: string; admin?: boolean; ignoreOwner?: ObjectId }) {
  const [business, services] = await Promise.all([getBusiness(), loadServices(opts.serviceIds, { includeInactive: !!opts.ignoreOwner })]);
  const stylists = await eligibleStylists(services, opts.stylistId);
  const slots = await freeSlots({ ...opts, services, stylists, business });
  return [...slots.keys()].sort((a, b) => a - b);
}

export function lockKeys(stylistId: ObjectId, from: Date, until: Date) {
  const out: { _id: string; at: Date }[] = [];
  const first = Math.floor(from.getTime() / 60_000 / UNIT) * UNIT;
  for (let m = first; m * 60_000 < until.getTime(); m += UNIT) out.push({ _id: `${stylistId.toHexString()}|${m}`, at: new Date(m * 60_000) });
  return out;
}

/**
 * Takes every 5-minute unit in the range for `ownerId`, or none of them.
 * The unique _id makes this safe under concurrency without transactions.
 * Units the owner already holds are kept (overlapping reschedule).
 */
export async function acquireLocks(ownerId: ObjectId, stylistId: ObjectId, from: Date, until: Date, expiresAt?: Date) {
  const { locks } = await collections();
  const wanted = lockKeys(stylistId, from, until);
  const ids = wanted.map((w) => w._id);
  await locks.deleteMany({ _id: { $in: ids }, expiresAt: { $lte: new Date() } });
  const mine = new Set((await locks.find({ _id: { $in: ids }, ownerId }).toArray()).map((l) => l._id));
  const missing = wanted.filter((w) => !mine.has(w._id));
  if (!missing.length) return ids;
  try {
    await locks.insertMany(
      missing.map((w) => ({ ...w, ownerId, stylistId, ...(expiresAt ? { expiresAt } : {}) })),
      { ordered: false },
    );
  } catch (err) {
    await locks.deleteMany({ _id: { $in: missing.map((w) => w._id) }, ownerId });
    if (err instanceof MongoBulkWriteError && err.code === 11000) {
      throw conflict("That time was just taken. Please pick another.", "slot_taken");
    }
    throw err;
  }
  return ids;
}

export async function releaseLocks(ownerId: ObjectId, keep: string[] = []) {
  const { locks } = await collections();
  await locks.deleteMany({ ownerId, _id: { $nin: keep } });
}

/** Resolves "any available" to the least-loaded free stylist and returns candidates in order. */
export async function candidates(opts: { date: string; startMin: number; services: ServiceDoc[]; stylistId: string; admin?: boolean; ignoreOwner?: ObjectId }) {
  const business = await getBusiness();
  const stylists = await eligibleStylists(opts.services, opts.stylistId);
  // Staff walk-ins may start off-grid (e.g. 11:05).
  const grid = opts.admin ? { ...business, slotStepMin: UNIT } : business;
  const free = (await freeSlots({ ...opts, stylists, business: grid })).get(opts.startMin) ?? [];
  if (!free.length) throw conflict("That time isn't available any more. Please pick another.", "slot_taken");
  const dayStart = toUtc(opts.date, 0, business.timezone);
  const { locks } = await collections();
  const load = await Promise.all(
    free.map((s) => locks.countDocuments({ stylistId: s._id, at: { $gte: dayStart, $lt: new Date(dayStart.getTime() + 86_400_000) } })),
  );
  return { business, stylists: free.map((s, i) => ({ s, load: load[i]! })).sort((a, b) => a.load - b.load).map((x) => x.s) };
}

/** Locks the chair for the first candidate that is still free. */
export async function reserve(opts: {
  ownerId: ObjectId; date: string; startMin: number; services: ServiceDoc[]; stylistId: string; admin?: boolean; expiresAt?: Date;
}) {
  const { business, stylists } = await candidates(opts);
  const { service, busy } = visitLength(opts.services);
  const startAt = toUtc(opts.date, ceilUnit(opts.startMin), business.timezone);
  const endAt = new Date(startAt.getTime() + service * 60_000);
  const busyUntil = new Date(startAt.getTime() + busy * 60_000);
  for (const [i, stylist] of stylists.entries()) {
    try {
      await acquireLocks(opts.ownerId, stylist._id, startAt, busyUntil, opts.expiresAt);
      return { stylist, startAt, endAt, busyUntil, business };
    } catch (err) {
      if (i === stylists.length - 1) throw err;
    }
  }
  throw conflict("That time was just taken. Please pick another.", "slot_taken");
}

export async function createHold(input: { date: string; startMin: number; serviceIds: string[]; stylistId: string }) {
  const services = await loadServices(input.serviceIds);
  const business = await getBusiness();
  const id = new ObjectId();
  const expiresAt = new Date(Date.now() + business.holdMinutes * 60_000);
  const secret = randomBytes(24).toString("base64url");
  const r = await reserve({ ...input, services, ownerId: id, expiresAt });
  const { holds } = await collections();
  await holds.insertOne({ _id: id, stylistId: r.stylist._id, serviceIds: services.map((s) => s._id), startAt: r.startAt, secretHash: sha256(secret), expiresAt });
  return { holdId: id.toHexString(), secret, expiresAt, stylistName: r.stylist.name, startAt: r.startAt };
}

export async function findHold(holdId: string, secret: string) {
  const { holds } = await collections();
  const hold = await holds.findOne({ _id: oid(holdId), expiresAt: { $gt: new Date() } });
  return hold && safeEqual(hold.secretHash, sha256(secret)) ? hold : null;
}

export async function releaseHold(holdId: string, secret: string) {
  const hold = await findHold(holdId, secret);
  if (!hold) return;
  const { holds, locks } = await collections();
  await holds.deleteOne({ _id: hold._id });
  await locks.deleteMany({ ownerId: hold._id, expiresAt: { $exists: true } });
}
