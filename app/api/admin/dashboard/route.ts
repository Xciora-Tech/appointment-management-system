import { handler } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/auth";
import { dailyData } from "@/lib/server/repos/reports";

export const GET = handler(async (req) => {
  const ctx = await requireAdmin(req, "dashboard.view");
  return (await dailyData(undefined, ctx.stylistId)).dashboard;
});
