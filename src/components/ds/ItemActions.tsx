import { t } from "@/lib/i18n";
import Link from "next/link";
import { Copy, Edit2, Eye } from "iconsax-react";
import styles from "./ItemActions.module.css";

/** Figma: ItemActions (2641:67751): Duplicate / Edit / View, each a Tertiary icon-only button. */
export function ItemActions({
  viewHref,
  editHref,
  onDuplicate,
}: {
  viewHref?: string;
  editHref?: string;
  onDuplicate?: () => void;
}) {
  return (
    <div className={styles.actions}>
      {viewHref && (
        <Link href={viewHref} className={styles.btn} aria-label={t("عرض")} title={t("عرض")}>
          <Eye variant="Linear" color="currentColor" />
        </Link>
      )}
      {editHref && (
        <Link href={editHref} className={styles.btn} aria-label={t("تعديل")} title={t("تعديل")}>
          <Edit2 variant="Linear" color="currentColor" />
        </Link>
      )}
      {onDuplicate && (
        <button type="button" className={styles.btn} onClick={onDuplicate} aria-label={t("نسخ")} title={t("نسخ")}>
          <Copy variant="Linear" color="currentColor" />
        </button>
      )}
    </div>
  );
}
