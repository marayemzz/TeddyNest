"use client";

import { t } from "@/lib/i18n";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useAccess } from "@/lib/access";
import { isActive, navFor, type NavItem } from "./nav";
import styles from "./Sidebar.module.css";

/**
 * Figma: TN Sidebar Navigation (7028:100031), Expanded=true / false.
 * Menu Item Main/Sub with Current states; groups "TN Nav / Admissions" and "TN Nav / Requests"
 * open (Opened=true) on the active route.
 */
export function Sidebar({ expanded }: { expanded: boolean }) {
  const pathname = usePathname();
  const { can, session } = useAccess();
  const nav = navFor((a) => can(a), session.role);
  const activeGroup = nav.find((n) => n.children?.some((c) => isActive(pathname, c.href)))?.key;
  const [open, setOpen] = useState<string | undefined>(activeGroup);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- follow route changes: open the active group, close the others
    setOpen(activeGroup);
  }, [activeGroup]);

  return (
    <aside className={styles.sidebar} data-expanded={expanded} aria-label={t("القائمة الرئيسية")}>
      <nav className={styles.nav}>
        {nav.map((item) =>
          item.children ? (
            <Group
              key={item.key}
              item={item}
              pathname={pathname}
              expanded={expanded}
              open={open === item.key}
              onToggle={() => setOpen((o) => (o === item.key ? undefined : item.key))}
            />
          ) : (
            <MainItem key={item.key} item={item} current={isActive(pathname, item.href!)} expanded={expanded} />
          ),
        )}
      </nav>
    </aside>
  );
}

function MainItem({ item, current, expanded }: { item: NavItem; current: boolean; expanded: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href!}
      className={styles.item}
      data-current={current || undefined}
      aria-current={current ? "page" : undefined}
      title={expanded ? undefined : item.label}
    >
      <Icon variant="Outline" color="currentColor" className={styles.icon} />
      <span className={styles.label}>{item.label}</span>
    </Link>
  );
}

function Group({
  item,
  pathname,
  expanded,
  open,
  onToggle,
}: {
  item: NavItem;
  pathname: string;
  expanded: boolean;
  open: boolean;
  onToggle: () => void;
}) {
  const Icon = item.icon;
  const hasCurrent = item.children!.some((c) => isActive(pathname, c.href));

  if (!expanded) {
    // Icon-only state: the group icon leads to its first page.
    return (
      <Link
        href={item.children![0].href}
        className={styles.item}
        data-current={hasCurrent || undefined}
        title={item.label}
      >
        <Icon variant="Outline" color="currentColor" className={styles.icon} />
        <span className={styles.label}>{item.label}</span>
      </Link>
    );
  }

  return (
    <div className={styles.group} data-open={open || undefined}>
      <button
        type="button"
        className={styles.item}
        data-current={open || undefined}
        aria-expanded={open}
        onClick={onToggle}
      >
        <Icon variant="Outline" color="currentColor" className={styles.icon} />
        <span className={styles.label}>{item.label}</span>
      </button>
      <div className={styles.subWrap} aria-hidden={!open}>
        <div className={styles.subs}>
          {item.children!.map((c) => {
            const current = isActive(pathname, c.href);
            return (
              <Link
                key={c.href}
                href={c.href}
                className={styles.sub}
                data-current={current || undefined}
                aria-current={current ? "page" : undefined}
                tabIndex={open ? 0 : -1}
              >
                {c.label}
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
