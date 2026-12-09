import { createHash } from "node:crypto";

/** Cloudinary signs the sorted "k=v&k=v" string plus the API secret with SHA-1. Server only (kept apart so it can be unit-tested). */
export function sign(params: Record<string, string | number>, secret: string) {
  const text = Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join("&");
  return createHash("sha1").update(text + secret).digest("hex");
}
