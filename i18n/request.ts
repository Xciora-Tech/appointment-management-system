import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { isLocale, LOCALE_COOKIE } from "./config";

/** Cookie-based locale, so booking and manage links stay the same in both languages. */
export default getRequestConfig(async () => {
  const chosen = (await cookies()).get(LOCALE_COOKIE)?.value;
  const preferred = (await headers()).get("accept-language")?.slice(0, 2);
  const locale = isLocale(chosen) ? chosen : isLocale(preferred) ? preferred : "en";
  return { locale, timeZone: "Asia/Dhaka", messages: (await import(`../messages/${locale}.json`)).default };
});
