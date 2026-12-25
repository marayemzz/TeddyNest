"use client";

import { t } from "@/lib/i18n";

import { useState } from "react";
import { FormDialog } from "@/components/ds/ConfirmDialog";
import { DateField } from "@/components/ds/DateField";
import { FieldRow } from "@/components/ds/Section";
import { Select } from "@/components/ds/Select";
import { TextArea } from "@/components/ds/TextField";
import { requestType } from "@/lib/format";
import { nextNumber, nowIso, useStore } from "@/lib/store";
import type { Child, NurseryRequest } from "@/lib/types";

/**
 * Figma: Confirmation Message (2072:10669) with the absence request fields.
 * Marking a child "absent with permission" creates the permission (approved) so the
 * day has a reason, and it shows in Requests like one sent by the parent.
 */
export function PermissionDialog({
  child,
  date,
  onSaved,
  onClose,
}: {
  child: Child | null;
  date: string;
  onSaved: (request: NurseryRequest) => void;
  onClose: () => void;
}) {
  const { state, dispatch } = useStore();
  const [type, setType] = useState<"absence" | "sick">("absence");
  const [from, setFrom] = useState(date);
  const [to, setTo] = useState(date);
  const [reason, setReason] = useState("");

  const save = () => {
    if (!child) return;
    const number = nextNumber(
      "REQ",
      state.requests.map((r) => r.number),
    );
    const request: NurseryRequest = {
      id: `req-${number.slice(4)}`,
      number,
      type,
      childId: child.id,
      from,
      to: to > from ? to : undefined,
      reason: reason.trim(),
      status: "approved",
      createdAt: nowIso(),
    };
    dispatch({ type: "addRequest", request });
    onSaved(request);
  };

  return (
    <FormDialog
      open={child !== null}
      title={t("إذن غياب – {0}", child?.info.name ?? "")}
      confirmLabel={t("حفظ الإذن")}
      tone="success"
      confirmDisabled={!reason.trim()}
      onConfirm={save}
      onClose={onClose}
    >
      <Select
        label={t("نوع الإذن")}
        required
        options={[
          { value: "absence", label: requestType.absence },
          { value: "sick", label: requestType.sick },
        ]}
        value={type}
        onChange={(v) => setType(v as "absence" | "sick")}
      />
      <FieldRow columns={2}>
        <DateField label={t("من")} required value={from} onChange={setFrom} />
        <DateField label={t("إلى")} value={to} min={from} onChange={setTo} />
      </FieldRow>
      <TextArea
        label={t("سبب الغياب")}
        required
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        maxLength={200}
        showCounter
      />
    </FormDialog>
  );
}
