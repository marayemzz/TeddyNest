"use client";

import { t } from "@/lib/i18n";

import { TickCircle } from "iconsax-react";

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
import { useToast } from "@/components/ds/Toast";

const typeOptions = (Object.keys(requestType) as RequestType[]).map((k) => ({
  value: k,
  get label() {
    return requestType[k];
  },
}));

const listHref: Record<RequestType, string> = {
  sick: "/requests/absence",
  absence: "/requests/absence",
  early_pickup: "/requests/early-pickup",
  complaint: "/requests/complaints",
};

const pickupTimes = [
  ...visitSlotOptions,
  {
    value: "13:00",
    get label() {
      return t("١:٠٠ م");
    },
  },
  {
    value: "14:00",
    get label() {
      return t("٢:٠٠ م");
    },
  },
];

/** One requests system: absence / sick leave, early pickup, complaints. Built from the form pattern. */
export function RequestForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { state, dispatch } = useStore();
  const toast = useToast();
  const { visibleChildren, visibleRooms } = useAccess();
  const [type, setType] = useState<RequestType>((params.get("type") as RequestType) || "absence");
  const [childId, setChildId] = useState(params.get("child") ?? "");
  // Grade (program) first, then the class, then the child.
  const preset = state.children.find((c) => c.id === childId);
  const presetRoom = visibleRooms.find((r) => r.id === preset?.info.classId);
  const [programId, setProgramId] = useState(presetRoom?.programId ?? "");
  const [roomId, setRoomId] = useState(presetRoom?.id ?? "");
  const [from, setFrom] = useState(todayIso());
  const [to, setTo] = useState("");
  const [time, setTime] = useState("12:00");
  const [reason, setReason] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const programOptions = state.programs
    .filter((p) => visibleRooms.some((r) => r.programId === p.id))
    .map((p) => ({ value: p.id, label: p.name }));
  const roomOptions = visibleRooms
    .filter((r) => r.programId === programId)
    .map((r) => ({ value: r.id, label: t("فصل {0}", r.name) }));
  const childOptions = visibleChildren()
    .filter((c) => c.status === "active" && c.info.classId === roomId)
    .map((c) => ({ value: c.id, label: c.info.name }));

  const save = () => {
    const e: Record<string, string> = {};
    if (!programId) e.program = t("هذا الحقل مطلوب");
    if (!roomId) e.room = t("هذا الحقل مطلوب");
    if (!childId) e.child = t("هذا الحقل مطلوب");
    if (!from) e.from = t("هذا الحقل مطلوب");
    if (to && to < from) e.to = t("يجب أن يكون بعد تاريخ البداية");
    if (!reason.trim()) e.reason = t("هذا الحقل مطلوب");
    setErrors(e);
    if (Object.keys(e).length) {
      toast.error(t("تعذّر الحفظ"), { message: t("راجع الحقول المطلوبة وحاول مرة أخرى.") });
      return;
    }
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
    toast.success(t("تم إرسال الطلب"));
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
        start={<Breadcrumb items={[{ label: t("الطلبات"), href: listHref[type] }, { label: t("طلب جديد") }]} />}
        actions={
          <>
            <Button variant="tertiary" onClick={() => router.back()}>
              {t("الغاء")}
            </Button>
            <Button type="submit" icon={<TickCircle variant="Linear" color="currentColor" />}>
              {t("حفظ")}
            </Button>
          </>
        }
      />
      <Section title={t("بيانات الطلب")}>
        <FieldRow>
          <Select
            label={t("الصف")}
            required
            options={programOptions}
            value={programId}
            error={errors.program}
            onChange={(v) => {
              setProgramId(v);
              setRoomId("");
              setChildId("");
            }}
          />
          <Select
            label={t("الفصل")}
            required
            disabled={!programId}
            placeholder={programId ? t("اختر") : t("اختر الصف أولًا")}
            options={roomOptions}
            value={roomId}
            error={errors.room}
            onChange={(v) => {
              setRoomId(v);
              setChildId("");
            }}
          />
          <Select
            label={t("الطفل")}
            required
            disabled={!roomId}
            placeholder={roomId ? t("اختر") : t("اختر الفصل أولًا")}
            options={childOptions}
            value={childId}
            error={errors.child}
            onChange={setChildId}
          />
        </FieldRow>
        <FieldRow>
          <Select
            label={t("نوع الطلب")}
            required
            options={typeOptions}
            value={type}
            onChange={(v) => setType(v as RequestType)}
          />
          <DateField
            label={type === "early_pickup" || type === "complaint" ? t("التاريخ") : t("من تاريخ")}
            required
            value={from}
            error={errors.from}
            onChange={setFrom}
          />
          {(type === "sick" || type === "absence") && (
            <DateField label={t("إلى تاريخ")} value={to} min={from} error={errors.to} onChange={setTo} />
          )}
          {type === "early_pickup" && (
            <Select label={t("موعد الاستلام")} required options={pickupTimes} value={time} onChange={setTime} />
          )}
        </FieldRow>
        <TextArea
          label={type === "complaint" ? t("تفاصيل الشكوى") : t("السبب")}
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
