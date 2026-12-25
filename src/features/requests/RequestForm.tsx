"use client";

import { useAccess } from "@/lib/access";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Breadcrumb } from "@/components/ds/Breadcrumb";
import { Button } from "@/components/ds/Button";
import { DateField } from "@/components/ds/DateField";
import { PageBar } from "@/components/ds/PageBar";
import { FieldRow, Section } from "@/components/ds/Section";
import { Select } from "@/components/ds/Select";
import { TextArea } from "@/components/ds/TextField";
import { requestType } from "@/lib/format";
import { nextNumber, nowIso, todayIso, useStore } from "@/lib/store";
import type { RequestType } from "@/lib/types";
import { visitSlotOptions } from "../common/options";
import formStyles from "../admissions/ApplicationForm.module.css";

const typeOptions = (Object.keys(requestType) as RequestType[]).map((k) => ({ value: k, label: requestType[k] }));

const listHref: Record<RequestType, string> = {
  sick: "/requests/absence",
  absence: "/requests/absence",
  early_pickup: "/requests/early-pickup",
  complaint: "/requests/complaints",
};

const pickupTimes = [...visitSlotOptions, { value: "13:00", label: "١:٠٠ م" }, { value: "14:00", label: "٢:٠٠ م" }];

/** One requests system: absence / sick leave, early pickup, complaints. Built from the form pattern. */
export function RequestForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { state, dispatch } = useStore();
  const { visibleChildren } = useAccess();
  const [type, setType] = useState<RequestType>((params.get("type") as RequestType) || "absence");
  const [childId, setChildId] = useState(params.get("child") ?? "");
  const [from, setFrom] = useState(todayIso());
  const [to, setTo] = useState("");
  const [time, setTime] = useState("12:00");
  const [reason, setReason] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const childOptions = visibleChildren()
    .filter((c) => c.status === "active")
    .map((c) => ({ value: c.id, label: c.info.name }));

  const save = () => {
    const e: Record<string, string> = {};
    if (!childId) e.child = "هذا الحقل مطلوب";
    if (!from) e.from = "هذا الحقل مطلوب";
    if (to && to < from) e.to = "يجب أن يكون بعد تاريخ البداية";
    if (!reason.trim()) e.reason = "هذا الحقل مطلوب";
    setErrors(e);
    if (Object.keys(e).length) return;
    const number = nextNumber(
      "REQ",
      state.requests.map((r) => r.number),
    );
    dispatch({
      type: "addRequest",
      request: {
        id: `req-${number.slice(4)}`,
        number,
        type,
        childId,
        from,
        to: type === "sick" || type === "absence" ? to || undefined : undefined,
        time: type === "early_pickup" ? time : undefined,
        reason,
        status: "review",
        createdAt: nowIso(),
      },
    });
    router.push(listHref[type]);
  };

  return (
    <form
      className={formStyles.form}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <PageBar
        backHref={listHref[type]}
        start={<Breadcrumb items={[{ label: "الطلبات", href: listHref[type] }, { label: "طلب جديد" }]} />}
        actions={
          <>
            <Button variant="tertiary" onClick={() => router.back()}>
              الغاء
            </Button>
            <Button type="submit">حفظ</Button>
          </>
        }
      />
      <Section title="بيانات الطلب">
        <FieldRow>
          <Select
            label="نوع الطلب"
            required
            options={typeOptions}
            value={type}
            onChange={(v) => setType(v as RequestType)}
          />
          <Select
            label="الطفل"
            required
            options={childOptions}
            value={childId}
            error={errors.child}
            onChange={setChildId}
          />
          <DateField
            label={type === "early_pickup" || type === "complaint" ? "التاريخ" : "من تاريخ"}
            required
            value={from}
            error={errors.from}
            onChange={setFrom}
          />
        </FieldRow>
        {(type === "sick" || type === "absence") && (
          <FieldRow>
            <DateField label="إلى تاريخ" value={to} min={from} error={errors.to} onChange={setTo} />
          </FieldRow>
        )}
        {type === "early_pickup" && (
          <FieldRow>
            <Select label="موعد الاستلام" required options={pickupTimes} value={time} onChange={setTime} />
          </FieldRow>
        )}
        <TextArea
          label={type === "complaint" ? "تفاصيل الشكوى" : "السبب"}
          required
          showCounter
          value={reason}
          error={errors.reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </Section>
    </form>
  );
}
