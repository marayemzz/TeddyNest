"use client";

import { useId, type ComponentProps, type ReactNode } from "react";
import styles from "./TextField.module.css";

/**
 * Figma: TEXTFIELD-AR (2002:5149).
 * Variants covered: Status Default / Hover / Active (focus) / Disable, Filled, Error, Text area.
 * Label (AR/labelSmall, grey-700) + optional mandatory marker, 44px field, helper text + counter.
 */
type FieldFrameProps = {
  label?: string;
  required?: boolean;
  error?: string;
  helper?: string;
  counter?: { value: number; max: number };
  children: ReactNode;
  htmlFor?: string;
  className?: string;
};

export function FieldFrame({ label, required, error, helper, counter, children, htmlFor, className }: FieldFrameProps) {
  const showFooter = Boolean(error || helper || counter);
  return (
    <div className={[styles.root, className].filter(Boolean).join(" ")} data-error={!!error || undefined}>
      {label && (
        <label className={styles.labelRow} htmlFor={htmlFor}>
          <span className={styles.label}>{label}</span>
          {required && (
            <span className={styles.mandatory} aria-hidden>
              *
            </span>
          )}
        </label>
      )}
      {children}
      {showFooter && (
        <div className={styles.footer}>
          <span className={styles.helper}>{error ?? helper}</span>
          {counter && (
            <span className={styles.counter} dir="ltr">
              {counter.value.toLocaleString("ar-EG")} / {counter.max.toLocaleString("ar-EG")}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

type TextFieldProps = Omit<ComponentProps<"input">, "size"> & {
  label?: string;
  error?: string;
  helper?: string;
  showCounter?: boolean;
  startIcon?: ReactNode;
  endIcon?: ReactNode;
  frameClassName?: string;
};

export function TextField({
  label,
  required,
  error,
  helper,
  showCounter,
  startIcon,
  endIcon,
  maxLength = 100,
  frameClassName,
  id,
  value,
  ...rest
}: TextFieldProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const length = typeof value === "string" ? value.length : 0;
  return (
    <FieldFrame
      label={label}
      required={required}
      error={error}
      helper={helper}
      counter={showCounter ? { value: length, max: maxLength } : undefined}
      htmlFor={inputId}
      className={frameClassName}
    >
      <div className={styles.field} data-disabled={rest.disabled || undefined}>
        {startIcon && <span className={styles.icon}>{startIcon}</span>}
        <input
          id={inputId}
          className={styles.input}
          value={value}
          maxLength={maxLength}
          required={required}
          aria-invalid={!!error || undefined}
          {...rest}
        />
        {endIcon && <span className={styles.icon}>{endIcon}</span>}
      </div>
    </FieldFrame>
  );
}

type TextAreaProps = ComponentProps<"textarea"> & {
  label?: string;
  error?: string;
  helper?: string;
  showCounter?: boolean;
  frameClassName?: string;
};

export function TextArea({
  label,
  required,
  error,
  helper,
  showCounter,
  maxLength = 500,
  frameClassName,
  id,
  value,
  ...rest
}: TextAreaProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const length = typeof value === "string" ? value.length : 0;
  return (
    <FieldFrame
      label={label}
      required={required}
      error={error}
      helper={helper}
      counter={showCounter ? { value: length, max: maxLength } : undefined}
      htmlFor={inputId}
      className={frameClassName}
    >
      <div className={`${styles.field} ${styles.areaField}`}>
        <textarea
          id={inputId}
          className={`${styles.input} ${styles.area}`}
          value={value}
          maxLength={maxLength}
          aria-invalid={!!error || undefined}
          {...rest}
        />
      </div>
    </FieldFrame>
  );
}
