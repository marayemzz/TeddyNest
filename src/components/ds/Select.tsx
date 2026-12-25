"use client";

import { t } from "@/lib/i18n";

import { ArrowDown2 } from "iconsax-react";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { FieldFrame } from "./TextField";
import fieldStyles from "./TextField.module.css";
import styles from "./Select.module.css";

/**
 * Figma: TEXTFIELD-AR (suffix icon arrow-down) opening Dropdown-Menu (21:5059)
 * built from .Dropdown-Item AR=true (Default / Hover / Focused = selected, Accent text).
 */
export type SelectOption = { value: string; label: string };

type SelectProps = {
  label?: string;
  required?: boolean;
  error?: string;
  placeholder?: string;
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  icon?: ReactNode;
  className?: string;
  name?: string;
  disabled?: boolean;
};

export function Select({
  label,
  required,
  error,
  placeholder = t("اختر"),
  options,
  value,
  onChange,
  icon,
  className,
  name,
  disabled,
}: SelectProps) {
  const [open, setOpen] = useState(false);
  const [portal, setPortal] = useState<HTMLElement | null>(null);
  const [active, setActive] = useState(-1);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);
  const [pos, setPos] = useState<CSSProperties>({});
  const id = useId();
  const listId = `${id}-list`;
  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!rootRef.current?.contains(t) && !menuRef.current?.contains(t)) setOpen(false);
    };
    const onScroll = (e: Event) => {
      if (!menuRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onScroll);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onScroll);
    };
  }, [open]);

  // The menu is portalled to <body> (or the open dialog) so tables and scroll areas never clip it.
  useLayoutEffect(() => {
    if (!open || !rootRef.current) return;
    const r = rootRef.current.getBoundingClientRect();
    const width = Math.max(r.width, 200);
    const below = window.innerHeight - r.bottom;
    const up = below < 300 && r.top > below;

    setPos({
      position: "fixed",
      width,
      right: window.innerWidth - r.right,
      ...(up ? { bottom: window.innerHeight - r.top + 4 } : { top: r.bottom + 4 }),
    });
  }, [open]);

  const openMenu = () => {
    // Inside a modal <dialog> the menu must live in the dialog's top layer to be clickable.
    setPortal(rootRef.current?.closest("dialog") ?? document.body);
    setActive(
      Math.max(
        0,
        options.findIndex((o) => o.value === value),
      ),
    );
    setOpen(true);
  };

  const choose = (v: string) => {
    onChange(v);
    setOpen(false);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (!open && (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      openMenu();
      return;
    }
    if (!open) return;
    if (e.key === "Escape") setOpen(false);
    else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(options.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (options[active]) choose(options[active].value);
    } else if (e.key === "Tab") setOpen(false);
  };

  return (
    <FieldFrame label={label} required={required} error={error} htmlFor={id} className={className}>
      <div className={styles.wrap} ref={rootRef}>
        <button
          id={id}
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-haspopup="listbox"
          disabled={disabled}
          className={fieldStyles.field}
          data-active={open || undefined}
          data-filled={!!selected || undefined}
          onClick={() => (open ? setOpen(false) : openMenu())}
          onKeyDown={onKeyDown}
        >
          {icon && <span className={fieldStyles.icon}>{icon}</span>}
          <span className={`${fieldStyles.input} ${styles.value}`} data-placeholder={!selected || undefined}>
            {selected?.label ?? placeholder}
          </span>
          <span className={fieldStyles.icon} aria-hidden>
            <ArrowDown2 variant="Linear" color="currentColor" />
          </span>
        </button>
        {name && <input type="hidden" name={name} value={value} />}
        {open &&
          portal &&
          createPortal(
            <ul className={styles.menu} role="listbox" id={listId} ref={menuRef} style={pos} dir="rtl">
              {options.map((o, i) => (
                <li
                  key={o.value}
                  role="option"
                  aria-selected={o.value === value}
                  className={styles.item}
                  data-active={i === active || undefined}
                  onMouseEnter={() => setActive(i)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(o.value)}
                >
                  {o.label}
                </li>
              ))}
            </ul>,
            portal,
          )}
      </div>
    </FieldFrame>
  );
}
