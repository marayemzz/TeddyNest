"use client";

import { t } from "@/lib/i18n";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { ButtonLink } from "@/components/ds/Button";
import { EmptyState } from "@/components/ds/EmptyState";
import { Loader } from "@/components/ds/Loader";
import { areaOf, roleLabel, useAccess } from "@/lib/access";
import { SAVE_FAILED_EVENT, useStore } from "@/lib/store";
import { useToast } from "@/components/ds/Toast";
import { navFor } from "./nav";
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
  // Phones and small tablets: the sidebar is a drawer over the page.
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { hydrated, state } = useStore();
  const toast = useToast();

  useEffect(() => {
    const onFail = () => toast.error(t("تعذّر الحفظ"), { message: t("تعذّر الحفظ. يُرجى المحاولة لاحقًا.") });
    window.addEventListener(SAVE_FAILED_EVENT, onFail);
    return () => window.removeEventListener(SAVE_FAILED_EVENT, onFail);
  }, [toast]);
  const { can, session } = useAccess();
  const pathname = usePathname();
  const router = useRouter();
  const onSetup = pathname.startsWith("/setup");
  const needsSetup = hydrated && !state.institution.setupDone && !onSetup;

  // A new nursery starts in the setup wizard.
  useEffect(() => {
    if (needsSetup) router.replace("/setup");
  }, [needsSetup, router]);

  const area = areaOf(pathname);
  const allowed = onSetup ? can("settings", "edit") : !area || can(area);
  const first = navFor((a) => can(a))[0];
  const home = first?.href ?? first?.children?.[0]?.href ?? "/";

  useEffect(() => {
    const saved = localStorage.getItem(KEY);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- restore the saved preference after mount
    if (saved !== null) setExpanded(saved === "1");
  }, []);

  // Close the drawer when the page changes.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- follow route changes
    setDrawerOpen(false);
  }, [pathname]);

  const toggle = () => {
    if (window.matchMedia("(max-width: 900px)").matches) {
      setDrawerOpen((v) => !v);
      return;
    }
    setExpanded((v) => {
      localStorage.setItem(KEY, v ? "0" : "1");
      return !v;
    });
  };

  return (
    <div className={styles.root} data-drawer={drawerOpen || undefined}>
      <Sidebar expanded={expanded} />
      <button
        type="button"
        className={styles.scrim}
        aria-label={t("إغلاق القائمة")}
        tabIndex={drawerOpen ? 0 : -1}
        onClick={() => setDrawerOpen(false)}
      />
      <div className={styles.card}>
        <Topbar expanded={expanded || drawerOpen} onToggleMenu={toggle} />
        <main className={styles.body} id="main">
          {/* Pages read browser-saved data and today's date, so they render after mount. */}
          {!hydrated ? (
            <Loader />
          ) : needsSetup ? null : allowed ? (
            children
          ) : (
            <EmptyState
              title={t("ليس لديك صلاحية لفتح هذه الصفحة")}
              description={t(
                "دورك الحالي: {0}. غيّر الدور من قائمة المستخدم أو اطلب الصلاحية من مدير الحضانة.",
                roleLabel(session.role),
              )}
              actions={<ButtonLink href={home}>{t("الذهاب لصفحتي الرئيسية")}</ButtonLink>}
            />
          )}
        </main>
      </div>
    </div>
  );
}
