import { t } from "@/lib/i18n";
import {
  Calendar,
  CalendarTick,
  Element3,
  Heart,
  Messages2,
  ChartSquare,
  Wallet2,
  MessageText,
  People,
  Profile2User,
  Setting2,
  UserAdd,
  type Icon,
} from "iconsax-react";

/** Sidebar items, in the order of "TN Sidebar Navigation" (7028:100031). */
import type { Area, RoleKey } from "@/lib/types";

export type NavLeaf = { label: string; href: string; area: Area };
export type NavItem = { key: string; label: string; icon: Icon; href?: string; area?: Area; children?: NavLeaf[] };

export const nav: NavItem[] = [
  {
    key: "dashboard",
    get label() {
      return t("لوحة التحكم");
    },
    icon: Element3,
    href: "/",
    area: "dashboard",
  },
  {
    key: "admissions",
    get label() {
      return t("القبول والتسجيل");
    },
    icon: UserAdd,
    children: [
      {
        get label() {
          return t("طلبات الالتحاق");
        },
        href: "/admissions/applications",
        area: "admissions",
      },
      {
        get label() {
          return t("زيارات الحضانة");
        },
        href: "/admissions/visits",
        area: "admissions",
      },
      {
        get label() {
          return t("المقابلات");
        },
        href: "/admissions/interviews",
        area: "admissions",
      },
      {
        get label() {
          return t("قائمة الانتظار");
        },
        href: "/admissions/waitlist",
        area: "admissions",
      },
    ],
  },
  {
    key: "children",
    get label() {
      return t("الأطفال");
    },
    icon: Profile2User,
    href: "/children",
    area: "children",
  },
  {
    key: "attendance",
    get label() {
      return t("الحضور");
    },
    icon: CalendarTick,
    children: [
      {
        get label() {
          return t("الوصول والانصراف");
        },
        href: "/checkin",
        area: "checkin",
      },
      {
        get label() {
          return t("كشف الحضور اليومي");
        },
        href: "/attendance",
        area: "attendance",
      },
    ],
  },
  {
    key: "requests",
    get label() {
      return t("الطلبات");
    },
    icon: MessageText,
    children: [
      {
        get label() {
          return t("أذونات الغياب والمرض");
        },
        href: "/requests/absence",
        area: "requests",
      },
      {
        get label() {
          return t("الاستلام المبكر");
        },
        href: "/requests/early-pickup",
        area: "requests",
      },
      {
        get label() {
          return t("الشكاوى");
        },
        href: "/requests/complaints",
        area: "requests",
      },
    ],
  },
  {
    key: "care",
    get label() {
      return t("الرعاية اليومية");
    },
    icon: Heart,
    children: [
      {
        get label() {
          return t("اليوميات");
        },
        href: "/daily",
        area: "daily",
      },
      {
        get label() {
          return t("الحوادث والإصابات");
        },
        href: "/incidents",
        area: "incidents",
      },
      {
        get label() {
          return t("الأدوية");
        },
        href: "/medication",
        area: "medication",
      },
    ],
  },
  {
    key: "billing",
    get label() {
      return t("الرسوم والفواتير");
    },
    icon: Wallet2,
    children: [
      {
        get label() {
          return t("الفواتير");
        },
        href: "/billing",
        area: "billing",
      },
      {
        get label() {
          return t("المتأخرات");
        },
        href: "/billing/overdue",
        area: "billing",
      },
      {
        get label() {
          return t("بنود الرسوم");
        },
        href: "/billing/fees",
        area: "billing",
      },
    ],
  },
  {
    key: "messages",
    get label() {
      return t("التواصل مع الأهل");
    },
    icon: Messages2,
    children: [
      {
        get label() {
          return t("المحادثات");
        },
        href: "/messages",
        area: "messages",
      },
      {
        get label() {
          return t("الإعلانات");
        },
        href: "/messages/announcements",
        area: "messages",
      },
    ],
  },
  {
    key: "staff",
    get label() {
      return t("الموظفين");
    },
    icon: People,
    children: [
      {
        get label() {
          return t("الموظفين والصلاحيات");
        },
        href: "/staff",
        area: "staff",
      },
      {
        get label() {
          return t("جدول الورديات");
        },
        href: "/staff/schedule",
        area: "staff",
      },
    ],
  },
  {
    key: "reports",
    get label() {
      return t("التقارير");
    },
    icon: ChartSquare,
    href: "/reports",
    area: "reports",
  },
  {
    key: "activities",
    get label() {
      return t("الأنشطة والجداول");
    },
    icon: Calendar,
    children: [
      {
        get label() {
          return t("الجدول اليومي للفصل");
        },
        href: "/activities",
        area: "schedules",
      },
      {
        get label() {
          return t("الجدول الأسبوعي");
        },
        href: "/activities/weekly",
        area: "schedules",
      },
    ],
  },
  {
    key: "settings",
    get label() {
      return t("الإعدادات");
    },
    icon: Setting2,
    children: [
      {
        get label() {
          return t("بيانات الحضانة");
        },
        href: "/settings",
        area: "settings",
      },
      {
        get label() {
          return t("الفروع");
        },
        href: "/settings/branches",
        area: "settings",
      },
      {
        get label() {
          return t("البرامج والفصول");
        },
        href: "/settings/rooms",
        area: "settings",
      },
      {
        get label() {
          return t("التقويم الدراسي");
        },
        href: "/settings/calendar",
        area: "settings",
      },
      {
        get label() {
          return t("الأدوار والصلاحيات");
        },
        href: "/settings/roles",
        area: "settings",
      },
    ],
  },
];

/** Exact match for pages that have sibling pages under them (e.g. /settings and /settings/rooms). */
const exact = new Set(["/", "/settings", "/billing", "/messages", "/staff", "/activities"]);

export function isActive(pathname: string, href: string) {
  let p = pathname.replace(/\/$/, "") || "/";
  // Invoice and receipt pages belong to the invoices list.
  if (p.startsWith("/billing/invoice") || p.startsWith("/billing/receipt")) p = "/billing";
  // Staff add and edit pages belong to the staff list.
  if (p === "/staff/new" || p === "/staff/edit") p = "/staff";
  return exact.has(href) ? p === href : p === href || p.startsWith(`${href}/`);
}

/** Nav items the current role may open. Parents get the portal home and no staff-only pages. */
export function navFor(can: (a: Area) => boolean, role?: RoleKey): NavItem[] {
  const items = role === "parent" ? nav.map((i) => (i.key === "dashboard" ? { ...i, label: t("الرئيسية") } : i)) : nav;
  return items
    .map((item) => (item.children ? { ...item, children: item.children.filter((c) => can(c.area)) } : item))
    .filter((item) => (item.children ? item.children.length > 0 : !item.area || can(item.area)));
}
