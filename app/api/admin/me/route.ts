import { handler } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/auth";
import { collections } from "@/lib/server/mongodb";
import type { AdminMe } from "@/types";

export const GET = handler(async (req) => {
  const { admin, permissions } = await requireAdmin(req);
  const { roles } = await collections();
  const role = await roles.findOne({ key: admin.roleKey });
  const me: AdminMe = { id: admin._id.toHexString(), name: admin.name, email: admin.email, roleName: role?.name ?? admin.roleKey, permissions: [...permissions] };
  return me;
});
