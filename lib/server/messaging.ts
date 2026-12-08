import "server-only";
import { isProduction } from "@/env";
import { getProviders } from "@/lib/server/repos/settings";
import type { ProviderConfig } from "@/lib/server/db-types";

export type Channel = "whatsapp" | "sms";

async function post(url: string, init: RequestInit) {
  const res = await fetch(url, { method: "POST", signal: AbortSignal.timeout(10_000), ...init });
  if (!res.ok) throw new Error(`Provider responded ${res.status}`);
}

async function whatsapp(cfg: ProviderConfig["whatsapp"], to: string, body: string, otp?: string) {
  // Meta only allows free text inside a 24h customer window; OTPs should use an approved template.
  const message =
    otp && cfg.otpTemplate
      ? {
          type: "template",
          template: {
            name: cfg.otpTemplate,
            language: { code: "en_US" },
            components: [
              { type: "body", parameters: [{ type: "text", text: otp }] },
              { type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: otp }] },
            ],
          },
        }
      : { type: "text", text: { body } };
  await post(`https://graph.facebook.com/v23.0/${encodeURIComponent(cfg.phoneNumberId)}/messages`, {
    headers: { authorization: `Bearer ${cfg.token}`, "content-type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", to: to.slice(1), ...message }),
  });
}

/** Generic HTTP SMS gateway (form POST), the shape most Bangladeshi bulk-SMS providers accept. */
async function sms(cfg: ProviderConfig["sms"], to: string, body: string) {
  await post(cfg.url, { body: new URLSearchParams({ api_key: cfg.apiKey, senderid: cfg.senderId, number: to.slice(1), message: body }) });
}

/**
 * Sends on the preferred channel and falls back to the other.
 * With nothing configured, development logs the message; production fails.
 */
export async function sendMessage(to: string, body: string, opts: { prefer?: Channel; otp?: string } = {}): Promise<Channel | "console"> {
  const cfg = await getProviders();
  // Meta accepts out-of-window free text and then silently drops it, so the fallback would never fire.
  // Anything that isn't a templated OTP therefore goes by SMS first when SMS is set up.
  const templated = !!(opts.otp && cfg.whatsapp.otpTemplate);
  const order: Channel[] = opts.prefer === "sms" || !templated ? ["sms", "whatsapp"] : ["whatsapp", "sms"];
  const enabled = order.filter((c) => cfg[c].enabled);
  if (!enabled.length) {
    if (isProduction) throw new Error("No WhatsApp or SMS provider is configured");
    console.info(`[message → ${to}] ${body}`);
    return "console";
  }
  let last: unknown;
  for (const channel of enabled) {
    try {
      if (channel === "whatsapp") await whatsapp(cfg.whatsapp, to, body, opts.otp);
      else await sms(cfg.sms, to, body);
      return channel;
    } catch (err) {
      last = err;
    }
  }
  throw last;
}
