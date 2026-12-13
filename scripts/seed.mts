/** Creates default roles, business settings and the salon template. Safe to re-run.
 *  The first Super-Admin is created automatically by the app on first boot (lib/server/bootstrap.ts). */
import { MongoClient } from "mongodb";
import { buildTemplate } from "../lib/build-template.ts";
import { dbName } from "../lib/mongo-uri.ts";
import { DEFAULT_ROLES, SUPER_ADMIN } from "../lib/permissions.ts";
import { DEFAULT_BUSINESS, DEFAULT_TEMPLATES } from "../lib/salon-template.ts";

const { MONGODB_URI } = process.env;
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
await client.close();
console.log("Seed complete");
