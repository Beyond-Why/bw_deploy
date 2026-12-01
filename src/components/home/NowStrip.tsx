import Link from "next/link";
import { Countdown } from "@/components/build/Countdown";
import { buildNumber } from "@/lib/build";
import { relativeAge } from "@/lib/dates";
import styles from "./NowStrip.module.css";

export type NowTile =
  | { kind: "build"; build: number; title: string; href: string; date: string }
  | { kind: "milestone"; title: string; href: string; target: string }
  | { kind: "exploration"; title: string; href: string; date: string }
  | { kind: "open"; questions: number; explorations: number; href: string };

function Column({ tile, today }: { tile: NowTile; today: string }) {
  let label: string;
  let line: string;
  let sub: React.ReactNode;
  switch (tile.kind) {
    case "build":
      label = `Build ${buildNumber(tile.build)} · latest log`;
      line = tile.title;
      sub = relativeAge(tile.date, today);
      break;
    case "milestone":
      label = "Next milestone";
      line = tile.title;
      sub = <Countdown target={tile.target} variant="inline" />;
      break;
    case "exploration":
      label = "New exploration";
      line = tile.title;
      sub = relativeAge(tile.date, today);
      break;
    case "open":
      label = "Still open";
      line = `${tile.questions} ${tile.questions === 1 ? "question" : "questions"} nobody has explored yet`;
      sub = `From ${tile.explorations} ${tile.explorations === 1 ? "exploration" : "explorations"}`;
      break;
  }
  return (
    <li className={styles.item}>
      <Link href={tile.href} className={styles.col}>
        <span className={`${styles.label} ${tile.kind === "build" ? styles.green : ""}`}>{label}</span>
        <span className={styles.line}>{line}</span>
        <span className={styles.sub}>{sub}</span>
      </Link>
    </li>
  );
}

/** The "right now" strip under the hero: one band with a hairline above and
 *  below, equal columns split by vertical rules, no boxes or icons. Each
 *  column is one link. Fewer than 3 columns: the strip hides. `today` is
 *  the request date (YYYY-MM-DD, Asia/Kolkata). */
export function NowStrip({ tiles, today }: { tiles: NowTile[]; today: string }) {
  if (tiles.length < 3) return null;
  return (
    <ul className={styles.strip} aria-label="Right now" style={{ "--cols": tiles.length } as React.CSSProperties}>
      {tiles.map((tile) => (
        <Column key={tile.kind} tile={tile} today={today} />
      ))}
    </ul>
  );
}
