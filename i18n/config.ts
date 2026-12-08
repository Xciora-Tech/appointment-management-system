export const LOCALES = ["en", "bn"] as const;
export type Locale = (typeof LOCALES)[number];
export const LOCALE_COOKIE = "NEXT_LOCALE";
export const LOCALE_NAMES: Record<Locale, string> = { en: "English", bn: "বাংলা" };
export const isLocale = (v: unknown): v is Locale => LOCALES.includes(v as Locale);
