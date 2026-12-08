import { ObjectId } from "mongodb";
import { DEFAULT_BUSINESS, TEMPLATE_CATEGORIES, TEMPLATE_STYLISTS } from "./salon-template.ts";

export function buildTemplate() {
  const categories = TEMPLATE_CATEGORIES.map((c, order) => ({ _id: new ObjectId(), name: c.name, nameBn: c.nameBn, order }));
  const services = TEMPLATE_CATEGORIES.flatMap((c, i) => c.services.map((s) => ({ ...s, _id: new ObjectId(), categoryId: categories[i]!._id })));
  const day = (weekday: number) => ({
    off: DEFAULT_BUSINESS.weeklyOffDays.includes(weekday),
    start: DEFAULT_BUSINESS.openMin,
    end: DEFAULT_BUSINESS.closeMin,
    breaks: [{ start: 810, end: 840 }],
  });
  const stylists = TEMPLATE_STYLISTS.map((name) => ({
    _id: new ObjectId(), name, phone: "", serviceIds: services.map((s) => s._id),
    week: [0, 1, 2, 3, 4, 5, 6].map(day), daysOff: [] as string[], active: true,
  }));
  return { categories, services, stylists };
}
