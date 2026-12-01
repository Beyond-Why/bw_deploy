import { createHash } from "crypto";

/** Resource key → URL id for /resources/<id> (rule in CLAUDE.md, "Content model"). */
export function resourceId(key: string): string {
  const i = key.indexOf(":");
  const prefix = key.slice(0, i);
  const rest = key.slice(i + 1);
  switch (prefix) {
    case "youtube":
    case "isbn":
    case "note":
      return `${prefix}-${rest}`;
    case "arxiv":
      return `arxiv-${rest.replace(/[/.]/g, "-")}`;
    case "doi":
    case "url":
      return `${prefix === "doi" ? "doi" : "web"}-${createHash("sha1").update(key).digest("hex").slice(0, 10)}`;
    default:
      throw new Error(`Unknown resource key prefix: "${key}"`);
  }
}
