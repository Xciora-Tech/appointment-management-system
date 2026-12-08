import "server-only";
import { randomInt, randomUUID } from "node:crypto";
import { getEnv } from "@/env";
import { collections } from "@/lib/server/mongodb";
import { hmac, safeEqual } from "@/lib/server/crypto";
import { badRequest } from "@/lib/server/http";

/** Built-in fallback when Turnstile isn't configured. Stops naive bots only. */
export function newChallenge() {
  const a = randomInt(2, 10);
  const b = randomInt(2, 10);
  const id = randomUUID();
  const exp = Date.now() + 5 * 60_000;
  return { question: `${a} + ${b}`, token: `${id}.${exp}.${hmac("captcha", `${id}.${exp}.${a + b}`)}` };
}

export async function verifyCaptcha(input: { token: string; answer?: string }, ip: string) {
  const secret = getEnv().TURNSTILE_SECRET_KEY;
  const fail = () => badRequest("CAPTCHA check failed. Please try again.");
  if (secret) {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret, response: input.token, remoteip: ip }),
      signal: AbortSignal.timeout(8000),
    });
    if (!((await res.json()) as { success?: boolean }).success) throw fail();
    return;
  }
  const [id, exp, sig] = input.token.split(".");
  if (!id || !sig || Number(exp) < Date.now() || !safeEqual(sig, hmac("captcha", `${id}.${exp}.${Number(input.answer)}`))) throw fail();
  const { rates } = await collections();
  // Single use.
  await rates.insertOne({ _id: `captcha:${id}`, count: 1, expiresAt: new Date(Number(exp)) }).catch(() => {
    throw fail();
  });
}
