import { isEn, t } from "@/lib/i18n";
import type {
  ApplicationSource,
  ApplicationStatus,
  RejectionReason,
  AttendanceStatus,
  RequestStatus,
  RequestType,
} from "./types";
import type { StatusTone } from "@/components/ds/Status";

const arNum = new Intl.NumberFormat("ar-EG", { useGrouping: false });

/** Arabic-Indic digits, as used everywhere in the Figma screens. Western digits in English. */
export function ar(value: number | string): string {
  if (isEn()) return String(value);
  return String(value).replace(/\d/g, (d) => arNum.format(Number(d)));
}

/** 2026-12-20 -> ٢٠/١٢/٢٠٢٦ */
export function fmtDate(iso: string | undefined): string {
  if (!iso) return "—";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return ar(`${d}/${m}/${y}`);
}

const dayKeys = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

/** Weekday and date, e.g. "الجمعة ٢٥/١٢/٢٠٢٦" or "Fri 25/12/2026". */
export function fmtDayDate(iso: string | undefined): string {
  if (!iso) return "—";
  const day = new Date(`${iso.slice(0, 10)}T12:00:00`).getDay();
  const name = t(dayKeys[day]);
  return `${isEn() ? name.slice(0, 3) : name} ${fmtDate(iso)}`;
}

/** 07:45 -> ٧:٤٥ ص */
export function fmtTime(hhmm: string | undefined): string {
  if (!hhmm) return "—";
  const [h, m] = hhmm.split(":").map(Number);
  const suffix = h < 12 ? t("ص") : t("م");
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
  if (years <= 0) return t("أقل من سنة");
  if (years === 1) return t("سنة");
  if (years === 2) return t("سنتان");
  if (years <= 10) return t("{0} سنوات", ar(years));
  return t("{0} سنة", ar(years));
}

export const applicationStatus: Record<ApplicationStatus, { label: string; tone: StatusTone }> = {
  review: {
    get label() {
      return t("قيد المراجعة");
    },
    tone: "pending",
  },
  accepted: {
    get label() {
      return t("مقبول");
    },
    tone: "success",
  },
  waitlist: {
    get label() {
      return t("قائمة الانتظار");
    },
    tone: "warning",
  },
  missing_docs: {
    get label() {
      return t("مستندات ناقصة");
    },
    tone: "info",
  },
  rejected: {
    get label() {
      return t("مرفوض");
    },
    tone: "danger",
  },
  cancelled: {
    get label() {
      return t("ملغي");
    },
    tone: "cancelled",
  },
};

export const attendanceStatus: Record<AttendanceStatus, { label: string; tone: StatusTone }> = {
  present: {
    get label() {
      return t("حاضر");
    },
    tone: "success",
  },
  late: {
    get label() {
      return t("متأخر");
    },
    tone: "warning",
  },
  excused: {
    get label() {
      return t("غائب بإذن");
    },
    tone: "info",
  },
  absent: {
    get label() {
      return t("غائب");
    },
    tone: "danger",
  },
};

export const requestStatus: Record<RequestStatus, { label: string; tone: StatusTone }> = {
  review: {
    get label() {
      return t("قيد المراجعة");
    },
    tone: "pending",
  },
  approved: {
    get label() {
      return t("مقبول");
    },
    tone: "success",
  },
  rejected: {
    get label() {
      return t("مرفوض");
    },
    tone: "danger",
  },
  cancelled: {
    get label() {
      return t("ملغي");
    },
    tone: "cancelled",
  },
};

export const requestType: Record<RequestType, string> = {
  get sick() {
    return t("إذن مرض");
  },
  get absence() {
    return t("إذن غياب");
  },
  get early_pickup() {
    return t("استلام مبكر");
  },
  get complaint() {
    return t("شكوى");
  },
};

export const genderLabel = {
  get female() {
    return t("أنثى");
  },
  get male() {
    return t("ذكر");
  },
} as const;

const monthKeys = [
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

/** Month names in the current language (read at render time). */
export const monthName = (index: number) => t(monthKeys[index]);
export const monthNames = () => monthKeys.map((m) => t(m));

export const applicationSourceLabel = (s: ApplicationSource | undefined) =>
  s === "clerk" ? t("موظف القبول") : t("موقع الحضانة");

export const rejectionReasons: Record<RejectionReason, () => string> = {
  full: () => t("الفصل مكتمل العدد"),
  age: () => t("سن الطفل غير مناسب للفصل"),
  documents: () => t("المستندات غير مكتملة"),
  no_visit: () => t("لم يحضر ولي الأمر الزيارة"),
  other: () => t("سبب آخر"),
};
