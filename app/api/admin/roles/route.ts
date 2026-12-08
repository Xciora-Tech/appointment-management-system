import { ObjectId } from "mongodb";
import { z } from "zod";
import { conflict, forbidden, handler, notFound, oid, parseBody } from "@/lib/server/http";
import { requireAdmin, type AdminContext } from "@/lib/server/auth";
import { collections } from "@/lib/server/mongodb";
import { audit } from "@/lib/server/audit";
import { ALL_PERMISSIONS, SUPER_ADMIN, type Permission } from "@/lib/permissions";

export const GET = handler(async (req) => {
  const ctx = await requireAdmin(req);
  if (!ctx.can("roles.view") && !ctx.can("users.view")) ctx.require("roles.view");
  const { roles, admins } = await collections();
  const docs = await roles.find().toArray();
  return Promise.all(
    docs.map(async (r) => ({
      id: r._id.toHexString(), key: r.key, name: r.name, system: r.system,
      permissions: r.key === SUPER_ADMIN ? ALL_PERMISSIONS : r.permissions,
      users: await admins.countDocuments({ roleKey: r.key }),
    })),
  );
});

const schema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2).max(40),
  permissions: z.array(z.enum(ALL_PERMISSIONS as [Permission, ...Permission[]])),
});

/** Nobody can hand out more than they hold themselves. */
function withinOwn(ctx: AdminContext, permissions: Permission[]) {
  if (permissions.some((p) => !ctx.can(p))) throw forbidden("You can't grant a permission you don't have");
}

export const POST = handler(async (req) => {
  const ctx = await requireAdmin(req);
  const input = await parseBody(req, schema);
  const { roles } = await collections();
  if (input.id) {
    ctx.require("roles.edit");
    const role = await roles.findOne({ _id: oid(input.id) });
    if (!role) throw notFound();
    if (role.system) throw forbidden("The Super-Admin role can't be edited. Clone it instead.");
    const have = new Set(role.permissions);
    const want = new Set(input.permissions);
    withinOwn(ctx, [...input.permissions.filter((p) => !have.has(p)), ...role.permissions.filter((p) => !want.has(p))]);
    await roles.updateOne({ _id: role._id }, { $set: { name: input.name, permissions: input.permissions } });
    await audit("role_change", ctx.admin.email, role.key, `${role.permissions.length} → ${input.permissions.length} permissions`);
  } else {
    ctx.require("roles.create");
    withinOwn(ctx, input.permissions);
    const _id = new ObjectId();
    await roles.insertOne({ _id, key: `role_${_id.toHexString()}`, name: input.name, permissions: input.permissions, system: false });
    await audit("role_change", ctx.admin.email, input.name, "created");
  }
});

export const DELETE = handler(async (req) => {
  const ctx = await requireAdmin(req, "roles.delete");
  const { roles, admins } = await collections();
  const role = await roles.findOne({ _id: oid(req.nextUrl.searchParams.get("id") ?? "") });
  if (!role) throw notFound();
  if (role.system) throw forbidden("The Super-Admin role can't be deleted");
  if (await admins.countDocuments({ roleKey: role.key })) throw conflict("Move its users to another role first");
  withinOwn(ctx, role.permissions);
  await roles.deleteOne({ _id: role._id });
  await audit("delete", ctx.admin.email, `role:${role.name}`);
});
