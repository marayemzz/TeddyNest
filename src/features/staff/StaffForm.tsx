"use client";

import { t } from "@/lib/i18n";

import { TickCircle } from "iconsax-react";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Breadcrumb } from "@/components/ds/Breadcrumb";
import { Button, ButtonLink } from "@/components/ds/Button";
import { DateField } from "@/components/ds/DateField";
import { EmptyState } from "@/components/ds/EmptyState";
import { PageBar } from "@/components/ds/PageBar";
import { FieldRow, Section } from "@/components/ds/Section";
import { Select } from "@/components/ds/Select";
import { TextField } from "@/components/ds/TextField";
import { ToggleList } from "@/components/ds/Toggle";
import { staffRoleOptions, useLookups } from "@/lib/access";
import { newId, todayIso, useStore } from "@/lib/store";
import type { Staff } from "@/lib/types";
import l from "@/components/ds/layout.module.css";
import { ar } from "@/lib/format";
import formStyles from "../admissions/ApplicationForm.module.css";
import { useToast } from "@/components/ds/Toast";

export function StaffFormPage({ mode }: { mode: "new" | "edit" }) {
  const id = useSearchParams().get("id") ?? "";
  const { state } = useStore();
  if (mode === "new") {
    const blank: Staff = {
      id: newId("st"),
      name: "",
      role: "teacher",
      branchId: state.branches[0]?.id ?? "",
      roomIds: [],
      phone: "",
      email: "",
      nationalId: "",
      startDate: todayIso(),
      active: true,
    };
    return <StaffForm initial={blank} isNew />;
  }
  const s = state.staff.find((x) => x.id === id);
  if (!s) {
    return (
      <EmptyState
        title={t("الموظف غير موجود")}
        actions={<ButtonLink href="/staff">{t("العودة للموظفين")}</ButtonLink>}
      />
    );
  }
  return <StaffForm key={s.id} initial={s} />;
}

function StaffForm({ initial, isNew }: { initial: Staff; isNew?: boolean }) {
  const router = useRouter();
  const { state, dispatch } = useStore();
  const toast = useToast();
  const { branchOptions, roomLabel } = useLookups();
  const [s, setS] = useState<Staff>(initial);
  const [tried, setTried] = useState(false);
  const set = (patch: Partial<Staff>) => setS((x) => ({ ...x, ...patch }));

  const errors = {
    name: !s.name.trim() ? t("هذا الحقل مطلوب") : undefined,
    phone: !/^01\d{9}$/.test(s.phone) ? t("رقم موبايل من ١١ رقمًا يبدأ بـ ٠١") : undefined,
    branch: !s.branchId ? t("اختر الفرع") : undefined,
  };
  const err = (k: keyof typeof errors) => (tried ? errors[k] : undefined);
  const inClass = s.role === "teacher" || s.role === "assistant";
  const branchRooms = state.rooms.filter((r) => r.branchId === s.branchId);

  const save = () => {
    setTried(true);
    if (Object.values(errors).some(Boolean)) {
      toast.error(t("تعذّر الحفظ"), { message: t("راجع الحقول المطلوبة وحاول مرة أخرى.") });
      return;
    }
    dispatch({ type: "upsert", collection: "staff", item: { ...s, roomIds: inClass ? s.roomIds : [] } });
    toast.success(t("تم حفظ بيانات الموظف"));
    router.push("/staff");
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
        backHref="/staff"
        start={
          <Breadcrumb
            items={[{ label: t("الموظفين"), href: "/staff" }, { label: isNew ? t("إضافة موظف") : initial.name }]}
          />
        }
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

      <Section title={t("البيانات الأساسية")}>
        <FieldRow>
          <TextField
            label={t("الاسم بالكامل")}
            required
            showCounter
            value={s.name}
            error={err("name")}
            onChange={(e) => set({ name: e.target.value })}
          />
          <TextField
            label={t("رقم الهاتف")}
            required
            dir="ltr"
            maxLength={11}
            showCounter
            value={s.phone}
            error={err("phone")}
            onChange={(e) => set({ phone: e.target.value.replace(/\D/g, "") })}
          />
          <TextField
            label={t("البريد الإلكتروني")}
            dir="ltr"
            value={s.email}
            onChange={(e) => set({ email: e.target.value })}
          />
        </FieldRow>
        <FieldRow>
          <TextField
            label={t("الرقم القومي")}
            dir="ltr"
            maxLength={14}
            showCounter
            value={s.nationalId}
            onChange={(e) => set({ nationalId: e.target.value.replace(/\D/g, "") })}
          />
          <DateField label={t("تاريخ التعيين")} value={s.startDate} onChange={(v) => set({ startDate: v })} />
        </FieldRow>
      </Section>

      <Section title={t("الدور ومكان العمل")} subheading={t("الدور يحدد الصفحات والإجراءات المتاحة للموظف")}>
        <FieldRow>
          <Select
            label={t("الدور")}
            required
            options={staffRoleOptions}
            value={s.role}
            onChange={(v) => set({ role: v as Staff["role"] })}
          />
          <Select
            label={t("الفرع")}
            required
            options={branchOptions}
            value={s.branchId}
            error={err("branch")}
            onChange={(v) => set({ branchId: v, roomIds: [] })}
          />
        </FieldRow>
        {inClass && (
          <>
            {branchRooms.length === 0 && <p className={l.metaText}>{t("لا توجد فصول في هذا الفرع بعد.")}</p>}
            {branchRooms.map((r) => (
              <ToggleList
                key={r.id}
                label={roomLabel(r.id)}
                description={t("السعة {0} طفل", ar(r.capacity))}
                checked={s.roomIds.includes(r.id)}
                onChange={(on) => set({ roomIds: on ? [...s.roomIds, r.id] : s.roomIds.filter((x) => x !== r.id) })}
              />
            ))}
          </>
        )}
        <ToggleList
          label={t("حساب نشط")}
          description={t("الموظف غير النشط لا يظهر في الفصول ولا في حساب النسبة")}
          checked={s.active}
          onChange={(v) => set({ active: v })}
        />
      </Section>
    </form>
  );
}
