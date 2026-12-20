import type { ReactNode } from "react";
import styles from "./EmptyState.module.css";
import { asset } from "@/lib/routes";

/** Figma: Admissions – Empty (Icon Illustration + H2 heading/subheading + actions). */
export function EmptyState({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className={styles.empty}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={asset("/illustrations/question-grey.svg")} alt="" width={183} height={158} />
      <div className={styles.text}>
        <h2 className={styles.title}>{title}</h2>
        {description && <p className={styles.desc}>{description}</p>}
      </div>
      {actions && <div className={styles.actions}>{actions}</div>}
    </div>
  );
}
