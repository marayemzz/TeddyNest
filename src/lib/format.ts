import type { ApplicationStatus, AttendanceStatus, RequestStatus, RequestType } from "./types";
import type { StatusTone } from "@/components/ds/Status";

const arNum = new Intl.NumberFormat("ar-EG", { useGrouping: false });

/** Arabic-Indic digits, as used everywhere in the Figma screens. */
export function ar(value: number | string): string {
  return String(value).replace(/\d/g, (d) => arNum.format(Number(d)));
}

/** 2026-12-20 -> ٢٠/١٢/٢٠٢٦ */
export function fmtDate(iso: string | undefined): string {
  if (!iso) return "—";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return ar(`${d}/${m}/${y}`);
}

/** 07:45 -> ٧:٤٥ ص */
export function fmtTime(hhmm: string | undefined): string {
  if (!hhmm) return "—";
  const [h, m] = hhmm.split(":").map(Number);
  const suffix = h < 12 ? "ص" : "م";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${ar(h12)}:${ar(String(m).padStart(2, "0"))} ${suffix}`;
}

export function fmtDateTime(iso: string): string {
  return `${fmtDate(iso)} – ${fmtTime(iso.slice(11, 16))}`;
}

export function ageLabel(birthIso: string, today = new Date()): string {
  const b = new Date(birthIso);
  let years = today.getFullYear() - b.getFullYear();
  const m = today.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < b.getDate())) years--;
  if (years <= 0) return "أقل من سنة";
  if (years === 1) return "سنة";
  if (years === 2) return "سنتان";
  if (years <= 10) return `${ar(years)} سنوات`;
  return `${ar(years)} سنة`;
}

export const applicationStatus: Record<ApplicationStatus, { label: string; tone: StatusTone }> = {
  review: { label: "قيد المراجعة", tone: "pending" },
  accepted: { label: "مقبول", tone: "success" },
  waitlist: { label: "قائمة الانتظار", tone: "warning" },
  missing_docs: { label: "مستندات ناقصة", tone: "info" },
  rejected: { label: "مرفوض", tone: "danger" },
  cancelled: { label: "ملغي", tone: "cancelled" },
};

export const attendanceStatus: Record<AttendanceStatus, { label: string; tone: StatusTone }> = {
  present: { label: "حاضر", tone: "success" },
  late: { label: "متأخر", tone: "warning" },
  excused: { label: "غائب بإذن", tone: "info" },
  absent: { label: "غائب", tone: "danger" },
};

export const requestStatus: Record<RequestStatus, { label: string; tone: StatusTone }> = {
  review: { label: "قيد المراجعة", tone: "pending" },
  approved: { label: "مقبول", tone: "success" },
  rejected: { label: "مرفوض", tone: "danger" },
  cancelled: { label: "ملغي", tone: "cancelled" },
};

export const requestType: Record<RequestType, string> = {
  sick: "إذن مرض",
  absence: "إذن غياب",
  early_pickup: "استلام مبكر",
  complaint: "شكوى",
};

export const genderLabel = { female: "أنثى", male: "ذكر" } as const;

export const months = [
  "يناير",
  "فبراير",
  "مارس",
  "أبريل",
  "مايو",
  "يونيو",
  "يوليو",
  "أغسطس",
  "سبتمبر",
  "أكتوبر",
  "نوفمبر",
  "ديسمبر",
];
