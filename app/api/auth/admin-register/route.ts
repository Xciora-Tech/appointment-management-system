import { ObjectId } from "mongodb";
import { z } from "zod";
import { conflict, handler, parseBody } from "@/lib/server/http";
import { rateLimit } from "@/lib/server/rate-limit";
import { collections } from "@/lib/server/mongodb";
import { startSession } from "@/lib/server/session";
import { audit } from "@/lib/server/audit";
import { hashPassword } from "@/lib/password";
import { DEFAULT_ROLES, SUPER_ADMIN } from "@/lib/permissions";
import { DEFAULT_BUSINESS, DEFAULT_TEMPLATES } from "@/lib/salon-template";
import { buildTemplate } from "@/lib/build-template";

const schema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.email(),
  password: z.string().min(10, "Use at least 10 characters").max(200),
});

/** First-time setup: creates the very first Super-Admin (only when none exist). */
export const POST = handler(async (req) => {
  const input = await parseBody(req, schema);
  await rateLimit(`admin-register:${req.headers.get("x-forwarded-for") ?? "ip"}`, 10, 3600);
  const { admins, roles, settings, services, categories, stylists } = await collections();
  if (await admins.countDocuments()) throw conflict("An admin account already exists. Please sign in.");

  // Seed defaults if this is a brand new install (safe to re-run).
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

  const email = input.email.toLowerCase();
  const admin = {
    _id: new ObjectId(),
    email,
    name: input.name,
    roleKey: SUPER_ADMIN,
    passwordHash: await hashPassword(input.password),
    totpSecret: null,
    totpEnabled: false,
    totpLastStep: 0,
    status: "active" as const,
    createdAt: new Date(),
    avatar: "",
    stylistId: null,
  };
  await admins.insertOne(admin);
  await audit("admin_register", email, email, "first super-admin");
  return startSession(req, "admin", admin._id, email);
});
