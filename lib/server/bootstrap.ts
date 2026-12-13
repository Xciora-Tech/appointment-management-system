import "server-only";
import { randomBytes } from "node:crypto";
import { ObjectId } from "mongodb";
import { collections } from "@/lib/server/mongodb";
import { hashPassword } from "@/lib/password";
import { DEFAULT_ROLES, SUPER_ADMIN } from "@/lib/permissions";
import { DEFAULT_BUSINESS, DEFAULT_TEMPLATES } from "@/lib/salon-template";
import { buildTemplate } from "@/lib/build-template";

/**
 * First-boot setup: seeds roles, settings and the salon template, then creates
 * the very first Super-Admin with random credentials the owner must change.
 * Idempotent — safe to call on every request; after the first run it is a no-op.
 */
export async function ensureSetup() {
  const { admins } = await collections();
  const existing = await admins.findOne({});
  if (existing) return existing;

  const { roles, settings, services, categories, stylists } = await collections();

  for (const role of DEFAULT_ROLES) {
    await roles.updateOne({ key: role.key }, { $setOnInsert: { ...role, system: role.key === SUPER_ADMIN } }, { upsert: true });
  }
  await settings.updateOne({ _id: "business" }, { $setOnInsert: { value: DEFAULT_BUSINESS } }, { upsert: true });
  await settings.updateOne({ _id: "templates" }, { $setOnInsert: { value: DEFAULT_TEMPLATES } }, { upsert: true });
  if (!(await services.countDocuments())) {
    const t = buildTemplate();
    await categories.insertMany(t.categories);
    await services.insertMany(t.services);
    await stylists.insertMany(t.stylists);
  }

  const tempEmail = "setup@salon.local";
  const tempPassword = randomBytes(12).toString("base64url"); // 16 chars
  try {
    await admins.insertOne({
      _id: new ObjectId(),
      email: tempEmail,
      name: "Owner",
      roleKey: SUPER_ADMIN,
      passwordHash: await hashPassword(tempPassword),
      totpSecret: null,
      totpEnabled: false,
      totpLastStep: 0,
      status: "active",
      createdAt: new Date(),
      avatar: "",
      stylistId: null,
      mustChangePassword: true,
    });
    await settings.insertOne({ _id: "setup", value: { email: tempEmail, password: tempPassword } });
  } catch {
    // Unique-index race: another request created the admin first.
  }
  return await admins.findOne({});
}
