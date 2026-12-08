import "server-only";
import { ObjectId } from "mongodb";
import { collections } from "@/lib/server/mongodb";

/** Refund overrides, deletions and role changes. The viewer is a Phase 2 item. */
export async function audit(action: string, actor: string, target: string, detail = "") {
  const { audit } = await collections();
  await audit.insertOne({ _id: new ObjectId(), action, actor, target, detail, at: new Date() });
}
