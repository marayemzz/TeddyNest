import {
  Calendar,
  CalendarTick,
  Element3,
  MessageText,
  Profile2User,
  Setting2,
  UserAdd,
  type Icon,
} from "iconsax-react";

/** Sidebar items, in the order of "TN Sidebar Navigation" (7028:100031). */
export type NavLeaf = { label: string; href: string };
export type NavItem = { key: string; label: string; icon: Icon; href?: string; children?: NavLeaf[] };

export const nav: NavItem[] = [
  { key: "dashboard", label: "لوحة التحكم", icon: Element3, href: "/" },
  {
    key: "admissions",
    label: "القبول والتسجيل",
    icon: UserAdd,
    children: [
      { label: "طلبات الالتحاق", href: "/admissions/applications" },
      { label: "زيارات الحضانة", href: "/admissions/visits" },
      { label: "المقابلات", href: "/admissions/interviews" },
      { label: "قائمة الانتظار", href: "/admissions/waitlist" },
    ],
  },
  { key: "children", label: "الأطفال", icon: Profile2User, href: "/children" },
  { key: "attendance", label: "الحضور", icon: CalendarTick, href: "/attendance" },
  {
    key: "requests",
    label: "الطلبات",
    icon: MessageText,
    children: [
      { label: "أذونات الغياب والمرض", href: "/requests/absence" },
      { label: "الاستلام المبكر", href: "/requests/early-pickup" },
      { label: "الشكاوى", href: "/requests/complaints" },
    ],
  },
  { key: "activities", label: "الأنشطة والجداول", icon: Calendar, href: "/activities" },
  { key: "settings", label: "الإعدادات", icon: Setting2, href: "/settings" },
];

export function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}
