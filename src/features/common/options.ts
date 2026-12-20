import { branches, classes } from "@/lib/seed";
import type { SelectOption } from "@/components/ds/Select";

export const classOptions: SelectOption[] = classes.map((c) => ({
  value: c.id,
  label: `${c.name} (${c.ageRange})`,
}));

export const classFilterOptions: SelectOption[] = [
  { value: "all", label: "الكل" },
  ...classes.map((c) => ({ value: c.id, label: c.name })),
];

export const branchFilterOptions: SelectOption[] = [
  { value: "all", label: "الكل" },
  ...branches.map((b) => ({ value: b.id, label: b.name })),
];

export const yearOptions: SelectOption[] = [
  { value: "2026", label: "٢٠٢٦/٢٠٢٧" },
  { value: "2025", label: "٢٠٢٥/٢٠٢٦" },
];

export const genderOptions: SelectOption[] = [
  { value: "female", label: "أنثى" },
  { value: "male", label: "ذكر" },
];

export const relationOptions: SelectOption[] = [
  "الأب",
  "الأم",
  "الجد",
  "الجدة",
  "العم",
  "العمة",
  "الخال",
  "الخالة",
  "السائق",
].map((r) => ({ value: r, label: r }));

export const bloodOptions: SelectOption[] = ["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-", "غير معروف"].map(
  (b) => ({
    value: b,
    label: b,
  }),
);

export const visitSlotOptions: SelectOption[] = ["09:00", "10:00", "11:00", "12:00"].map((t) => {
  const h = Number(t.slice(0, 2));
  return { value: t, label: `${h.toLocaleString("ar-EG")}:٠٠ ${h < 12 ? "ص" : "م"}` };
});

export function className(id: string) {
  const c = classes.find((x) => x.id === id);
  return c ? c.name : "—";
}

export function classLabel(id: string) {
  const c = classes.find((x) => x.id === id);
  return c ? `${c.name} (${c.ageRange})` : "—";
}

export function branchName(id: string) {
  return branches.find((b) => b.id === id)?.name ?? "—";
}
