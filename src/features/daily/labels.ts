import { fmtTime } from "@/lib/format";
import type { DailyLog, LogKind } from "@/lib/types";
import type { SelectOption } from "@/components/ds/Select";

export const logKinds: { value: LogKind; label: string }[] = [
  { value: "meal", label: "الوجبات" },
  { value: "nap", label: "النوم" },
  { value: "diaper", label: "الحمام / الحفاض" },
  { value: "mood", label: "المزاج" },
  { value: "note", label: "ملاحظة للأهل" },
];

export const mealOptions: SelectOption[] = [
  { value: "breakfast", label: "الفطار" },
  { value: "snack", label: "السناك" },
  { value: "lunch", label: "الغداء" },
];

export const amountOptions: SelectOption[] = [
  { value: "all", label: "أكل كل الوجبة" },
  { value: "most", label: "أكل معظمها" },
  { value: "some", label: "أكل قليلًا" },
  { value: "none", label: "لم يأكل" },
];

export const diaperOptions: SelectOption[] = [
  { value: "potty", label: "استخدم الحمام" },
  { value: "wet", label: "حفاض مبلل" },
  { value: "dirty", label: "حفاض متسخ" },
  { value: "dry", label: "جاف" },
];

export const moodOptions: SelectOption[] = [
  { value: "happy", label: "سعيد ونشيط" },
  { value: "calm", label: "هادئ" },
  { value: "tired", label: "متعب" },
  { value: "upset", label: "منزعج" },
];

const find = (opts: SelectOption[], v: string) => opts.find((o) => o.value === v)?.label ?? v;

/** One line describing a log entry, e.g. "الفطار: أكل معظمها". */
export function logText(l: DailyLog): string {
  switch (l.kind) {
    case "meal":
      return `${find(mealOptions, l.value)}: ${find(amountOptions, l.extra)}`;
    case "nap":
      return `نوم من ${fmtTime(l.time)} إلى ${fmtTime(l.extra)}`;
    case "diaper":
      return find(diaperOptions, l.value);
    case "mood":
      return `المزاج: ${find(moodOptions, l.value)}`;
    case "note":
      return l.note;
  }
}

export const kindLabel = (k: LogKind) => logKinds.find((x) => x.value === k)?.label ?? k;
