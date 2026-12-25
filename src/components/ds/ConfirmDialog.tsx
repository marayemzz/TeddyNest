"use client";

import { t } from "@/lib/i18n";

import { CloseCircle } from "iconsax-react";
import { useEffect, useRef, type ReactNode } from "react";
import { Button, type ButtonVariant } from "./Button";
import { H3 } from "./Section";
import styles from "./ConfirmDialog.module.css";
import { asset } from "@/lib/routes";

/**
 * Figma: Confirmation Message (2072:10669), Type=Confirm.
 * Header (close + H3), illustration + message, actions (primary + Tertiary cancel).
 */
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel = t("الغاء"),
  tone = "elevated",
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  /** Figma button for the confirm action: success, danger or confirmation. */
  tone?: ButtonVariant;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog ref={ref} className={styles.dialog} onClose={onClose} onCancel={onClose}>
      <div className={styles.header}>
        <H3>{title}</H3>
        <button type="button" className={styles.close} onClick={onClose} aria-label={t("إغلاق")}>
          <CloseCircle variant="Linear" color="currentColor" />
        </button>
      </div>
      <div className={styles.body}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={asset("/illustrations/question-accent.svg")} alt="" width={183} height={158} />
        <p className={styles.message}>{message}</p>
      </div>
      <div className={styles.actions}>
        <Button variant={tone} block size="medium" onClick={onConfirm}>
          {confirmLabel}
        </Button>
        <Button variant="tertiary" block size="medium" onClick={onClose}>
          {cancelLabel}
        </Button>
      </div>
    </dialog>
  );
}

/**
 * Same Confirmation Message frame (2072:10669) with fields in the body instead of the illustration.
 * Used for short forms: check-in, check-out, status change, room transfer.
 */
export function FormDialog({
  open,
  title,
  children,
  confirmLabel,
  cancelLabel = t("الغاء"),
  confirmDisabled,
  wide,
  tone = "elevated",
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  confirmDisabled?: boolean;
  wide?: boolean;
  tone?: ButtonVariant;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog ref={ref} className={styles.dialog} data-wide={wide || undefined} onClose={onClose} onCancel={onClose}>
      <div className={styles.header}>
        <H3>{title}</H3>
        <button type="button" className={styles.close} onClick={onClose} aria-label={t("إغلاق")}>
          <CloseCircle variant="Linear" color="currentColor" />
        </button>
      </div>
      <div className={styles.formBody}>{open && children}</div>
      <div className={styles.actions}>
        <Button variant={tone} block size="medium" onClick={onConfirm} disabled={confirmDisabled}>
          {confirmLabel}
        </Button>
        <Button variant="tertiary" block size="medium" onClick={onClose}>
          {cancelLabel}
        </Button>
      </div>
    </dialog>
  );
}
