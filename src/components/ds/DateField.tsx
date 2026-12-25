"use client";

import { t } from "@/lib/i18n";

import { Calendar2 } from "iconsax-react";
import { useId, useRef } from "react";
import { fmtDayDate } from "@/lib/format";
import { FieldFrame } from "./TextField";
import fieldStyles from "./TextField.module.css";
import styles from "./Select.module.css";

/**
 * TEXTFIELD-AR with the calendar-2 suffix icon (Figma "التاريخ").
 * Shows the weekday and the date (الجمعة ٢٥/١٢/٢٠٢٦) and opens the browser date picker.
 */
export function DateField({
  label,
  required,
  error,
  value,
  onChange,
  className,
  placeholder = t("اختر التاريخ"),
  min,
}: {
  label?: string;
  required?: boolean;
  error?: string;
  value: string;
  onChange: (iso: string) => void;
  className?: string;
  placeholder?: string;
  min?: string;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const open = () => {
    const el = input.current;
    if (!el) return;
    if (typeof el.showPicker === "function") el.showPicker();
    else el.focus();
  };
  return (
    <FieldFrame label={label} required={required} error={error} htmlFor={id} className={className}>
      <div className={styles.wrap}>
        <button id={id} type="button" className={fieldStyles.field} data-filled={!!value || undefined} onClick={open}>
          <span className={`${fieldStyles.input} ${styles.value}`} data-placeholder={!value || undefined}>
            {value ? fmtDayDate(value) : placeholder}
          </span>
          <span className={fieldStyles.icon} aria-hidden>
            <Calendar2 variant="Linear" color="currentColor" />
          </span>
        </button>
        <input
          ref={input}
          type="date"
          tabIndex={-1}
          aria-hidden
          className="sr-only"
          value={value}
          min={min}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
    </FieldFrame>
  );
}
