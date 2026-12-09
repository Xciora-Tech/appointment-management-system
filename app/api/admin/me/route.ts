import { handler } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/auth";
import { collections } from "@/lib/server/mongodb";
import type { AdminMe } from "@/types";

export const GET = handler(async (req) => {
  const { admin, permissions, stylistId } = await requireAdmin(req);
  const { roles, stylists } = await collections();
  const [role, stylist] = await Promise.all([roles.findOne({ key: admin.roleKey }), stylistId ? stylists.findOne({ _id: stylistId }) : null]);
  const me: AdminMe = {
    id: admin._id.toHexString(), name: admin.name, email: admin.email,
    avatar: admin.avatar || stylist?.avatar || "",
    roleName: role?.name ?? admin.roleKey, permissions: [...permissions],
    stylist: stylist ? { id: stylist._id.toHexString(), name: stylist.name } : null,
  };
  return me;
});
