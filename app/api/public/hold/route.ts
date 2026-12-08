import { z } from "zod";
import { clientIp, handler, parseBody } from "@/lib/server/http";
import { rateLimit } from "@/lib/server/rate-limit";
import { createHold, releaseHold } from "@/lib/server/repos/availability";

const previous = z.object({ holdId: z.string(), secret: z.string() });
const schema = z.object({
  date: z.string(),
  startMin: z.number().int().min(0).max(1439),
  serviceIds: z.array(z.string()).min(1).max(10),
  stylistId: z.string().default("any"),
  previous: previous.optional(),
});

export const POST = handler(async (req) => {
  await rateLimit(`hold:${clientIp(req)}`, 20, 600);
  const { previous, ...input } = await parseBody(req, schema);
  if (previous) await releaseHold(previous.holdId, previous.secret);
  return createHold(input);
});

export const DELETE = handler(async (req) => {
  const body = await parseBody(req, previous);
  await releaseHold(body.holdId, body.secret);
});
