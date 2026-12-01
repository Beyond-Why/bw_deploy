"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./Navigation.module.css";

const LINKS = [
  { href: "/explore", label: "Explore" },
  { href: "/builds", label: "Builds" },
];

/** The site's sections: Explorations and Builds only. */
export function NavLinks() {
  const pathname = usePathname();
  return (
    <div className={styles.sections}>
      {LINKS.map((l) => {
        const active = pathname === l.href || pathname.startsWith(`${l.href}/`);
        return (
          <Link key={l.href} href={l.href} className={styles.section} aria-current={active ? "page" : undefined}>
            {l.label}
          </Link>
        );
      })}
    </div>
  );
}
