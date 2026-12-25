import type { Incident, IncidentSeverity, IncidentType } from "@/lib/types";
import type { StatusTone } from "@/components/ds/Status";

export const incidentTypes: { value: IncidentType; label: string }[] = [
  { value: "injury", label: "إصابة" },
  { value: "illness", label: "عرض مرضي" },
  { value: "behavior", label: "سلوك" },
  { value: "other", label: "أخرى" },
];

export const severity: Record<IncidentSeverity, { label: string; tone: StatusTone }> = {
  minor: { label: "بسيطة", tone: "info" },
  moderate: { label: "متوسطة", tone: "warning" },
  serious: { label: "خطيرة", tone: "danger" },
};

export const severityOptions = (Object.keys(severity) as IncidentSeverity[]).map((k) => ({
  value: k,
  label: severity[k].label,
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
  not_notified: { label: "لم يُبلغ بعد", tone: "danger" },
  awaiting_ack: { label: "بانتظار التوقيع", tone: "pending" },
  acknowledged: { label: "اطلع ولي الأمر", tone: "success" },
  closed: { label: "مغلقة", tone: "cancelled" },
};
