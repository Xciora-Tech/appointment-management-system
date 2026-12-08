import { handler, oid } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/auth";
import { availability } from "@/lib/server/repos/availability";

export const GET = handler(async (req) => {
  await requireAdmin(req, "appointments.view");
  const q = req.nextUrl.searchParams;
  const ignore = q.get("ignore");
  return {
    slots: await availability({
      date: q.get("date") ?? "",
      serviceIds: (q.get("serviceIds") ?? "").split(",").filter(Boolean),
      stylistId: q.get("stylistId") ?? "any",
      admin: true,
      ignoreOwner: ignore ? oid(ignore) : undefined,
    }),
  };
});
