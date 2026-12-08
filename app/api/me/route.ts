import { z } from "zod";
import { handler, parseBody } from "@/lib/server/http";
import { requireCustomer } from "@/lib/server/auth";
import { collections } from "@/lib/server/mongodb";
import type { CustomerDoc } from "@/lib/server/db-types";
import type { CustomerView } from "@/types";

const view = (c: CustomerDoc): CustomerView => ({ id: c._id.toHexString(), phone: c.phone, name: c.name, email: c.email, language: c.language });

export const GET = handler(async (req) => view(await requireCustomer(req)));

const schema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
  email: z.union([z.literal(""), z.email()]),
  language: z.enum(["en", "bn"]),
});

export const PATCH = handler(async (req) => {
  const customer = await requireCustomer(req);
  const input = await parseBody(req, schema);
  const { customers } = await collections();
  await customers.updateOne({ _id: customer._id }, { $set: input });
  return view({ ...customer, ...input });
});
