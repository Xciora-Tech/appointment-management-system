import { ObjectId } from "mongodb";
import { z } from "zod";
import { badRequest, handler, notFound, oid, parseBody } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/auth";
import { collections } from "@/lib/server/mongodb";
import { acquireLocks, releaseLocks } from "@/lib/server/repos/availability";
import { getBusiness } from "@/lib/server/repos/settings";
import { addDays, isDate, toUtc } from "@/lib/time";

export const GET = handler(async (req) => {
  await requireAdmin(req, "appointments.view");
  const { timezone } = await getBusiness();
  const from = req.nextUrl.searchParams.get("from") ?? "";
  const to = req.nextUrl.searchParams.get("to") ?? from;
  if (!isDate(from) || !isDate(to)) throw badRequest("Invalid date");
  const { blocks } = await collections();
  const docs = await blocks.find({ startAt: { $lt: toUtc(addDays(to, 1), 0, timezone) }, endAt: { $gt: toUtc(from, 0, timezone) } }).toArray();
  return docs.map((b) => ({ id: b._id.toHexString(), stylistId: b.stylistId.toHexString(), startAt: b.startAt, endAt: b.endAt, reason: b.reason }));
});

const schema = z.object({
  stylistId: z.string(),
  date: z.string(),
  startMin: z.number().int().min(0).max(1440),
  endMin: z.number().int().min(0).max(1440),
  reason: z.string().trim().min(2, "Say why the time is blocked").max(100),
});

export const POST = handler(async (req) => {
  const { admin } = await requireAdmin(req, "appointments.create");
  const input = await parseBody(req, schema);
  if (!isDate(input.date) || input.endMin <= input.startMin) throw badRequest("Choose a valid time range");
  const { timezone } = await getBusiness();
  const { blocks, stylists } = await collections();
  const stylist = await stylists.findOne({ _id: oid(input.stylistId) });
  if (!stylist) throw notFound("Stylist not found");
  const block = {
    _id: new ObjectId(), stylistId: stylist._id, reason: input.reason, createdBy: admin.email,
    startAt: toUtc(input.date, input.startMin, timezone), endAt: toUtc(input.date, input.endMin, timezone),
  };
  // Blocks share the booking guard, so they can't land on an existing appointment.
  await acquireLocks(block._id, stylist._id, block.startAt, block.endAt);
  await blocks.insertOne(block);
});

export const DELETE = handler(async (req) => {
  await requireAdmin(req, "appointments.edit");
  const id = oid(req.nextUrl.searchParams.get("id") ?? "");
  const { blocks } = await collections();
  if (!(await blocks.deleteOne({ _id: id })).deletedCount) throw notFound();
  await releaseLocks(id);
});
