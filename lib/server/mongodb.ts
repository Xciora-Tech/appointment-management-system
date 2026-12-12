import "server-only";
import { MongoClient, type Db } from "mongodb";
import { getEnv } from "@/env";
import type * as T from "@/lib/server/db-types";

/** One MongoClient per server process (parked on globalThis to survive dev HMR). */
const g = globalThis as unknown as { _mongo?: Promise<MongoClient>; _indexes?: Promise<void> };

function getClient() {
  g._mongo ??= new MongoClient(getEnv().MONGODB_URI, { appName: "salonbook", serverSelectionTimeoutMS: 6000 })
    .connect()
    .catch((err) => {
      g._mongo = undefined;
      throw err;
    });
  return g._mongo;
}

export async function collections() {
  const db = (await getClient()).db(); // the database named by MONGODB_URI
  g._indexes ??= ensureIndexes(db).catch((err) => {
    g._indexes = undefined;
    throw err; // never serve bookings without the unique indexes
  });
  await g._indexes;
  return {
    customers: db.collection<T.CustomerDoc>("customers"),
    admins: db.collection<T.AdminDoc>("admins"),
    roles: db.collection<T.RoleDoc>("roles"),
    sessions: db.collection<T.SessionDoc>("sessions"),
    logins: db.collection<T.LoginDoc>("logins"),
    categories: db.collection<T.CategoryDoc>("categories"),
    services: db.collection<T.ServiceDoc>("services"),
    stylists: db.collection<T.StylistDoc>("stylists"),
    appointments: db.collection<T.AppointmentDoc>("appointments"),
    locks: db.collection<T.LockDoc>("locks"),
    holds: db.collection<T.HoldDoc>("holds"),
    blocks: db.collection<T.BlockDoc>("blocks"),
    notifications: db.collection<T.NotificationDoc>("notifications"),
    settings: db.collection<T.SettingDoc>("settings"),
    otps: db.collection<T.OtpDoc>("otps"),
    rates: db.collection<T.RateDoc>("rateLimits"),
    audit: db.collection<T.AuditDoc>("audit"),
  };
}

async function ensureIndexes(db: Db) {
  const ttl = { key: { expiresAt: 1 }, expireAfterSeconds: 0 } as const;
  await Promise.all([
    db.collection("customers").createIndexes([
      { key: { phone: 1 }, unique: true },
      { key: { googleSub: 1 }, unique: true, sparse: true },
    ]),
    db.collection("admins").createIndexes([{ key: { email: 1 }, unique: true }]),
    db.collection("roles").createIndexes([{ key: { key: 1 }, unique: true }]),
    db.collection("sessions").createIndexes([{ key: { userId: 1 } }, ttl]),
    db.collection("logins").createIndexes([{ key: { userId: 1, at: -1 } }, { key: { at: -1 } }]),
    db.collection("appointments").createIndexes([
      { key: { code: 1 }, unique: true },
      { key: { idempotencyKey: 1 }, unique: true },
      { key: { startAt: 1, status: 1 } },
      { key: { stylistId: 1, startAt: 1 } },
      { key: { customerId: 1, startAt: -1 } },
    ]),
    db.collection("locks").createIndexes([{ key: { ownerId: 1 } }, { key: { stylistId: 1, at: 1 } }, ttl]),
    db.collection("holds").createIndexes([ttl]),
    db.collection("blocks").createIndexes([{ key: { startAt: 1 } }]),
    db.collection("notifications").createIndexes([
      { key: { dedupeKey: 1 }, unique: true },
      { key: { status: 1, sendAt: 1 } },
      { key: { appointmentId: 1 } },
    ]),
    db.collection("otps").createIndexes([ttl]),
    db.collection("rateLimits").createIndexes([ttl]),
  ]);
}
