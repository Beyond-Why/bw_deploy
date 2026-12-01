import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/icons/Icon";
import { SOURCE_ICON } from "@/components/icons/iconPaths";
import { typeLabel } from "@/lib/explore";
import { getResource } from "@/lib/loaders";
import { pageMetadata } from "@/lib/seo";
import styles from "./page.module.css";

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const r = await getResource(id);
  if (!r) notFound();
  return pageMetadata({
    title: r.title,
    description: `${typeLabel(r.type)} used in ${r.usages.length} ${r.usages.length === 1 ? "trail" : "trails"} on Beyond Why.`,
    path: `/resources/${id}`,
  });
}

/** One source and every trail that used it. Built from trail.json files. */
export default async function ResourcePage({ params }: PageProps) {
  const { id } = await params;
  const r = await getResource(id);
  if (!r) notFound();

  let host: string | null = null;
  if (r.url) {
    try {
      host = new URL(r.url).hostname.replace(/^www\./, "");
    } catch {
      host = null;
    }
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <span className={styles.tag}>
          <Icon name={SOURCE_ICON[r.type]} size={14} />
          {typeLabel(r.type)}
        </span>
        <h1 className={styles.title}>{r.title}</h1>
        {r.url && (
          <a href={r.url} className={styles.link} rel="noopener noreferrer" target="_blank">
            Open the source{host ? ` on ${host}` : ""}
            <span className="visually-hidden"> (opens in a new tab)</span>
          </a>
        )}
        {r.thumbnail && (
          <div className={styles.thumb}>
            <Image src={r.thumbnail} alt={`Thumbnail of ${r.title}`} fill sizes="(min-width: 760px) 720px, 100vw" />
          </div>
        )}
      </header>

      <section aria-labelledby="used-in">
        <h2 id="used-in" className={styles.h2}>
          Used in {r.usages.length} {r.usages.length === 1 ? "trail" : "trails"}
        </h2>
        <ul className={styles.usages}>
          {r.usages.map((u) => (
            <li key={u.slug} className={styles.usage}>
              <Link href={`/explore/${u.slug}`} className={styles.usageTitle}>
                {u.title}
              </Link>
              <span className={styles.steps}>
                {u.steps.length === 1 ? "Step" : "Steps"}
                {u.steps.map((n) => (
                  <Link key={n} href={`/explore/${u.slug}?view=trail#step-${n}`} className={styles.step} aria-label={`Step ${n} of ${u.title}`}>
                    {n}
                  </Link>
                ))}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
