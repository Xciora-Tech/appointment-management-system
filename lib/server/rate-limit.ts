import "server-only";
import { collections } from "@/lib/server/mongodb";
import { ApiError } from "@/lib/server/http";

/** Fixed-window limiter stored in MongoDB, so it holds across instances and restarts. */
export async function rateLimit(name: string, limit: number, windowSec: number) {
  const { rates } = await collections();
  const window = Math.floor(Date.now() / (windowSec * 1000));
  const doc = await rates.findOneAndUpdate(
    { _id: `${name}:${window}` },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((window + 1) * windowSec * 1000) } },
    { upsert: true, returnDocument: "after" },
  );
  if (doc && doc.count > limit) throw new ApiError(429, "rate_limited", "Too many attempts. Please wait a bit and try again.");
}
