import { t } from "@/lib/i18n";
import Link from "next/link";
import { Call, Copy, Edit2, Eye, MessageText1, Trash } from "iconsax-react";
import styles from "./ItemActions.module.css";

/**
 * Figma: ItemActions (2641:67751): Duplicate / Edit / View, each a Tertiary icon-only button,
 * plus Delete (2648:69015). Message and Call use the same Tertiary icon-only button.
 */
export function ItemActions({
  viewHref,
  editHref,
  onEdit,
  onDuplicate,
  onDelete,
  messageHref,
  callPhone,
}: {
  viewHref?: string;
  editHref?: string;
  onEdit?: () => void;
  onDuplicate?: () => void;
  onDelete?: () => void;
  messageHref?: string;
  /** Opens the phone dialer. */
  callPhone?: string;
}) {
  return (
    <div className={styles.actions}>
      {viewHref && (
        <Link href={viewHref} className={styles.btn} aria-label={t("عرض")} title={t("عرض")}>
          <Eye variant="Linear" color="currentColor" />
        </Link>
      )}
      {messageHref && (
        <Link href={messageHref} className={styles.btn} aria-label={t("مراسلة")} title={t("مراسلة")}>
          <MessageText1 variant="Linear" color="currentColor" />
        </Link>
      )}
      {callPhone && (
        <a href={`tel:${callPhone}`} className={styles.btn} aria-label={t("اتصال")} title={t("اتصال")}>
          <Call variant="Linear" color="currentColor" />
        </a>
      )}
      {editHref && (
        <Link href={editHref} className={styles.btn} aria-label={t("تعديل")} title={t("تعديل")}>
          <Edit2 variant="Linear" color="currentColor" />
        </Link>
      )}
      {onEdit && (
        <button type="button" className={styles.btn} onClick={onEdit} aria-label={t("تعديل")} title={t("تعديل")}>
          <Edit2 variant="Linear" color="currentColor" />
        </button>
      )}
      {onDuplicate && (
        <button type="button" className={styles.btn} onClick={onDuplicate} aria-label={t("نسخ")} title={t("نسخ")}>
          <Copy variant="Linear" color="currentColor" />
        </button>
      )}
      {onDelete && (
        <button
          type="button"
          className={styles.btn}
          data-danger
          onClick={onDelete}
          aria-label={t("حذف")}
          title={t("حذف")}
        >
          <Trash variant="Linear" color="currentColor" />
        </button>
      )}
    </div>
  );
}
