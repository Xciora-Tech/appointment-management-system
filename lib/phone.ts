/** Normalises Bangladeshi mobile numbers to +8801XXXXXXXXX; returns null if invalid. */
export function normalizePhone(input: string): string | null {
  const ascii = input.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)));
  let digits = ascii.replace(/[\s\-().]/g, "").replace(/^\+/, "").replace(/^00/, "");
  if (digits.startsWith("880")) digits = digits.slice(3);
  digits = digits.replace(/^0/, "");
  return /^1[3-9]\d{8}$/.test(digits) ? `+880${digits}` : null;
}
