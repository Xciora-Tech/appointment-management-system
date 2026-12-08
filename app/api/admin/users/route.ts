import { ObjectId, MongoServerError } from "mongodb";
import { z } from "zod";
import { badRequest, conflict, forbidden, handler, notFound, oid, parseBody } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/auth";
import { collections } from "@/lib/server/mongodb";
import { audit } from "@/lib/server/audit";
import { revokeAll } from "@/lib/server/session";
import { hashPassword } from "@/lib/password";
import { SUPER_ADMIN } from "@/lib/permissions";

export const GET = handler(async (req) => {
  await requireAdmin(req, "users.view");
  const { admins, logins } = await collections();
  const [accounts, history] = await Promise.all([admins.find().sort({ createdAt: 1 }).toArray(), logins.find().sort({ at: -1 }).limit(100).toArray()]);
  return {
    accounts: accounts.map((a) => ({ id: a._id.toHexString(), name: a.name, email: a.email, roleKey: a.roleKey, status: a.status, totpEnabled: a.totpEnabled })),
    logins: history.map((l) => ({ id: l._id.toHexString(), audience: l.audience, identifier: l.identifier, success: l.success, detail: l.detail, ip: l.ip, userAgent: l.userAgent, at: l.at })),
  };
});

const password = z.string().min(10, "Use at least 10 characters").max(200);
const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("create"), name: z.string().trim().min(2).max(80), email: z.email(), password, roleKey: z.string() }),
  z.object({ action: z.literal("update"), id: z.string(), name: z.string().trim().min(2).max(80), roleKey: z.string(), password: z.union([z.literal(""), password]) }),
  z.object({ action: z.enum(["suspend", "restore", "delete", "logout", "reset2fa"]), id: z.string() }),
]);

const activeSupers = async () => (await collections()).admins.countDocuments({ roleKey: SUPER_ADMIN, status: "active" });
const lastSuper = () => conflict("There must always be at least one active Super-Admin");

export const POST = handler(async (req) => {
  const ctx = await requireAdmin(req);
  const input = await parseBody(req, schema);
  const { admins, roles } = await collections();
  const isSuper = ctx.admin.roleKey === SUPER_ADMIN;
  const actor = ctx.admin.email;

  const checkRole = async (roleKey: string) => {
    if (!(await roles.countDocuments({ key: roleKey }))) throw badRequest("Unknown role");
    if (roleKey === SUPER_ADMIN && !isSuper) throw forbidden("Only a Super-Admin can grant Super-Admin");
  };

  if (input.action === "create") {
    ctx.require("users.create");
    await checkRole(input.roleKey);
    const email = input.email.toLowerCase();
    try {
      await admins.insertOne({
        _id: new ObjectId(), email, name: input.name, roleKey: input.roleKey, passwordHash: await hashPassword(input.password),
        totpSecret: null, totpEnabled: false, totpLastStep: 0, status: "active", createdAt: new Date(),
      });
    } catch (err) {
      if (err instanceof MongoServerError && err.code === 11000) throw conflict("That email already has an account");
      throw err;
    }
    await audit("user_create", actor, email, input.roleKey);
    return;
  }

  ctx.require(input.action === "delete" ? "users.delete" : "users.edit");
  const target = await admins.findOne({ _id: oid(input.id) });
  if (!target) throw notFound("Account not found");
  if (target.roleKey === SUPER_ADMIN && !isSuper) throw forbidden("Only a Super-Admin can change a Super-Admin");
  const losesSuper =
    target.roleKey === SUPER_ADMIN && target.status === "active" &&
    (input.action === "suspend" || input.action === "delete" || (input.action === "update" && input.roleKey !== SUPER_ADMIN));
  if (losesSuper && (await activeSupers()) <= 1) throw lastSuper();

  if (input.action === "update") {
    await checkRole(input.roleKey);
    await admins.updateOne(
      { _id: target._id },
      { $set: { name: input.name, roleKey: input.roleKey, ...(input.password ? { passwordHash: await hashPassword(input.password) } : {}) } },
    );
  } else if (input.action === "suspend" || input.action === "restore") {
    await admins.updateOne({ _id: target._id }, { $set: { status: input.action === "suspend" ? "suspended" : "active" } });
  } else if (input.action === "delete") {
    await admins.deleteOne({ _id: target._id });
  } else if (input.action === "reset2fa") {
    await admins.updateOne({ _id: target._id }, { $set: { totpSecret: null, totpEnabled: false, totpLastStep: 0 } });
  }

  // Two demotions racing each other must not leave the salon locked out.
  if (losesSuper && (await activeSupers()) === 0) {
    await admins.replaceOne({ _id: target._id }, target, { upsert: true });
    throw lastSuper();
  }
  if (input.action !== "restore") await revokeAll(target._id);
  const detail = input.action === "update" && input.roleKey !== target.roleKey ? `role ${target.roleKey} → ${input.roleKey}` : "";
  await audit(detail ? "role_change" : `user_${input.action}`, actor, target.email, detail);
});
