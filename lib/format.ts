/** Locale-aware money, numbers, dates and times (Bangla digits in "bn"). */
export function makeFormat(locale: string, timeZone = "Asia/Dhaka") {
  const tag = locale === "bn" ? "bn-BD" : "en-GB";
  const number = (n: number, options?: Intl.NumberFormatOptions) =>
    n.toLocaleString(locale === "bn" ? "bn-BD" : "en-IN", options);
  const date = (value: string | Date, options: Intl.DateTimeFormatOptions, zone = timeZone) =>
    new Intl.DateTimeFormat(tag, { timeZone: zone, ...options }).format(new Date(value));
  return {
    number,
    money: (paisa: number, symbol = "৳") =>
      `${paisa < 0 ? "-" : ""}${symbol}${number(Math.abs(paisa) / 100, { maximumFractionDigits: 2 })}`,
    /** Salon-local minutes of the day → "3:30 PM" */
    minutes: (m: number) => date(new Date(Date.UTC(2000, 0, 1, 0, m)), { hour: "numeric", minute: "2-digit", hour12: true }, "UTC"),
    time: (at: string | Date) => date(at, { hour: "numeric", minute: "2-digit", hour12: true }),
    dateTime: (at: string | Date) =>
      date(at, { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true }),
    /** A calendar date string, "YYYY-MM-DD". */
    day: (value: string, options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }) => date(`${value}T00:00:00Z`, options, "UTC"),
    /** 0 = Sunday */
    weekday: (index: number, width: "short" | "long" = "short") => date(new Date(Date.UTC(2023, 0, 1 + index)), { weekday: width }, "UTC"),
  };
}
