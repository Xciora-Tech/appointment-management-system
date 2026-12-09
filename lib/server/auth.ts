import "server-only";
import type { ObjectId } from "mongodb";
import type { NextRequest } from "next/server";
import { collections } from "@/lib/server/mongodb";
import { forbidden, unauthorized } from "@/lib/server/http";
import { authenticate } from "@/lib/server/session";
import { ALL_PERMISSIONS, SUPER_ADMIN, type Permission } from "@/lib/permissions";
import type { AdminDoc } from "@/lib/server/db-types";

export interface AdminContext {
  admin: AdminDoc;
  permissions: Set<Permission>;
  /** The stylist this account is limited to, or null for ordinary staff. */
  stylistId: ObjectId | null;
  can: (p: Permission) => boolean;
  require: (p: Permission) => void;
}

/** Re-reads account and role from the database on every request. */
export async function requireAdmin(req: NextRequest, ...needed: Permission[]): Promise<AdminContext> {
  const id = await authenticate(req, "admin");
  const { admins, roles } = await collections();
  const admin = await admins.findOne({ _id: id, status: "active" });
  if (!admin || !admin.totpEnabled) throw unauthorized("Account unavailable");
  const role = await roles.findOne({ key: admin.roleKey });
  const permissions = new Set<Permission>(admin.roleKey === SUPER_ADMIN ? ALL_PERMISSIONS : (role?.permissions ?? []));
  const ctx: AdminContext = {
    admin,
    permissions,
    stylistId: admin.stylistId ?? null,
    can: (p) => permissions.has(p),
    require: (p) => {
      if (!permissions.has(p)) throw forbidden(`Your role doesn't allow this (${p})`);
    },
  };
  needed.forEach(ctx.require);
  return ctx;
}

export async function requireCustomer(req: NextRequest) {
  const id = await authenticate(req, "customer");
  const { customers } = await collections();
  const customer = await customers.findOne({ _id: id, status: "active" });
  if (!customer) throw unauthorized("Account unavailable");
  return customer;
}
