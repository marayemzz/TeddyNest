import type { ReactNode } from "react";
import styles from "./Section.module.css";

/** Figma: H3 (2026:5498): AR/H3 black, 3px Basic/Accent underline, optional subheading. */
export function H3({ children, subheading }: { children: ReactNode; subheading?: string }) {
  return (
    <div className={styles.h3}>
      <h3 className={styles.h3Title}>{children}</h3>
      {subheading && <p className={styles.h3Sub}>{subheading}</p>}
    </div>
  );
}

/**
 * Section card used on every page: grey-50 fill, padding 24, gap 16.
 * The header row holds the H3 at the start and optional actions at the end.
 */
export function Section({
  title,
  subheading,
  actions,
  children,
  className,
}: {
  title?: string;
  subheading?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={[styles.section, className].filter(Boolean).join(" ")}>
      {(title || actions) && (
        <div className={styles.header}>
          {title && <H3 subheading={subheading}>{title}</H3>}
          {actions && <div className={styles.actions}>{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

/** A row of fields: gap 32, every child takes equal width (3 per row in Figma). */
export function FieldRow({ children, columns = 3 }: { children: ReactNode; columns?: number }) {
  return (
    <div className={styles.fieldRow} style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
      {children}
    </div>
  );
}
