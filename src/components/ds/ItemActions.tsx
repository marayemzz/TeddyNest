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
        <Link href={viewHref} className={styles.btn} aria-label="عرض" title="عرض">
          <Eye variant="Linear" color="currentColor" />
        </Link>
      )}
      {editHref && (
        <Link href={editHref} className={styles.btn} aria-label="تعديل" title="تعديل">
          <Edit2 variant="Linear" color="currentColor" />
        </Link>
      )}
      {onDuplicate && (
        <button type="button" className={styles.btn} onClick={onDuplicate} aria-label="نسخ" title="نسخ">
          <Copy variant="Linear" color="currentColor" />
        </button>
      )}
    </div>
  );
}
