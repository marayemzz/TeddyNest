import { t } from "@/lib/i18n";
import { fmtTime } from "@/lib/format";
import type { DailyLog, LogKind } from "@/lib/types";
import type { SelectOption } from "@/components/ds/Select";

export const logKinds: { value: LogKind; label: string }[] = [
  {
    value: "meal",
    get label() {
      return t("الوجبات");
    },
  },
  {
    value: "nap",
    get label() {
      return t("النوم");
    },
  },
  {
    value: "diaper",
    get label() {
      return t("الحمام / الحفاض");
    },
  },
  {
    value: "mood",
    get label() {
      return t("المزاج");
    },
  },
  {
    value: "note",
    get label() {
      return t("ملاحظة للأهل");
    },
  },
];

export const mealOptions: SelectOption[] = [
  {
    value: "breakfast",
    get label() {
      return t("الفطار");
    },
  },
  {
    value: "snack",
    get label() {
      return t("السناك");
    },
  },
  {
    value: "lunch",
    get label() {
      return t("الغداء");
    },
  },
];

export const amountOptions: SelectOption[] = [
  {
    value: "all",
    get label() {
      return t("أكل كل الوجبة");
    },
  },
  {
    value: "most",
    get label() {
      return t("أكل معظمها");
    },
  },
  {
    value: "some",
    get label() {
      return t("أكل قليلًا");
    },
  },
  {
    value: "none",
    get label() {
      return t("لم يأكل");
    },
  },
];

export const diaperOptions: SelectOption[] = [
  {
    value: "potty",
    get label() {
      return t("استخدم الحمام");
    },
  },
  {
    value: "wet",
    get label() {
      return t("حفاض مبلل");
    },
  },
  {
    value: "dirty",
    get label() {
      return t("حفاض متسخ");
    },
  },
  {
    value: "dry",
    get label() {
      return t("جاف");
    },
  },
];

export const moodOptions: SelectOption[] = [
  {
    value: "happy",
    get label() {
      return t("سعيد ونشيط");
    },
  },
  {
    value: "calm",
    get label() {
      return t("هادئ");
    },
  },
  {
    value: "tired",
    get label() {
      return t("متعب");
    },
  },
  {
    value: "upset",
    get label() {
      return t("منزعج");
    },
  },
];

const find = (opts: SelectOption[], v: string) => opts.find((o) => o.value === v)?.label ?? v;

/** One line describing a log entry, e.g. "الفطار: أكل معظمها". */
export function logText(l: DailyLog): string {
  switch (l.kind) {
    case "meal":
      return `${find(mealOptions, l.value)}: ${find(amountOptions, l.extra)}`;
    case "nap":
      return t("نوم من {0} إلى {1}", fmtTime(l.time), fmtTime(l.extra));
    case "diaper":
      return find(diaperOptions, l.value);
    case "mood":
      return t("المزاج: {0}", find(moodOptions, l.value));
    case "note":
      return l.note;
  }
}

export const kindLabel = (k: LogKind) => logKinds.find((x) => x.value === k)?.label ?? k;
