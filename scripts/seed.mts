/** Creates default roles, business settings, the salon template and the first Super-Admin. Safe to re-run. */
import { MongoClient, ObjectId } from "mongodb";
import { buildTemplate } from "../lib/build-template.ts";
import { dbName } from "../lib/mongo-uri.ts";
import { hashPassword } from "../lib/password.ts";
import { DEFAULT_ROLES, SUPER_ADMIN } from "../lib/permissions.ts";
import { DEFAULT_BUSINESS, DEFAULT_TEMPLATES } from "../lib/salon-template.ts";

const { MONGODB_URI, SUPERADMIN_EMAIL, SUPERADMIN_PASSWORD } = process.env;
if (!MONGODB_URI) throw new Error("MONGODB_URI is required");
if (!dbName(MONGODB_URI)) throw new Error("MONGODB_URI must name a database, e.g. mongodb://127.0.0.1:27017/salonbook");

const client = await new MongoClient(MONGODB_URI).connect();
const db = client.db();

for (const role of DEFAULT_ROLES) {
  await db.collection("roles").updateOne({ key: role.key }, { $setOnInsert: { ...role, system: role.key === SUPER_ADMIN } }, { upsert: true });
}
const settings = db.collection<{ _id: string; value: unknown }>("settings");
await settings.updateOne({ _id: "business" }, { $setOnInsert: { value: DEFAULT_BUSINESS } }, { upsert: true });
await settings.updateOne({ _id: "templates" }, { $setOnInsert: { value: DEFAULT_TEMPLATES } }, { upsert: true });

if (!(await db.collection("services").countDocuments())) {
  const t = buildTemplate();
  await db.collection("categories").insertMany(t.categories);
  await db.collection("services").insertMany(t.services);
  await db.collection("stylists").insertMany(t.stylists);
  console.log("Salon template loaded");
}

if (!(await db.collection("admins").countDocuments({ roleKey: SUPER_ADMIN }))) {
  if (!SUPERADMIN_EMAIL || (SUPERADMIN_PASSWORD?.length ?? 0) < 10) {
    throw new Error("Set SUPERADMIN_EMAIL and SUPERADMIN_PASSWORD (10+ characters) to create the first Super-Admin");
  }
  await db.collection("admins").insertOne({
    _id: new ObjectId(), email: SUPERADMIN_EMAIL.toLowerCase(), name: "Owner", roleKey: SUPER_ADMIN,
    passwordHash: await hashPassword(SUPERADMIN_PASSWORD!), totpSecret: null, totpEnabled: false, totpLastStep: 0,
    status: "active", createdAt: new Date(),
  });
  console.log(`Super-Admin created: ${SUPERADMIN_EMAIL}`);
}
await client.close();
console.log("Seed complete");
