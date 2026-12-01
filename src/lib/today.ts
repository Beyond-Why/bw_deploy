/** The site's time zone: "today", "3 days ago", "New this week" and the
 *  countdown all turn over at midnight in India. */
export const SITE_TIME_ZONE = "Asia/Kolkata";

/** YYYY-MM-DD for `date` in the site's time zone (en-CA formats as ISO). */
export function isoDayIn(date: Date, timeZone = SITE_TIME_ZONE): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

/** The request date. Read once per request on the server and passed down,
 *  so server and client render the same text. */
export function todayIso(): string {
  return isoDayIn(new Date());
}
