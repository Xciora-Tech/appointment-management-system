import { collections } from "@/lib/server/mongodb";
import { handler } from "@/lib/server/http";
import { getBusiness } from "@/lib/server/repos/settings";
import { getEnv } from "@/env";
import type { PublicData } from "@/types";

export const GET = handler(async () => {
  const { categories, services, stylists } = await collections();
  const [business, cats, svcs, team] = await Promise.all([
    getBusiness(),
    categories.find().sort({ order: 1, name: 1 }).toArray(),
    services.find({ active: true }).sort({ name: 1 }).toArray(),
    stylists.find({ active: true }).sort({ name: 1 }).toArray(),
  ]);
  const data: PublicData = {
    business: { ...business, adminAlertPhone: "" },
    categories: cats.map((c) => ({ id: c._id.toHexString(), name: c.name, nameBn: c.nameBn, order: c.order })),
    services: svcs.map(({ _id, categoryId, ...s }) => ({ ...s, id: _id.toHexString(), categoryId: categoryId.toHexString() })),
    stylists: team.map((s) => ({ id: s._id.toHexString(), name: s.name, avatar: s.avatar ?? "", serviceIds: s.serviceIds.map(String) })),
    googleEnabled: !!(getEnv().FIREBASE_PROJECT_ID && process.env.NEXT_PUBLIC_FIREBASE_API_KEY),
  };
  return data;
});
