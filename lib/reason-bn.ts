/** Bangla for the reschedule-blocked reasons produced by lib/policy.ts. */
export function reasonBn(reason: string): string | undefined {
  if (reason === "Rescheduling isn't available for this booking") return "এই বুকিংয়ের সময় বদলানো যায় না";
  if (reason === "Reschedule limit reached") return "সময় বদলের সীমা শেষ";
  const closes = /^Rescheduling closes (\d+)h before the appointment$/.exec(reason);
  return closes ? `অ্যাপয়েন্টমেন্টের ${Number(closes[1]).toLocaleString("bn-BD")} ঘণ্টা আগে সময় বদল বন্ধ হয়` : undefined;
}
