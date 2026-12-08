"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ProfileShell } from "./ProfileShell";
import styles from "./ProfileNav.module.css";

/** The profile's two tabs: Saved and Reading. */
export function ProfileNav({ username }: { username: string }) {
  const pathname = usePathname();
  const base = `/profile/${username}`;
  const tabs = [
    { href: base, label: "Saved" },
    { href: `${base}/reading`, label: "Reading" },
  ];

  return (
    <nav className={styles.nav} aria-label="Profile">
      <ProfileShell>
        <div className={styles.links}>
          {tabs.map((tab) => {
            const active = pathname === tab.href;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={active ? `${styles.link} ${styles.active}` : styles.link}
                aria-current={active ? "page" : undefined}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>
      </ProfileShell>
    </nav>
  );
}
