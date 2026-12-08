import "server-only";
import { ObjectId, MongoServerError } from "mongodb";
import { getEnv } from "@/env";
import { collections } from "@/lib/server/mongodb";
import { getBusiness, getTemplates } from "@/lib/server/repos/settings";
import { manageToken } from "@/lib/server/crypto";
import { sendMessage } from "@/lib/server/messaging";
import { fmtDateTime } from "@/lib/time";
import { makeFormat } from "@/lib/format";
import type { AppointmentDoc, NotificationDoc } from "@/lib/server/db-types";
import type { Templates } from "@/lib/salon-template";

const MAX_RETRIES = 3;
const REMINDABLE = ["booked", "confirmed"];

async function enqueue(a: AppointmentDoc, type: keyof Templates, sendAt: Date, extra: { to?: string; refund?: number } = {}) {
  const [business, templates, { customers, notifications }] = await Promise.all([getBusiness(), getTemplates(), collections()]);
  const customer = await customers.findOne({ _id: a.customerId });
  const lang = extra.to ? "en" : (customer?.language ?? "en");
  const f = makeFormat(lang, business.timezone);
  const vars: Record<string, string> = {
    name: a.customerName,
    phone: a.phone,
    business: business.name,
    code: a.code,
    time: fmtDateTime(a.startAt, business.timezone, lang),
    link: `${getEnv().APP_URL.replace(/\/$/, "")}/m/${manageToken(a._id.toHexString())}`,
    deposit: f.money(a.lines.reduce((s, l) => s + l.deposit, 0), business.currencySymbol),
    refund: f.money(extra.refund ?? 0, business.currencySymbol),
  };
  const body = templates[type][lang].replace(/\{(\w+)\}/g, (m, k: string) => vars[k] ?? m);
  try {
    await notifications.insertOne({
      _id: new ObjectId(), appointmentId: a._id, type, to: extra.to ?? a.phone, body, sendAt,
      startAt: a.startAt, status: "queued", attempts: 0, lastError: "",
      dedupeKey: `${a._id.toHexString()}|${type}|${a.startAt.toISOString()}|${a.version}`, lockedUntil: null,
    });
  } catch (err) {
    if (!(err instanceof MongoServerError && err.code === 11000)) throw err;
  }
}

export type NotifyEvent = "created" | "confirmed" | "rescheduled" | "cancelled" | "closed";

/** Call after every appointment change: drops stale reminders, then queues what's now true. */
export async function notify(a: AppointmentDoc, event: NotifyEvent, refund = 0) {
  try {
    const { notifications } = await collections();
    await notifications.updateMany(
      { appointmentId: a._id, status: "queued", type: { $in: ["reminder24", "reminder2", "pending"] } },
      { $set: { status: "cancelled" } },
    );
    const now = new Date();
    if (event === "cancelled") await enqueue(a, "cancelled", now, { refund });
    if (event === "created") {
      await enqueue(a, a.status === "pending" ? "pending" : "confirmation", now);
      const { adminAlertPhone } = await getBusiness();
      if (adminAlertPhone && a.source === "online") await enqueue(a, "adminNew", now, { to: adminAlertPhone });
    }
    if (event === "confirmed") await enqueue(a, "confirmation", now);
    if (event === "rescheduled") await enqueue(a, "rescheduled", now);
    if (event !== "cancelled" && event !== "closed" && REMINDABLE.includes(a.status)) {
      for (const [type, hours] of [["reminder24", 24], ["reminder2", 2]] as const) {
        const at = new Date(a.startAt.getTime() - hours * 3_600_000);
        if (at > now) await enqueue(a, type, at);
      }
    }
    void processQueue().catch((err) => console.error("[notifications]", err));
  } catch (err) {
    // A booking must never fail because messaging is down.
    console.error("[notifications] failed to queue", err);
  }
}

async function stillRelevant(n: NotificationDoc) {
  if (n.type !== "reminder24" && n.type !== "reminder2") return true;
  const { appointments } = await collections();
  const a = await appointments.findOne({ _id: n.appointmentId! });
  return !!a && REMINDABLE.includes(a.status) && a.startAt.getTime() === n.startAt?.getTime() && a.startAt > new Date();
}

export async function processQueue(limit = 20) {
  const { notifications } = await collections();
  let sent = 0;
  for (let i = 0; i < limit; i++) {
    const now = new Date();
    const n = await notifications.findOneAndUpdate(
      { $or: [{ status: "queued", sendAt: { $lte: now } }, { status: "sending", lockedUntil: { $lt: now } }] },
      { $set: { status: "sending", lockedUntil: new Date(now.getTime() + 60_000) } },
      { sort: { sendAt: 1 }, returnDocument: "after" },
    );
    if (!n) break;
    if (!(await stillRelevant(n))) {
      await notifications.updateOne({ _id: n._id }, { $set: { status: "cancelled" } });
      continue;
    }
    try {
      await sendMessage(n.to, n.body);
      await notifications.updateOne({ _id: n._id }, { $set: { status: "sent" }, $inc: { attempts: 1 } });
      sent++;
    } catch (err) {
      const attempts = n.attempts + 1;
      await notifications.updateOne(
        { _id: n._id },
        {
          $set: {
            // One first try plus MAX_RETRIES retries, backing off 1, 5 and 25 minutes.
            status: attempts > MAX_RETRIES ? "failed" : "queued",
            attempts,
            lastError: String(err).slice(0, 200),
            sendAt: new Date(Date.now() + 5 ** (attempts - 1) * 60_000),
          },
        },
      );
    }
  }
  return sent;
}
