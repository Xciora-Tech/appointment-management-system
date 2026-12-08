import { randomInt } from "node:crypto";
import { z } from "zod";
import { isProduction } from "@/env";
import { ApiError, badRequest, clientIp, handler, parseBody } from "@/lib/server/http";
import { rateLimit } from "@/lib/server/rate-limit";
import { verifyCaptcha } from "@/lib/server/captcha";
import { collections } from "@/lib/server/mongodb";
import { hmac } from "@/lib/server/crypto";
import { sendMessage } from "@/lib/server/messaging";
import { getBusiness } from "@/lib/server/repos/settings";
import { normalizePhone } from "@/lib/phone";

const schema = z.object({
  phone: z.string().max(20),
  channel: z.enum(["whatsapp", "sms"]).default("whatsapp"),
  captcha: z.object({ token: z.string().max(4000), answer: z.string().max(10).optional() }),
});

export const POST = handler(async (req) => {
  const input = await parseBody(req, schema);
  const phone = normalizePhone(input.phone);
  if (!phone) throw badRequest("Enter a valid Bangladeshi mobile number");
  await rateLimit(`otp-ip:${clientIp(req)}`, 20, 3600);
  await verifyCaptcha(input.captcha, clientIp(req));
  await rateLimit(`otp-min:${phone}`, 1, 60);
  await rateLimit(`otp-hour:${phone}`, 5, 3600);

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const { otps } = await collections();
  await otps.updateOne(
    { _id: phone },
    { $set: { codeHash: hmac("otp", `${phone}:${code}`), attempts: 0, expiresAt: new Date(Date.now() + 5 * 60_000) } },
    { upsert: true },
  );
  const { name } = await getBusiness();
  let sentVia: string;
  try {
    sentVia = await sendMessage(phone, `${code} is your ${name} code. It expires in 5 minutes.`, { prefer: input.channel, otp: code });
  } catch (err) {
    console.error("[otp] send failed", err);
    throw new ApiError(502, "send_failed", "We couldn't send the code. Please try again shortly.");
  }
  // The code is only ever echoed back in development with no provider configured.
  return { phone, sentVia, ...(!isProduction && sentVia === "console" ? { devCode: code } : {}) };
});
