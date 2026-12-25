import {
  Calendar,
  CalendarTick,
  Element3,
  MessageText,
  People,
  Profile2User,
  Setting2,
  UserAdd,
  type Icon,
} from "iconsax-react";

/** Sidebar items, in the order of "TN Sidebar Navigation" (7028:100031). */
import type { Area } from "@/lib/types";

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
  { key: "staff", label: "الموظفين والصلاحيات", icon: People, href: "/staff", area: "staff" },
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
const exact = new Set(["/", "/settings"]);

export function isActive(pathname: string, href: string) {
  const p = pathname.replace(/\/$/, "") || "/";
  return exact.has(href) ? p === href : p === href || p.startsWith(`${href}/`);
}

/** Nav items the current role may open. */
export function navFor(can: (a: Area) => boolean): NavItem[] {
  return nav
    .map((item) => (item.children ? { ...item, children: item.children.filter((c) => can(c.area)) } : item))
    .filter((item) => (item.children ? item.children.length > 0 : !item.area || can(item.area)));
}
