import { z } from "zod";
import { handler, parseBody } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/auth";
import { getBusiness, getTemplates, saveSetting } from "@/lib/server/repos/settings";
import { DEFAULT_TEMPLATES, type Templates } from "@/lib/salon-template";

export const GET = handler(async (req) => {
  await requireAdmin(req, "settings.view");
  const [business, templates] = await Promise.all([getBusiness(), getTemplates()]);
  return { business, templates };
});

const minutes = z.number().int().min(0).max(1440);
const business = z.object({
  name: z.string().trim().min(2).max(80),
  tagline: z.string().max(140),
  phone: z.string().max(30),
  email: z.string().max(120),
  address: z.string().max(200),
  logo: z.string().max(300_000).regex(/^(data:image\/(png|jpeg|webp);base64,.*)?$/, "Logo must be a PNG, JPG or WebP"),
  coverImage: z.string().max(900_000).regex(/^(data:image\/(png|jpeg|webp);base64,.*)?$/, "Cover must be a PNG, JPG or WebP"),
  taglineBn: z.string().max(140),
  policyTextBn: z.string().max(600),
  timezone: z.literal("Asia/Dhaka"),
  currencySymbol: z.string().min(1).max(4),
  taxPercent: z.number().min(0).max(50),
  openMin: minutes,
  closeMin: minutes,
  weeklyOffDays: z.array(z.number().int().min(0).max(6)).max(6),
  holidays: z.array(z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), name: z.string().max(80) })).max(100),
  minNoticeMin: z.number().int().min(0).max(10_080),
  windowDays: z.number().int().min(1).max(365),
  slotStepMin: z.number().int().min(5).max(120).multipleOf(5),
  holdMinutes: z.number().int().min(2).max(60),
  bkashNumber: z.string().max(20),
  nagadNumber: z.string().max(20),
  adminAlertPhone: z.string().regex(/^(\+8801\d{9})?$/, "Use the +8801XXXXXXXXX format"),
  policyText: z.string().max(600),
});
const text = z.object({ en: z.string().min(1).max(500), bn: z.string().min(1).max(500) });
const templates = z.object(Object.fromEntries(Object.keys(DEFAULT_TEMPLATES).map((k) => [k, text])));

export const PUT = handler(async (req) => {
  await requireAdmin(req, "settings.edit");
  const input = await parseBody(req, z.object({ business: business.optional(), templates: templates.optional() }));
  if (input.business) await saveSetting("business", input.business);
  if (input.templates) await saveSetting("templates", input.templates as Templates);
});
