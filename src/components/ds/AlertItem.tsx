import Link from "next/link";
import { ArrowLeft2 } from "iconsax-react";
import styles from "./AlertItem.module.css";

/** Dashboard "تنبيهات اليوم" item: PopLight fill, radius 12, padding 12, title labelSmall primary, time bodySmall grey-600. */
export function AlertItem({ title, time, href }: { title: string; time: string; href: string }) {
  return (
    <Link href={href} className={styles.item}>
      <span className={styles.text}>
        <span className={styles.title}>{title}</span>
        <span className={styles.time}>{time}</span>
      </span>
      <ArrowLeft2 size={16} variant="Linear" color="currentColor" className={`${styles.arrow} dirIcon`} />
    </Link>
  );
}
