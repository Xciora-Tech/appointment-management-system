import { z } from "zod";
import { handler, parseBody } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/auth";
import { audit } from "@/lib/server/audit";
import { getProviders, saveProviders } from "@/lib/server/repos/settings";

const MASK = "••••••••";

export const GET = handler(async (req) => {
  await requireAdmin(req, "providers.view");
  const p = await getProviders();
  // Secrets are write-only.
  p.whatsapp.token &&= MASK;
  p.sms.apiKey &&= MASK;
  return p;
});

const schema = z.object({
  whatsapp: z.object({ enabled: z.boolean(), phoneNumberId: z.string().max(60), token: z.string().max(600), otpTemplate: z.string().max(80) }),
  sms: z.object({ enabled: z.boolean(), url: z.union([z.literal(""), z.url({ protocol: /^https$/, error: "Use an https URL" })]), apiKey: z.string().max(300), senderId: z.string().max(30) }),
});

export const PUT = handler(async (req) => {
  const { admin } = await requireAdmin(req, "providers.edit");
  const input = await parseBody(req, schema);
  const current = await getProviders();
  if (input.whatsapp.token === MASK) input.whatsapp.token = current.whatsapp.token;
  // A saved key is never re-sent to a newly typed address.
  if (input.sms.apiKey === MASK) input.sms.apiKey = input.sms.url === current.sms.url ? current.sms.apiKey : "";
  await saveProviders(input);
  await audit("provider_change", admin.email, "messaging");
});
