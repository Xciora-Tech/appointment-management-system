import { ObjectId } from "mongodb";
import { z } from "zod";
import { badRequest, conflict, handler, notFound, oid, parseBody } from "@/lib/server/http";
import { imageUrl } from "@/lib/server/cloudinary";
import { requireAdmin, type AdminContext } from "@/lib/server/auth";
import { collections } from "@/lib/server/mongodb";
import { audit } from "@/lib/server/audit";
import { applySalonTemplate } from "@/lib/server/repos/template";
import type { Module } from "@/lib/permissions";

export const GET = handler(async (req) => {
  await requireAdmin(req, "services.view");
  const { categories, services, stylists } = await collections();
  const [c, s, t] = await Promise.all([
    categories.find().sort({ order: 1, name: 1 }).toArray(),
    services.find().sort({ name: 1 }).toArray(),
    stylists.find().sort({ name: 1 }).toArray(),
  ]);
  return {
    categories: c.map((x) => ({ id: x._id.toHexString(), name: x.name, nameBn: x.nameBn, order: x.order })),
    services: s.map(({ _id, categoryId, ...x }) => ({ ...x, id: _id.toHexString(), categoryId: categoryId.toHexString() })),
    stylists: t.map(({ _id, serviceIds, ...x }) => ({ ...x, id: _id.toHexString(), serviceIds: serviceIds.map(String) })),
  };
});

const minutes = z.number().int().min(0).max(1440);
const category = z.object({ name: z.string().trim().min(2).max(60), nameBn: z.string().trim().max(60).default(""), order: z.number().int().default(0) });
const service = z.object({
  categoryId: z.string(),
  name: z.string().trim().min(2).max(80),
  nameBn: z.string().trim().max(80).default(""),
  description: z.string().max(300).default(""),
  durationMin: z.number().int().min(5).max(480).multipleOf(5, "Use steps of 5 minutes"),
  bufferMin: z.number().int().min(0).max(120).multipleOf(5, "Use steps of 5 minutes"),
  price: z.number().int().min(0),
  active: z.boolean(),
  deposit: z.number().int().min(0),
  cancelWindowHours: z.number().int().min(0).max(720),
  refundLate: z.boolean(),
  rescheduleEnabled: z.boolean(),
  rescheduleLimit: z.number().int().min(0).max(20),
});
const stylist = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().max(20).default(""),
  serviceIds: z.array(z.string()),
  week: z.array(z.object({ off: z.boolean(), start: minutes, end: minutes, breaks: z.array(z.object({ start: minutes, end: minutes })).max(5) })).length(7),
  daysOff: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).max(200),
  active: z.boolean(),
  avatar: imageUrl.default(""),
});

const body = z.object({ kind: z.enum(["category", "service", "stylist", "template"]), id: z.string().optional(), data: z.unknown().optional() });

/** Who may change which protected booking rule. */
const RULES = {
  rule_cancellation: ["cancelWindowHours"],
  rule_refund: ["refundLate"],
  rule_deposit: ["deposit"],
  rule_reschedule: ["rescheduleEnabled", "rescheduleLimit"],
} as const;
const RULE_DEFAULTS = { cancelWindowHours: 24, refundLate: false, deposit: 0, rescheduleEnabled: true, rescheduleLimit: 2 };

function guardRules(ctx: AdminContext, next: Record<string, unknown>, current: Record<string, unknown>) {
  for (const [rule, fields] of Object.entries(RULES)) {
    if (fields.some((f) => next[f] !== current[f])) ctx.require(`${rule as Module}.edit`);
  }
}

export const POST = handler(async (req) => {
  const ctx = await requireAdmin(req);
  const { kind, id, data } = await parseBody(req, body);
  const c = await collections();
  const _id = id ? oid(id) : new ObjectId();

  if (kind === "template") {
    ctx.require("services.create");
    ctx.require("stylists.create");
    if (!(await applySalonTemplate())) throw conflict("The template only applies to an empty catalogue");
    return;
  }
  const area = kind === "stylist" ? "stylists" : "services";
  ctx.require(`${area}.${id ? "edit" : "create"}`);

  if (kind === "category") {
    await c.categories.updateOne({ _id }, { $set: category.parse(data) }, { upsert: !id });
  } else if (kind === "service") {
    const input = service.parse(data);
    if (input.deposit > input.price) throw badRequest("The deposit can't exceed the price");
    const categoryId = oid(input.categoryId);
    if (!(await c.categories.countDocuments({ _id: categoryId }))) throw notFound("Category not found");
    const current = id ? await c.services.findOne({ _id }) : null;
    if (id && !current) throw notFound();
    guardRules(ctx, input, (current ?? RULE_DEFAULTS) as unknown as Record<string, unknown>);
    await c.services.updateOne({ _id }, { $set: { ...input, categoryId } }, { upsert: !id });
  } else {
    const input = stylist.parse(data);
    await c.stylists.updateOne({ _id }, { $set: { ...input, serviceIds: input.serviceIds.map(oid) } }, { upsert: !id });
  }
});

export const DELETE = handler(async (req) => {
  const ctx = await requireAdmin(req);
  const kind = req.nextUrl.searchParams.get("kind");
  const _id = oid(req.nextUrl.searchParams.get("id") ?? "");
  const c = await collections();
  if (kind === "category") {
    ctx.require("services.delete");
    if (await c.services.countDocuments({ categoryId: _id })) throw conflict("Move or delete its services first");
    await c.categories.deleteOne({ _id });
  } else if (kind === "service") {
    ctx.require("services.delete");
    // Past bookings carry their own copy of the service, so deleting is safe for history.
    await c.services.deleteOne({ _id });
    await c.stylists.updateMany({}, { $pull: { serviceIds: _id } });
  } else if (kind === "stylist") {
    ctx.require("stylists.delete");
    if (await c.appointments.countDocuments({ stylistId: _id, startAt: { $gt: new Date() }, status: { $in: ["pending", "booked", "confirmed"] } })) {
      throw conflict("This stylist has upcoming appointments. Move or cancel them, or mark the stylist inactive.");
    }
    await c.stylists.deleteOne({ _id });
  } else throw badRequest("Unknown item");
  await audit("delete", ctx.admin.email, `${kind}:${_id}`);
});
