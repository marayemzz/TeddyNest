import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import styles from "./Button.module.css";

/**
 * Figma component sets:
 *  elevated (2003:7840), Secondary (2003:8094), Tertiary (2003:7705), Error secondary (2003:8215),
 *  success elevated (2003:8457), success outlined (2003:8336), confirmation elevated (2003:8587),
 *  danger elevated (2003:7965). All use the "Borderradius" variable (12px).
 * Props mirror the Figma variants: Type = Label only | Left icon | Right icon | Icon only.
 * Figma "Right icon" = iconPosition "start" (right side in RTL), "Left icon" = "end".
 */
export type ButtonVariant =
  | "elevated"
  | "secondary"
  | "tertiary"
  | "error"
  | "success"
  | "successOutline"
  | "confirm"
  | "danger";

type BaseProps = {
  variant?: ButtonVariant;
  icon?: ReactNode;
  iconPosition?: "start" | "end";
  iconOnly?: boolean;
  block?: boolean;
  size?: "large" | "medium";
  children?: ReactNode;
  className?: string;
};

function classes({ variant = "elevated", iconOnly, block, size = "large", className }: BaseProps) {
  return [
    styles.btn,
    styles[variant],
    size === "medium" && styles.medium,
    iconOnly && styles.iconOnly,
    block && styles.block,
    className,
  ]
    .filter(Boolean)
    .join(" ");
}

function Inner({ icon, iconPosition = "start", iconOnly, children }: BaseProps) {
  if (iconOnly) return <span className={styles.icon}>{icon}</span>;
  return (
    <>
      {icon && iconPosition === "start" && <span className={styles.icon}>{icon}</span>}
      <span className={styles.label}>{children}</span>
      {icon && iconPosition === "end" && <span className={styles.icon}>{icon}</span>}
    </>
  );
}

export function Button(props: BaseProps & Omit<ComponentProps<"button">, "children">) {
  const { variant, icon, iconPosition, iconOnly, block, size, children, className, type, ...rest } = props;
  return (
    <button type={type ?? "button"} className={classes({ variant, iconOnly, block, size, className })} {...rest}>
      <Inner icon={icon} iconPosition={iconPosition} iconOnly={iconOnly}>
        {children}
      </Inner>
    </button>
  );
}

export function ButtonLink(props: BaseProps & Omit<ComponentProps<typeof Link>, "children" | "className">) {
  const { variant, icon, iconPosition, iconOnly, block, size, children, className, ...rest } = props;
  return (
    <Link className={classes({ variant, iconOnly, block, size, className })} {...rest}>
      <Inner icon={icon} iconPosition={iconPosition} iconOnly={iconOnly}>
        {children}
      </Inner>
    </Link>
  );
}
