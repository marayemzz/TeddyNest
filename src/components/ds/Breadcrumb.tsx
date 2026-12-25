import { t } from "@/lib/i18n";
import Link from "next/link";
import { ArrowLeft2 } from "iconsax-react";
import styles from "./Breadcrumb.module.css";

/** Figma: Breadcrumb (27:8272). Parents grey-600, current item Basic/Primary, arrow-left 16px. */
export type Crumb = { label: string; href?: string };

export function Breadcrumb({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label={t("مسار الصفحة")} className={styles.crumbs}>
      {items.map((c, i) => {
        const last = i === items.length - 1;
        return (
          <span key={c.label} className={styles.item}>
            {c.href && !last ? (
              <Link href={c.href} className={styles.link}>
                {c.label}
              </Link>
            ) : (
              <span className={last ? styles.current : styles.link} aria-current={last ? "page" : undefined}>
                {c.label}
              </span>
            )}
            {!last && (
              <ArrowLeft2 size={16} variant="Linear" color="currentColor" className={`${styles.sep} dirIcon`} />
            )}
          </span>
        );
      })}
    </nav>
  );
}
