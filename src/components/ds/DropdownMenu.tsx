"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import styles from "./Select.module.css";
import own from "./DropdownMenu.module.css";

/**
 * Figma: Dropdown-Menu (21:5059) with .Dropdown-Item AR=true, opened from any trigger
 * (the Topbar user button). Items can carry a second line (AR/bodySmall grey-600).
 */
export type MenuItem = { value: string; label: string; description?: string; selected?: boolean };

export function DropdownMenu({
  trigger,
  items,
  onSelect,
  heading,
  label,
}: {
  trigger: (props: { open: boolean; toggle: () => void }) => ReactNode;
  items: MenuItem[];
  onSelect: (value: string) => void;
  heading?: string;
  label: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className={own.wrap} ref={ref}>
      {trigger({ open, toggle: () => setOpen((o) => !o) })}
      {open && (
        <div className={`${styles.menu} ${own.menu}`} role="menu" aria-label={label}>
          {heading && <p className={own.heading}>{heading}</p>}
          {items.map((i) => (
            <button
              key={i.value}
              type="button"
              role="menuitemradio"
              aria-checked={i.selected || false}
              className={`${styles.item} ${own.item}`}
              onClick={() => {
                onSelect(i.value);
                setOpen(false);
              }}
            >
              <span>{i.label}</span>
              {i.description && <span className={own.desc}>{i.description}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
