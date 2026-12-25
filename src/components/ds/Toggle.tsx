"use client";

import { useId } from "react";
import styles from "./Toggle.module.css";

/** Figma: Toggle-List (label + description + Toggle 36x20, on = Basic/Accent, off = #e2e4e7). */
export function ToggleList({
  label,
  description,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className={styles.row} data-disabled={disabled || undefined}>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        className={styles.toggle}
        onClick={() => onChange(!checked)}
      >
        <span className={styles.knob} />
      </button>
      <label htmlFor={id} className={styles.text}>
        <span className={styles.label}>{label}</span>
        {description && <span className={styles.desc}>{description}</span>}
      </label>
    </div>
  );
}

/** The Toggle (36x20) on its own, for table cells such as the permission matrix. */
export function Toggle({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      className={styles.toggle}
      onClick={() => onChange(!checked)}
    >
      <span className={styles.knob} />
    </button>
  );
}
