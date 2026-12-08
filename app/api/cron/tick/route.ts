import { getEnv } from "@/env";
import { handler, unauthorized } from "@/lib/server/http";
import { safeEqual } from "@/lib/server/crypto";
import { processQueue } from "@/lib/server/notifications";

export const GET = handler(async (req) => {
  const secret = getEnv().CRON_SECRET;
  if (!secret || !safeEqual(req.headers.get("authorization") ?? "", `Bearer ${secret}`)) throw unauthorized();
  return { sent: await processQueue(100) };
});
