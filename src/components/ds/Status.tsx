import styles from "./Status.module.css";

/** Figma: status (2033:81548). Property 1 = success | danger | warning | pending | cancelled | info | Default. */
export type StatusTone = "success" | "danger" | "warning" | "pending" | "cancelled" | "info" | "default";

export function Status({ tone = "default", children }: { tone?: StatusTone; children: React.ReactNode }) {
  return <span className={`${styles.status} ${styles[tone]}`}>{children}</span>;
}
