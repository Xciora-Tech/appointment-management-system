import { handler, notFound } from "@/lib/server/http";
import { endSession, rotateSession } from "@/lib/server/session";

export const POST = handler(async (req, { audience, action }) => {
  if (audience !== "customer" && audience !== "admin") throw notFound();
  if (action === "refresh") return rotateSession(req, audience);
  if (action === "logout") return endSession(req, audience);
  throw notFound();
});
