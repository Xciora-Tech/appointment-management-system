import { z } from "zod";
import { badRequest, conflict, handler, oid, parseBody } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/auth";
import { collections } from "@/lib/server/mongodb";
import { audit } from "@/lib/server/audit";
import { revokeAll } from "@/lib/server/session";
import { toAppointment } from "@/lib/server/serialize";
import type { CustomerDoc } from "@/lib/server/db-types";
import type { ClientView } from "@/types";

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

async function views(docs: CustomerDoc[]): Promise<ClientView[]> {
  const { appointments } = await collections();
  const stats = await appointments
    .aggregate<{ _id: CustomerDoc["_id"]; visits: number; lastVisit: Date }>([
      { $match: { customerId: { $in: docs.map((d) => d._id) }, status: "completed" } },
      { $group: { _id: "$customerId", visits: { $sum: 1 }, lastVisit: { $max: "$startAt" } } },
    ])
    .toArray();
  return docs.map((d) => {
    const s = stats.find((x) => x._id.equals(d._id));
    return {
      id: d._id.toHexString(), phone: d.phone, name: d.name, email: d.email, language: d.language,
      allergies: d.allergies, preferences: d.preferences, status: d.status,
      visits: s?.visits ?? 0, lastVisit: s?.lastVisit.toISOString() ?? null,
    };
  });
}

export const GET = handler(async (req) => {
  await requireAdmin(req, "clients.view");
  const { customers, appointments } = await collections();
  const id = req.nextUrl.searchParams.get("id");
  if (id) {
    const doc = await customers.findOne({ _id: oid(id) });
    if (!doc) throw badRequest("Client not found");
    const history = await appointments.find({ customerId: doc._id }).sort({ startAt: -1 }).limit(100).toArray();
    return { client: (await views([doc]))[0], history: history.map((a) => toAppointment(a, { staff: true })) };
  }
  const q = req.nextUrl.searchParams.get("q")?.trim().slice(0, 50);
  const re = q ? new RegExp(escape(q.replace(/^0(?=1)/, "")), "i") : null;
  const docs = await customers
    .find({ status: { $ne: "deleted" }, ...(re ? { $or: [{ name: re }, { phone: re }] } : {}) })
    .sort({ createdAt: -1 })
    .limit(200)
    .toArray();
  return views(docs);
});

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("update"), id: z.string(), name: z.string().trim().min(1).max(80), allergies: z.string().max(500), preferences: z.string().max(500) }),
  z.object({ action: z.enum(["suspend", "restore", "delete"]), id: z.string() }),
]);

export const POST = handler(async (req) => {
  const ctx = await requireAdmin(req);
  const input = await parseBody(req, schema);
  const { customers, appointments } = await collections();
  const _id = oid(input.id);
  if (input.action === "update") {
    ctx.require("clients.edit");
    const { name, allergies, preferences } = input;
    await customers.updateOne({ _id }, { $set: { name, allergies, preferences } });
    return;
  }
  ctx.require(input.action === "delete" ? "users.delete" : "users.edit");
  if (input.action === "delete") {
    if (await appointments.countDocuments({ customerId: _id, status: { $in: ["pending", "booked", "confirmed"] }, startAt: { $gt: new Date() } })) {
      throw conflict("Cancel their upcoming appointments first");
    }
    // Personal data is erased; invoices and reports keep their own records.
    await customers.updateOne(
      { _id },
      { $set: { status: "deleted", name: "Deleted client", email: "", phone: `deleted:${input.id}`, allergies: "", preferences: "" }, $unset: { googleSub: "" } },
    );
  } else {
    await customers.updateOne({ _id, status: { $ne: "deleted" } }, { $set: { status: input.action === "suspend" ? "suspended" : "active" } });
  }
  if (input.action !== "restore") await revokeAll(_id);
  await audit(input.action, ctx.admin.email, `customer:${input.id}`);
});
