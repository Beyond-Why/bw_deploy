// Pure date helpers for content dates written as "YYYY-MM-DD".
// They never read the clock: anything relative ("2 days ago") takes the
// reference day as an argument, so server and client render the same text.

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAY_MS = 86_400_000;

/** "2026-12-07" → UTC midnight in ms. Throws on anything else. */
export function isoDayToUtc(iso: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) throw new Error(`Expected a YYYY-MM-DD date, got "${iso}"`);
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

/** "2026-12-07" → "7 Dec". */
export function formatDayMonth(iso: string): string {
  const [, month, day] = iso.split("-").map(Number);
  return `${day} ${MONTHS[month - 1]}`;
}

/** Whole days from `from` to `to` (both YYYY-MM-DD); negative if `to` is earlier. */
export function daysBetween(from: string, to: string): number {
  return Math.round((isoDayToUtc(to) - isoDayToUtc(from)) / DAY_MS);
}

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Past: "Today", "Yesterday", "3 days ago". Future: "Tomorrow", then the
 *  weekday up to 6 days ahead ("Sunday"). Anything further: "7 Dec". */
export function relativeDay(iso: string, today: string): string {
  const ago = daysBetween(iso, today);
  if (ago === 0) return "Today";
  if (ago === 1) return "Yesterday";
  if (ago > 1 && ago < 7) return `${ago} days ago`;
  if (ago === -1) return "Tomorrow";
  if (ago < -1 && ago > -7) return WEEKDAYS[new Date(isoDayToUtc(iso)).getUTCDay()];
  return formatDayMonth(iso);
}

/** "2026-09-14" → "14 Sep 2026". */
export function formatLongDate(iso: string): string {
  return `${formatDayMonth(iso)} ${iso.slice(0, 4)}`;
}

/** How long ago, YouTube style: "Today", "Yesterday", "3 days ago",
 *  "2 weeks ago", "1 month ago", "1 year ago". */
export function relativeAge(iso: string, today: string): string {
  const d = daysBetween(iso, today);
  if (d <= 0) return "Today";
  if (d === 1) return "Yesterday";
  const plural = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"} ago`;
  if (d < 7) return plural(d, "day");
  if (d < 30) return plural(Math.floor(d / 7), "week");
  if (d < 365) return plural(Math.floor(d / 30), "month");
  return plural(Math.floor(d / 365), "year");
}
