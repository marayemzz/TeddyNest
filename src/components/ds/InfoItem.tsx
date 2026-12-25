import type { ReactNode } from "react";
import styles from "./InfoItem.module.css";

/** Figma: infoItem (2068:14989), vertical: label AR/labelMedium black, value AR/bodyMedium grey-700. */
export function InfoItem({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={styles.item}>
      <dt className={styles.label}>{label}</dt>
      <dd className={styles.value}>{children}</dd>
    </div>
  );
}

export function InfoGrid({ children, columns = 3 }: { children: ReactNode; columns?: number }) {
  return (
    <dl className={styles.grid} style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
      {children}
    </dl>
  );
}
