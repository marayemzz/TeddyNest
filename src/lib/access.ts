"use client";

import { useMemo } from "react";
import { ar } from "./format";
import { useStore, type State } from "./store";
import type { Area, Child, ClassRoom, Permission, Program, RoleKey } from "./types";
import type { SelectOption } from "@/components/ds/Select";

/* ---------- Roles ---------- */

export const roles: { key: RoleKey; label: string; description: string }[] = [
  { key: "owner", label: "المالك / المدير العام", description: "كل الصلاحيات في كل الفروع" },
  { key: "branch_manager", label: "مدير الفرع", description: "إدارة فرع واحد واعتماد الاستثناءات" },
  { key: "admissions", label: "مسؤول القبول", description: "طلبات الالتحاق والزيارات والمقابلات" },
  { key: "teacher", label: "معلمة", description: "الحضور والانصراف لفصولها فقط" },
  { key: "assistant", label: "مساعدة معلمة", description: "تسجيل الوصول والانصراف لفصولها" },
  { key: "nurse", label: "الممرضة", description: "الملف الصحي واعتماد أذونات المرض" },
  { key: "accountant", label: "المحاسب", description: "الرسوم والفواتير والتحصيل" },
  { key: "parent", label: "ولي الأمر", description: "أطفاله فقط وطلباته" },
];

export const roleLabel = (k: RoleKey) => roles.find((r) => r.key === k)?.label ?? k;

export const staffRoleOptions: SelectOption[] = roles
  .filter((r) => r.key !== "parent")
  .map((r) => ({ value: r.key, label: r.label }));

export const areas: { key: Area; label: string }[] = [
  { key: "dashboard", label: "لوحة التحكم" },
  { key: "admissions", label: "القبول والتسجيل" },
  { key: "children", label: "الأطفال" },
  { key: "checkin", label: "الوصول والانصراف" },
  { key: "attendance", label: "كشف الحضور" },
  { key: "requests", label: "الطلبات" },
  { key: "daily", label: "اليوميات" },
  { key: "incidents", label: "الحوادث والإصابات" },
  { key: "medication", label: "الأدوية" },
  { key: "billing", label: "الرسوم والفواتير" },
  { key: "messages", label: "التواصل مع الأهل" },
  { key: "reports", label: "التقارير" },
  { key: "staff", label: "الموظفين" },
  { key: "settings", label: "الإعدادات" },
];

export const permissions: { key: Permission; label: string }[] = [
  { key: "view", label: "عرض" },
  { key: "add", label: "إضافة" },
  { key: "edit", label: "تعديل" },
  { key: "approve", label: "اعتماد" },
];

/** Which area a route belongs to, for the permission check in the shell. */
export function areaOf(pathname: string): Area | undefined {
  const p = pathname.replace(/\/$/, "") || "/";
  if (p === "/") return "dashboard";
  if (p.startsWith("/admissions")) return "admissions";
  if (p.startsWith("/children")) return "children";
  if (p.startsWith("/checkin")) return "checkin";
  if (p.startsWith("/attendance")) return "attendance";
  if (p.startsWith("/requests")) return "requests";
  if (p.startsWith("/daily")) return "daily";
  if (p.startsWith("/incidents")) return "incidents";
  if (p.startsWith("/medication")) return "medication";
  if (p.startsWith("/billing")) return "billing";
  if (p.startsWith("/messages")) return "messages";
  if (p.startsWith("/reports")) return "reports";
  if (p.startsWith("/staff")) return "staff";
  if (p.startsWith("/settings")) return "settings";
  return undefined;
}

/** The person using the app, their permissions and what they are allowed to see. */
export function useAccess() {
  const { state } = useStore();
  return useMemo(() => accessFor(state), [state]);
}

export function accessFor(state: State) {
  const { session, permissions } = state;
  const staff = session.staffId ? state.staff.find((s) => s.id === session.staffId) : undefined;
  const can = (area: Area, perm: Permission = "view") => permissions[session.role]?.[area]?.includes(perm) ?? false;

  const scopedToRooms = session.role === "teacher" || session.role === "assistant";
  const roomIds = scopedToRooms ? (staff?.roomIds ?? []) : state.rooms.map((r) => r.id);
  const guardianChildren =
    session.role === "parent"
      ? state.children.filter((c) => c.guardians.some((g) => g.phone === session.guardianPhone))
      : undefined;

  const visibleChildren = (list: Child[] = state.children) =>
    guardianChildren
      ? list.filter((c) => guardianChildren.includes(c))
      : scopedToRooms
        ? list.filter((c) => roomIds.includes(c.info.classId))
        : list;

  const visibleRooms = guardianChildren
    ? state.rooms.filter((r) => guardianChildren.some((c) => c.info.classId === r.id))
    : state.rooms.filter((r) => roomIds.includes(r.id));

  const guardian = guardianChildren?.[0]?.guardians.find((g) => g.phone === session.guardianPhone);
  const displayName = staff?.name ?? guardian?.name ?? roleLabel(session.role);

  return { session, staff, can, visibleChildren, visibleRooms, displayName };
}

/* ---------- Lookups for rooms, programs and branches ---------- */

export function ageRangeLabel(p: Pick<Program, "ageFromMonths" | "ageToMonths">): string {
  const part = (m: number) => (m % 12 === 0 ? ar(m / 12) : `${ar(m)} شهر`);
  const unit = p.ageFromMonths % 12 === 0 && p.ageToMonths % 12 === 0 ? (p.ageToMonths <= 24 ? " سنة" : " سنوات") : "";
  return `${part(p.ageFromMonths)}–${part(p.ageToMonths)}${unit}`;
}

export function useLookups() {
  const { state } = useStore();
  return useMemo(() => lookupsFor(state), [state]);
}

export function lookupsFor(state: State) {
  const { rooms, programs, branches, staff } = state;
  const room = (id: string) => rooms.find((r) => r.id === id);
  const program = (id: string) => programs.find((p) => p.id === id);
  const roomName = (id: string) => room(id)?.name ?? "—";
  const roomAge = (r: ClassRoom) => {
    const p = program(r.programId);
    return p ? ageRangeLabel(p) : "";
  };
  const roomLabel = (id: string) => {
    const r = room(id);
    if (!r) return "—";
    const age = roomAge(r);
    return age ? `${r.name} (${age})` : r.name;
  };
  const branchName = (id: string) => branches.find((b) => b.id === id)?.name ?? "—";
  const roomStaff = (id: string) => staff.filter((s) => s.active && s.roomIds.includes(id));
  const teacherOf = (id: string) =>
    roomStaff(id)
      .filter((s) => s.role === "teacher")
      .map((s) => s.name)
      .join("، ") || "—";

  const roomOptions: SelectOption[] = rooms.map((r) => ({ value: r.id, label: roomLabel(r.id) }));
  const roomFilterOptions: SelectOption[] = [
    { value: "all", label: "الكل" },
    ...rooms.map((r) => ({ value: r.id, label: r.name })),
  ];
  const branchOptions: SelectOption[] = branches.map((b) => ({ value: b.id, label: b.name }));
  const branchFilterOptions: SelectOption[] = [{ value: "all", label: "الكل" }, ...branchOptions];
  const programOptions: SelectOption[] = programs.map((p) => ({
    value: p.id,
    label: `${p.name} (${ageRangeLabel(p)})`,
  }));

  return {
    room,
    program,
    roomName,
    roomLabel,
    roomAge,
    branchName,
    roomStaff,
    teacherOf,
    roomOptions,
    roomFilterOptions,
    branchOptions,
    branchFilterOptions,
    programOptions,
  };
}
