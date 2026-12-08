import "server-only";
import { collections } from "@/lib/server/mongodb";
import { buildTemplate } from "@/lib/build-template";

/** Fills an empty catalogue with the salon template. Returns false if anything already exists. */
export async function applySalonTemplate() {
  const c = await collections();
  if ((await c.services.countDocuments()) || (await c.stylists.countDocuments())) return false;
  const t = buildTemplate();
  await c.categories.insertMany(t.categories);
  await c.services.insertMany(t.services);
  await c.stylists.insertMany(t.stylists);
  return true;
}
