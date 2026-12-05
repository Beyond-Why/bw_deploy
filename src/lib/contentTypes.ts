/** The only content types new engagement rows may use. Old Deep Dive
 *  rows are read through src/lib/engagementAliases.ts, never written. */
export const ENGAGEMENT_TYPES = ["exploration", "build"] as const;

export const isEngagementType = (t: unknown): t is (typeof ENGAGEMENT_TYPES)[number] =>
  typeof t === "string" && (ENGAGEMENT_TYPES as readonly string[]).includes(t);
