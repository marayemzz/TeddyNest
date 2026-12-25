import { t } from "@/lib/i18n";
import type { Incident, IncidentSeverity, IncidentType } from "@/lib/types";
import type { StatusTone } from "@/components/ds/Status";

export const incidentTypes: { value: IncidentType; label: string }[] = [
  {
    value: "injury",
    get label() {
      return t("إصابة");
    },
  },
  {
    value: "illness",
    get label() {
      return t("عرض مرضي");
    },
  },
  {
    value: "behavior",
    get label() {
      return t("سلوك");
    },
  },
  {
    value: "other",
    get label() {
      return t("أخرى");
    },
  },
];

export const severity: Record<IncidentSeverity, { label: string; tone: StatusTone }> = {
  minor: {
    get label() {
      return t("بسيطة");
    },
    tone: "info",
  },
  moderate: {
    get label() {
      return t("متوسطة");
    },
    tone: "warning",
  },
  serious: {
    get label() {
      return t("خطيرة");
    },
    tone: "danger",
  },
};

export const severityOptions = (Object.keys(severity) as IncidentSeverity[]).map((k) => ({
  value: k,
  get label() {
    return severity[k].label;
  },
}));

export const typeLabel = (t: IncidentType) => incidentTypes.find((x) => x.value === t)?.label ?? t;

export type IncidentState = "closed" | "awaiting_ack" | "not_notified" | "acknowledged";

export function incidentState(i: Incident): IncidentState {
  if (i.closed) return "closed";
  if (!i.parentNotifiedAt) return "not_notified";
  if (!i.parentAckAt) return "awaiting_ack";
  return "acknowledged";
}

export const incidentStateChip: Record<IncidentState, { label: string; tone: StatusTone }> = {
  not_notified: {
    get label() {
      return t("لم يُبلغ بعد");
    },
    tone: "danger",
  },
  awaiting_ack: {
    get label() {
      return t("بانتظار التوقيع");
    },
    tone: "pending",
  },
  acknowledged: {
    get label() {
      return t("اطلع ولي الأمر");
    },
    tone: "success",
  },
  closed: {
    get label() {
      return t("مغلقة");
    },
    tone: "cancelled",
  },
};
