/** The request date as YYYY-MM-DD (UTC). Read once per request on the
 *  server and passed down, so server and client render the same text. */
export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}
