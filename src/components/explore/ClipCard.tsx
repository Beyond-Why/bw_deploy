import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/icons/Icon";
import { formatDuration, type ClipCardData } from "@/lib/explore";
import { MotifArt } from "./MotifArt";
import styles from "./ClipCard.module.css";
import tones from "./tones.module.css";

/** "Clips": a tall 9:16 thumbnail for an experiment step or a build-log
 *  clip, with the title and a grey meta line underneath. */
export function ClipCard({ data }: { data: ClipCardData }) {
  return (
    <Link href={data.href} className={styles.card}>
      <span className={`${styles.thumb} ${tones[data.tone]}`}>
        {data.poster ? (
          <Image src={data.poster} alt="" fill sizes="(min-width: 1000px) 20vw, 170px" className={styles.image} />
        ) : (
          <MotifArt motif={data.motif} shape="tall" />
        )}
        {data.video && (
          <span className={styles.duration}>
            <Icon name="src-video" size={12} />
            {data.duration ? formatDuration(data.duration) : null}
            <span className="visually-hidden"> video</span>
          </span>
        )}
      </span>
      <span className={styles.title}>{data.title}</span>
      <span className={styles.from}>{data.from}</span>
    </Link>
  );
}

/** The Clips carousel: 5 visible on desktop, 3 under 1000px, ~2 on phones; the rest scroll sideways. */
export function ClipRow({ children }: { children: React.ReactNode }) {
  return <div className={styles.row}>{children}</div>;
}
