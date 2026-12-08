import type { Metadata } from "next";

/* ──────────────────────────────────────────────────────────────
   SEO helpers — the one place the site URL is read, plus builders
   for per-page metadata and JSON-LD so route files stay short.
   ────────────────────────────────────────────────────────────── */

export const SITE_NAME = "Beyond Why";

export const SITE_DESCRIPTION =
  "Serialized intellectual journeys, insight cards, and builder logs. Exploring ideas beyond the surface.";

export const SITE_LOCALE = "en_US";

/** Absolute origin, no trailing slash. Set NEXT_PUBLIC_SITE_URL per environment. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://beyondwhy.org").replace(
  /\/+$/,
  ""
);

/** Logo used for the Organization publisher (ink variant reads on white, which is where search results show it). */
export const LOGO_PATH = "/logo/apertures-ink-512.png";

export function absoluteUrl(path = "/"): string {
  if (/^https?:\/\//.test(path)) return path;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

function nonEmpty(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;
}

/** Frontmatter seoTitle when set, else the given page title. */
export function seoTitle(frontmatter: { seoTitle?: unknown } | undefined, fallback: string): string {
  return nonEmpty(frontmatter?.seoTitle) ?? fallback;
}

/** Frontmatter keywords as a clean list — non-strings and blanks dropped. */
export function keywordList(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const keywords = value.filter((k): k is string => typeof k === "string" && k.trim() !== "").map((k) => k.trim());
  return keywords.length > 0 ? keywords : undefined;
}

/* ── PUBLISHING STATE ── */

interface PublishableFrontmatter {
  title?: unknown;
  comingSoon?: unknown;
  publishedAt?: unknown;
  date?: unknown;
  updated?: unknown;
}

/** gray-matter turns unquoted YAML dates into Date objects; quoted ones stay strings. */
export function toDate(value: unknown): Date | undefined {
  if (value instanceof Date) return isNaN(value.getTime()) ? undefined : value;
  if (typeof value === "string" && value.trim() !== "") {
    const date = new Date(value);
    return isNaN(date.getTime()) ? undefined : date;
  }
  return undefined;
}

/** Zero-byte placeholder MDX files parse to empty frontmatter — no title. */
export function isPlaceholder(frontmatter: PublishableFrontmatter | undefined): boolean {
  return !nonEmpty(frontmatter?.title);
}

export function publishedDate(fm: PublishableFrontmatter): Date | undefined {
  return toDate(fm.publishedAt) ?? toDate(fm.date);
}

/* ── METADATA ── */

/** For sign-in, profile and other private pages. */
export const NOINDEX: Metadata["robots"] = { index: false, follow: true };

interface PageMetadataInput {
  /** Bare title — the root layout's template appends " | Beyond Why". */
  title: string;
  description?: string;
  /** Clean path, no query string. Used for canonical and og:url. */
  path: string;
  type?: "website" | "article";
  publishedTime?: Date;
  modifiedTime?: Date;
  tags?: string[];
  section?: string;
  noindex?: boolean;
}

/**
 * Title, description, canonical, Open Graph and Twitter tags for a content
 * page. og/twitter images come from the route's opengraph-image file.
 * openGraph is re-stated in full because Next replaces nested metadata
 * objects rather than merging them with the root layout's.
 */
export function pageMetadata({
  title,
  description,
  path,
  type = "website",
  publishedTime,
  modifiedTime,
  tags,
  section,
  noindex,
}: PageMetadataInput): Metadata {
  const openGraph: NonNullable<Metadata["openGraph"]> =
    type === "article"
      ? {
          type: "article",
          title,
          description,
          url: path,
          siteName: SITE_NAME,
          locale: SITE_LOCALE,
          publishedTime: publishedTime?.toISOString(),
          modifiedTime: modifiedTime?.toISOString(),
          tags: tags && tags.length > 0 ? tags : undefined,
          section,
        }
      : { type: "website", title, description, url: path, siteName: SITE_NAME, locale: SITE_LOCALE };

  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph,
    twitter: { card: "summary_large_image", title, description },
    ...(noindex ? { robots: NOINDEX } : {}),
  };
}

/* ── JSON-LD ── */

type JsonLdObject = Record<string, unknown>;

export function organizationJsonLd(withContext = false): JsonLdObject {
  return {
    ...(withContext ? { "@context": "https://schema.org" } : {}),
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: SITE_NAME,
    url: absoluteUrl("/"),
    logo: { "@type": "ImageObject", url: absoluteUrl(LOGO_PATH), width: 512, height: 512 },
  };
}

export function websiteJsonLd(): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    name: SITE_NAME,
    description: SITE_DESCRIPTION,
    url: absoluteUrl("/"),
    inLanguage: "en",
    publisher: { "@id": `${SITE_URL}/#organization` },
  };
}

interface ArticleJsonLdInput {
  headline: string;
  description?: string;
  path: string;
  images: (string | undefined)[];
  datePublished?: Date;
  dateModified?: Date;
  keywords?: string[];
  position?: number;
  partOf?: { name: string; path: string };
}

export function articleJsonLd({
  headline,
  description,
  path,
  images,
  datePublished,
  dateModified,
  keywords,
  position,
  partOf,
}: ArticleJsonLdInput): JsonLdObject {
  const organization = organizationJsonLd();
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline,
    description,
    image: images.filter(Boolean).map((src) => absoluteUrl(src as string)),
    datePublished: datePublished?.toISOString(),
    dateModified: (dateModified ?? datePublished)?.toISOString(),
    author: organization,
    publisher: organization,
    mainEntityOfPage: { "@type": "WebPage", "@id": absoluteUrl(path) },
    url: absoluteUrl(path),
    inLanguage: "en",
    keywords: keywords && keywords.length > 0 ? keywords.join(", ") : undefined,
    position,
    isPartOf: partOf ? { "@type": "CreativeWorkSeries", name: partOf.name, url: absoluteUrl(partOf.path) } : undefined,
  };
}

interface CreativeWorkJsonLdInput {
  name: string;
  description?: string;
  path: string;
  images: (string | undefined)[];
  dateCreated?: Date;
  dateModified?: Date;
  /** Explorations behind it. */
  about?: { name: string; path: string }[];
}

/** A build: a CreativeWork with the explorations it draws on. */
export function creativeWorkJsonLd({ name, description, path, images, dateCreated, dateModified, about }: CreativeWorkJsonLdInput): JsonLdObject {
  const organization = organizationJsonLd();
  return {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name,
    description,
    url: absoluteUrl(path),
    image: images.filter(Boolean).map((src) => absoluteUrl(src as string)),
    dateCreated: dateCreated?.toISOString(),
    dateModified: dateModified?.toISOString(),
    author: organization,
    publisher: organization,
    inLanguage: "en",
    isBasedOn: about?.length ? about.map((a) => ({ "@type": "Article", name: a.name, url: absoluteUrl(a.path) })) : undefined,
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

/** JSON for a <script type="application/ld+json">, with "<" escaped so content can't close the tag. */
export function serializeJsonLd(data: JsonLdObject | JsonLdObject[]): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
