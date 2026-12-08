import { z } from "zod";
import { handler, parseBody, badRequest } from "@/lib/server/http";
import { requireCustomer } from "@/lib/server/auth";
import { rateLimit } from "@/lib/server/rate-limit";
import { collections } from "@/lib/server/mongodb";
import { bookFromHold } from "@/lib/server/repos/appointments";
import { toAppointment } from "@/lib/server/serialize";

export const GET = handler(async (req) => {
  const customer = await requireCustomer(req);
  const { appointments } = await collections();
  const docs = await appointments.find({ customerId: customer._id }).sort({ startAt: -1 }).limit(100).toArray();
  return docs.map((a) => toAppointment(a));
});

const schema = z.object({
  holdId: z.string(),
  secret: z.string(),
  name: z.string().trim().max(80).default(""),
  notes: z.string().trim().max(500).default(""),
  trxClaim: z.string().trim().max(60).default(""),
  idempotencyKey: z.string().min(8).max(80),
});

export const POST = handler(async (req) => {
  const customer = await requireCustomer(req);
  await rateLimit(`book:${customer._id}`, 10, 600);
  const input = await parseBody(req, schema);
  if (!customer.name) {
    if (input.name.length < 2) throw badRequest("Enter your name");
    const { customers } = await collections();
    await customers.updateOne({ _id: customer._id }, { $set: { name: input.name } });
    customer.name = input.name;
  }
  return toAppointment(await bookFromHold({ ...input, customer }));
});
