import Link from "next/link";
import { SOCIAL_LINKS } from "@/lib/social";
import styles from "./Footer.module.css";

const SOCIAL: { label: string; url: string }[] = [
  { label: "YouTube", url: SOCIAL_LINKS.youtube },
  { label: "X", url: SOCIAL_LINKS.x },
  { label: "Instagram", url: SOCIAL_LINKS.instagram },
];

/** The small footer on every page. */
export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <span>© 2026 Beyond Why</span>
        <nav className={styles.links} aria-label="Footer">
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
          {SOCIAL.map((s) =>
            s.url === "TODO" ? (
              <a key={s.label} href="#" data-todo="true">
                {s.label}
              </a>
            ) : (
              <a key={s.label} href={s.url} rel="noopener noreferrer" target="_blank">
                {s.label}
              </a>
            ),
          )}
        </nav>
      </div>
    </footer>
  );
}
