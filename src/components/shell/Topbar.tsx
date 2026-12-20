"use client";

import { ArrowDown2, HambergerMenu, NotificationBing } from "iconsax-react";
import Link from "next/link";
import styles from "./Topbar.module.css";
import { asset } from "@/lib/routes";

/**
 * Figma: Topbar (138:13098). RTL: menu button + TeddyNest logo at the start,
 * notifications and the user menu at the end. The menu button collapses the sidebar.
 */
export function Topbar({ expanded, onToggleMenu }: { expanded: boolean; onToggleMenu: () => void }) {
  return (
    <header className={styles.topbar}>
      <div className={styles.brand}>
        <button
          type="button"
          className={styles.menu}
          onClick={onToggleMenu}
          aria-label={expanded ? "طي القائمة" : "فتح القائمة"}
          aria-expanded={expanded}
        >
          <HambergerMenu variant="Linear" color="currentColor" size={24} />
        </button>
        <Link href="/" aria-label="TeddyNest – الرئيسية">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={asset("/brand/teddynest-logo.svg")}
            alt="TeddyNest"
            width={184}
            height={64}
            className={styles.logo}
          />
        </Link>
      </div>
      <div className={styles.end}>
        <button type="button" className={styles.bell} aria-label="الإشعارات">
          <NotificationBing variant="Linear" color="currentColor" size={20} />
          <span className={styles.dot} />
        </button>
        <button type="button" className={styles.user}>
          <span className={styles.avatar} aria-hidden>
            س
          </span>
          <span className={styles.name}>Sarah Ahmed</span>
          <ArrowDown2 variant="Linear" color="currentColor" size={20} />
        </button>
      </div>
    </header>
  );
}
