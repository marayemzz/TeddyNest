import { t } from "@/lib/i18n";
import type { ReactNode } from "react";
import { ArrowRight2 } from "iconsax-react";
import Link from "next/link";
import styles from "./PageBar.module.css";

/**
 * Page header bar used by form / detail pages in Figma:
 * BackBtn (Secondary icon-only) + Breadcrumb (+ status) at the start, actions at the end.
 */
export function PageBar({
  backHref,
  start,
  actions,
  surface = true,
}: {
  backHref?: string;
  start?: ReactNode;
  actions?: ReactNode;
  surface?: boolean;
}) {
  return (
    <div className={styles.bar} data-surface={surface || undefined}>
      <div className={styles.start}>
        {backHref && (
          <Link href={backHref} className={styles.back} aria-label={t("رجوع")}>
            <ArrowRight2 variant="Linear" color="currentColor" className="dirIcon" />
          </Link>
        )}
        {start}
      </div>
      {actions && <div className={styles.actions}>{actions}</div>}
    </div>
  );
}
