"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useStore } from "@/lib/store";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import styles from "./AppShell.module.css";

const KEY = "teddynest:sidebar-expanded";

/**
 * Key layout (Figma 7002:226169): Primary background, padding 12, gap 12.
 * Sidebar on the right (RTL start), the card on the left holds the Topbar and a scrolling body.
 * The page never scrolls: only the body inside the card does (fixed-height body).
 */
export function AppShell({ children }: { children: ReactNode }) {
  const [expanded, setExpanded] = useState(true);
  const { hydrated } = useStore();

  useEffect(() => {
    const saved = localStorage.getItem(KEY);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- restore the saved preference after mount
    if (saved !== null) setExpanded(saved === "1");
  }, []);

  const toggle = () =>
    setExpanded((v) => {
      localStorage.setItem(KEY, v ? "0" : "1");
      return !v;
    });

  return (
    <div className={styles.root}>
      <Sidebar expanded={expanded} />
      <div className={styles.card}>
        <Topbar expanded={expanded} onToggleMenu={toggle} />
        <main className={styles.body} id="main">
          {/* Pages read browser-saved data and today's date, so they render after mount. */}
          {hydrated ? children : null}
        </main>
      </div>
    </div>
  );
}
