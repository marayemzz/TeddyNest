"use client";

import { t } from "@/lib/i18n";

import { ArrowDown2, HambergerMenu, NotificationBing } from "iconsax-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale } from "./LocaleProvider";
import { navFor } from "./nav";
import styles from "./Topbar.module.css";
import { asset } from "@/lib/routes";
import { DropdownMenu } from "@/components/ds/DropdownMenu";
import { roleLabel, roles, useAccess } from "@/lib/access";
import { useStore } from "@/lib/store";
import type { RoleKey, Session } from "@/lib/types";

/**
 * Figma: Topbar (138:13098). RTL: menu button + TeddyNest logo at the start,
 * notifications and the user menu at the end. The menu button collapses the sidebar.
 * The bear leads the name in reading order, so English and Arabic use mirrored lockups.
 */
export function Topbar({ expanded, onToggleMenu }: { expanded: boolean; onToggleMenu: () => void }) {
  const { state, dispatch } = useStore();
  const { displayName, session } = useAccess();
  const { locale, changeLocale } = useLocale();
  const router = useRouter();

  // Demo role switch until real logins exist: picks the first person with that role.
  const switchRole = (role: RoleKey) => {
    let next: Session = { role };
    if (role === "parent") {
      // Prefer a family with an incident to sign, so the demo shows the parent's side.
      const child =
        state.children.find((c) => state.incidents.some((i) => i.childId === c.id && !i.parentAckAt)) ??
        state.children[0];
      const g = child?.guardians.find((x) => x.primary) ?? child?.guardians[0];
      next = { role, guardianPhone: g?.phone };
    } else {
      // The staff member whose rooms have the most children, so the demo shows real data.
      const kids = (ids: string[]) =>
        state.children.filter((c) => c.status === "active" && ids.includes(c.info.classId)).length;
      const pick = state.staff
        .filter((s) => s.active && s.role === role)
        .sort((a, b) => kids(b.roomIds) - kids(a.roomIds))[0];
      next = { role, staffId: pick?.id };
    }
    dispatch({ type: "setSession", session: next });
    const first = navFor((a) => state.permissions[role]?.[a]?.includes("view") ?? false)[0];
    router.push(first?.href ?? first?.children?.[0]?.href ?? "/");
  };

  return (
    <header className={styles.topbar}>
      <div className={styles.brand}>
        <button
          type="button"
          className={styles.menu}
          onClick={onToggleMenu}
          aria-label={expanded ? t("طي القائمة") : t("فتح القائمة")}
          aria-expanded={expanded}
        >
          <HambergerMenu variant="Linear" color="currentColor" size={24} />
        </button>
        <Link href="/" aria-label={t("TeddyNest – الرئيسية")}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={asset(locale === "en" ? "/brand/teddynest-logo-en.svg" : "/brand/teddynest-logo.svg")}
            alt="TeddyNest"
            width={locale === "en" ? 186 : 184}
            height={64}
            className={styles.logo}
          />
        </Link>
      </div>
      <div className={styles.end}>
        <button
          type="button"
          className={styles.lang}
          onClick={() => changeLocale(locale === "en" ? "ar" : "en")}
          aria-label={locale === "en" ? "التبديل إلى العربية" : "Switch to English"}
          lang={locale === "en" ? "ar" : "en"}
        >
          {locale === "en" ? "ع" : "EN"}
        </button>
        <button type="button" className={styles.bell} aria-label={t("الإشعارات")}>
          <NotificationBing variant="Linear" color="currentColor" size={20} />
          <span className={styles.dot} />
        </button>
        <DropdownMenu
          label={t("تبديل الدور")}
          heading={t("عرض التطبيق كـ (نسخة تجريبية بدون تسجيل دخول)")}
          items={roles.map((r) => ({
            value: r.key,
            label: r.label,
            description: r.description,
            selected: r.key === session.role,
          }))}
          onSelect={(v) => switchRole(v as RoleKey)}
          trigger={({ open, toggle }) => (
            <button type="button" className={styles.user} onClick={toggle} aria-expanded={open} aria-haspopup="menu">
              <span className={styles.avatar} aria-hidden>
                {displayName.replace(/^(أ\.|د\.)\s*/, "").charAt(0)}
              </span>
              <span className={styles.who}>
                <span className={styles.name}>{displayName}</span>
                <span className={styles.role}>{roleLabel(session.role)}</span>
              </span>
              <ArrowDown2 variant="Linear" color="currentColor" size={20} />
            </button>
          )}
        />
      </div>
    </header>
  );
}
