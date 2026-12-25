import styles from "./StatisticCard.module.css";

/** Figma: Statistic Card (2572:56979). Title / Value / footer, optional unit. */
export function StatisticCard({
  title,
  value,
  footer,
  unit,
}: {
  title: string;
  value: string;
  footer?: string;
  unit?: string;
}) {
  return (
    <div className={styles.card}>
      <p className={styles.title}>{title}</p>
      <div className={styles.valueRow}>
        <p className={styles.value}>{value}</p>
        {unit && <p className={styles.unit}>{unit}</p>}
      </div>
      {footer && <p className={styles.footer}>{footer}</p>}
    </div>
  );
}

export function StatisticRow({ children }: { children: React.ReactNode }) {
  return <div className={styles.row}>{children}</div>;
}
