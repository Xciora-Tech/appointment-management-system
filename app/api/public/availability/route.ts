import { handler } from "@/lib/server/http";
import { availability } from "@/lib/server/repos/availability";

export const GET = handler(async (req) => {
  const q = req.nextUrl.searchParams;
  return {
    slots: await availability({
      date: q.get("date") ?? "",
      serviceIds: (q.get("serviceIds") ?? "").split(",").filter(Boolean),
      stylistId: q.get("stylistId") ?? "any",
    }),
  };
});
