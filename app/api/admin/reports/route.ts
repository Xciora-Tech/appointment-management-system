import { handler } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/auth";
import { dailyData } from "@/lib/server/repos/reports";

export const GET = handler(async (req) => {
  const ctx = await requireAdmin(req, "reports.view");
  return (await dailyData(req.nextUrl.searchParams.get("date") || undefined, ctx.stylistId)).report;
});
