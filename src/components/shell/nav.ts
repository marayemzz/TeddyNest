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
  { key: "dashboard", label: "لوحة التحكم", icon: Element3, href: "/", area: "dashboard" },
  {
    key: "admissions",
    label: "القبول والتسجيل",
    icon: UserAdd,
    children: [
      { label: "طلبات الالتحاق", href: "/admissions/applications", area: "admissions" },
      { label: "زيارات الحضانة", href: "/admissions/visits", area: "admissions" },
      { label: "المقابلات", href: "/admissions/interviews", area: "admissions" },
      { label: "قائمة الانتظار", href: "/admissions/waitlist", area: "admissions" },
    ],
  },
  { key: "children", label: "الأطفال", icon: Profile2User, href: "/children", area: "children" },
  {
    key: "attendance",
    label: "الحضور",
    icon: CalendarTick,
    children: [
      { label: "الوصول والانصراف", href: "/checkin", area: "checkin" },
      { label: "كشف الحضور اليومي", href: "/attendance", area: "attendance" },
    ],
  },
  {
    key: "requests",
    label: "الطلبات",
    icon: MessageText,
    children: [
      { label: "أذونات الغياب والمرض", href: "/requests/absence", area: "requests" },
      { label: "الاستلام المبكر", href: "/requests/early-pickup", area: "requests" },
      { label: "الشكاوى", href: "/requests/complaints", area: "requests" },
    ],
  },
  {
    key: "care",
    label: "الرعاية اليومية",
    icon: Heart,
    children: [
      { label: "اليوميات", href: "/daily", area: "daily" },
      { label: "الحوادث والإصابات", href: "/incidents", area: "incidents" },
      { label: "الأدوية", href: "/medication", area: "medication" },
    ],
  },
  {
    key: "billing",
    label: "الرسوم والفواتير",
    icon: Wallet2,
    children: [
      { label: "الفواتير", href: "/billing", area: "billing" },
      { label: "المتأخرات", href: "/billing/overdue", area: "billing" },
      { label: "بنود الرسوم", href: "/billing/fees", area: "billing" },
    ],
  },
  {
    key: "messages",
    label: "التواصل مع الأهل",
    icon: Messages2,
    children: [
      { label: "المحادثات", href: "/messages", area: "messages" },
      { label: "الإعلانات", href: "/messages/announcements", area: "messages" },
    ],
  },
  {
    key: "staff",
    label: "الموظفين",
    icon: People,
    children: [
      { label: "الموظفين والصلاحيات", href: "/staff", area: "staff" },
      { label: "جدول الورديات", href: "/staff/schedule", area: "staff" },
    ],
  },
  { key: "reports", label: "التقارير", icon: ChartSquare, href: "/reports", area: "reports" },
  { key: "activities", label: "الأنشطة والجداول", icon: Calendar, href: "/activities", area: "dashboard" },
  {
    key: "settings",
    label: "الإعدادات",
    icon: Setting2,
    children: [
      { label: "بيانات الحضانة", href: "/settings", area: "settings" },
      { label: "الفروع", href: "/settings/branches", area: "settings" },
      { label: "البرامج والفصول", href: "/settings/rooms", area: "settings" },
      { label: "التقويم الدراسي", href: "/settings/calendar", area: "settings" },
      { label: "الأدوار والصلاحيات", href: "/settings/roles", area: "settings" },
    ],
  },
];

/** Exact match for pages that have sibling pages under them (e.g. /settings and /settings/rooms). */
const exact = new Set(["/", "/settings", "/billing", "/messages", "/staff"]);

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
  const items =
    role === "parent"
      ? nav.filter((i) => i.key !== "activities").map((i) => (i.key === "dashboard" ? { ...i, label: "الرئيسية" } : i))
      : nav;
  return items
    .map((item) => (item.children ? { ...item, children: item.children.filter((c) => can(c.area)) } : item))
    .filter((item) => (item.children ? item.children.length > 0 : !item.area || can(item.area)));
}
