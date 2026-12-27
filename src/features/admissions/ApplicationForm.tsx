"use client";

import { t } from "@/lib/i18n";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Breadcrumb } from "@/components/ds/Breadcrumb";
import { Button } from "@/components/ds/Button";
import { DateField } from "@/components/ds/DateField";
import { PageBar } from "@/components/ds/PageBar";
import { FieldRow, Section } from "@/components/ds/Section";
import { Select } from "@/components/ds/Select";
import { TextArea, TextField } from "@/components/ds/TextField";
import { ToggleList } from "@/components/ds/Toggle";
import { nextNumber, nowIso, todayIso, useStore } from "@/lib/store";
import type { Application, Person } from "@/lib/types";
import { useAccess, useLookups } from "@/lib/access";
import { bloodOptions, genderOptions, relationOptions, visitSlotOptions } from "../common/options";
import styles from "./ApplicationForm.module.css";
import { routes } from "@/lib/routes";
import { useToast } from "@/components/ds/Toast";

type Form = Omit<Application, "id" | "number" | "status" | "submittedAt" | "documents" | "history">;

const empty = (): Form => ({
  child: { name: "", nameEn: "", birthDate: "", gender: "female", nationality: t("مصرية"), classId: "" },
  guardian: { name: "", relation: t("الأب"), phone: "", nationalId: "", email: "", address: "" },
  health: { bloodType: "", allergies: "", medications: "", notes: "" },
  pickups: [{ name: "", relation: t("الأم"), phone: "" }],
  visit: { requested: true, date: "", time: "10:00", notes: "" },
});

type Errors = Record<string, string>;

const phoneOk = (v: string) => /^01[0-25]\d{8}$/.test(v.replace(/\s/g, ""));

function validate(f: Form): Errors {
  const e: Errors = {};
  const req = t("هذا الحقل مطلوب");
  if (!f.child.name.trim()) e["child.name"] = req;
  if (!f.child.birthDate) e["child.birthDate"] = req;
  if (!f.child.classId) e["child.classId"] = req;
  if (!f.guardian.name.trim()) e["guardian.name"] = req;
  if (!f.guardian.phone.trim()) e["guardian.phone"] = req;
  else if (!phoneOk(f.guardian.phone)) e["guardian.phone"] = t("رقم هاتف غير صحيح");
  if (f.guardian.email && !/^\S+@\S+\.\S+$/.test(f.guardian.email)) e["guardian.email"] = t("بريد إلكتروني غير صحيح");
  if (f.guardian.nationalId && !/^\d{14}$/.test(f.guardian.nationalId))
    e["guardian.nationalId"] = t("الرقم القومي ١٤ رقمًا");
  f.pickups.forEach((p, i) => {
    if (!p.name.trim()) e[`pickups.${i}.name`] = req;
    if (!p.phone.trim()) e[`pickups.${i}.phone`] = req;
    else if (!phoneOk(p.phone)) e[`pickups.${i}.phone`] = t("رقم هاتف غير صحيح");
  });
  if (f.visit.requested && !f.visit.date) e["visit.date"] = req;
  return e;
}

/** Figma: Admissions – New Application (7019:99884). Also used to edit an application. */
export function ApplicationForm({ existing }: { existing?: Application }) {
  const router = useRouter();
  const { state, dispatch } = useStore();
  const toast = useToast();
  const { roomOptions: classOptions } = useLookups();
  const { displayName } = useAccess();
  const [form, setForm] = useState<Form>(() => (existing ? structuredClone(existing) : empty()));
  const [errors, setErrors] = useState<Errors>({});
  const [submitted, setSubmitted] = useState(false);

  const set = <K extends keyof Form>(key: K, patch: Partial<Form[K]>) => {
    setForm((f) => {
      const next = { ...f, [key]: { ...(f[key] as object), ...patch } } as Form;
      if (submitted) setErrors(validate(next));
      return next;
    });
  };

  const setPickup = (i: number, patch: Partial<Person>) =>
    setForm((f) => {
      const pickups = f.pickups.map((p, j) => (j === i ? { ...p, ...patch } : p));
      const next = { ...f, pickups };
      if (submitted) setErrors(validate(next));
      return next;
    });

  const save = (again: boolean) => {
    setSubmitted(true);
    const e = validate(form);
    setErrors(e);
    if (Object.keys(e).length) {
      toast.error(t("تعذّر الحفظ"), { message: t("راجع الحقول المطلوبة وحاول مرة أخرى.") });
      document
        .querySelector("[aria-invalid='true'], [data-error] button")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (existing) {
      dispatch({ type: "updateApplication", application: { ...existing, ...form }, note: t("تم تعديل بيانات الطلب") });
      toast.success(t("تم حفظ التعديلات"));
      router.push(routes.application(existing.id));
      return;
    }
    const number = nextNumber(
      "APP",
      state.applications.map((a) => a.number),
    );
    const at = nowIso();
    const application: Application = {
      ...form,
      id: `app-${number.slice(4)}`,
      number,
      status: "review",
      source: "clerk",
      createdBy: displayName,
      submittedAt: at,
      documents: [
        { key: "birth", label: t("شهادة الميلاد") },
        { key: "photo", label: t("صورة شخصية للطفل") },
        { key: "nid", label: t("بطاقة الرقم القومي لولي الأمر") },
        { key: "vaccine", label: t("شهادة التطعيمات") },
      ],
      history: [
        { at, text: t("تم إدخال الطلب بواسطة {0}", displayName) },
        ...(form.visit.requested ? [{ at, text: t("تم حجز زيارة للحضانة يوم {0}", form.visit.date) }] : []),
      ],
    };
    dispatch({ type: "addApplication", application });
    toast.success(t("تم إنشاء طلب الالتحاق {0}", number));
    if (again) {
      setForm(empty());
      setSubmitted(false);
      setErrors({});
      document.getElementById("main")?.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      router.push("/admissions/applications");
    }
  };

  const err = (k: string) => errors[k];
  const title = existing ? t("تعديل طلب الالتحاق") : t("طلب التحاق جديد");

  return (
    <form
      className={styles.form}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        save(false);
      }}
    >
      <PageBar
        backHref="/admissions/applications"
        start={
          <Breadcrumb
            items={[
              { label: t("القبول والتسجيل"), href: "/admissions/applications" },
              { label: t("طلبات الالتحاق"), href: "/admissions/applications" },
              { label: title },
            ]}
          />
        }
        actions={
          <>
            <Button variant="tertiary" onClick={() => router.back()}>
              {t("الغاء")}
            </Button>
            {!existing && <Button onClick={() => save(true)}>{t("حفظ وتكرار")}</Button>}
            <Button type="submit">{t("حفظ")}</Button>
          </>
        }
      />

      <Section title={t("بيانات الطفل")}>
        <FieldRow>
          <TextField
            label={t("اسم الطفل")}
            required
            showCounter
            value={form.child.name}
            error={err("child.name")}
            onChange={(e) => set("child", { name: e.target.value })}
          />
          <TextField
            label={t("الاسم باللاتيني")}
            showCounter
            dir="ltr"
            value={form.child.nameEn}
            onChange={(e) => set("child", { nameEn: e.target.value })}
          />
          <DateField
            label={t("تاريخ الميلاد")}
            required
            value={form.child.birthDate}
            error={err("child.birthDate")}
            onChange={(v) => set("child", { birthDate: v })}
          />
        </FieldRow>
        <FieldRow>
          <Select
            label={t("النوع")}
            required
            options={genderOptions}
            value={form.child.gender}
            onChange={(v) => set("child", { gender: v as "female" | "male" })}
          />
          <TextField
            label={t("الجنسية")}
            showCounter
            value={form.child.nationality}
            onChange={(e) => set("child", { nationality: e.target.value })}
          />
          <Select
            label={t("الفصل المطلوب")}
            required
            options={classOptions}
            value={form.child.classId}
            error={err("child.classId")}
            onChange={(v) => set("child", { classId: v })}
          />
        </FieldRow>
      </Section>

      <Section title={t("بيانات ولي الأمر")}>
        <FieldRow>
          <TextField
            label={t("اسم ولي الأمر")}
            required
            showCounter
            value={form.guardian.name}
            error={err("guardian.name")}
            onChange={(e) => set("guardian", { name: e.target.value })}
          />
          <Select
            label={t("صلة القرابة")}
            required
            options={relationOptions}
            value={form.guardian.relation}
            onChange={(v) => set("guardian", { relation: v })}
          />
          <TextField
            label={t("رقم الهاتف")}
            required
            showCounter
            maxLength={11}
            inputMode="tel"
            dir="ltr"
            value={form.guardian.phone}
            error={err("guardian.phone")}
            onChange={(e) => set("guardian", { phone: e.target.value })}
          />
        </FieldRow>
        <FieldRow>
          <TextField
            label={t("البريد الإلكتروني")}
            showCounter
            type="email"
            dir="ltr"
            value={form.guardian.email}
            error={err("guardian.email")}
            onChange={(e) => set("guardian", { email: e.target.value })}
          />
          <TextField
            label={t("الرقم القومي")}
            showCounter
            maxLength={14}
            inputMode="numeric"
            dir="ltr"
            value={form.guardian.nationalId}
            error={err("guardian.nationalId")}
            onChange={(e) => set("guardian", { nationalId: e.target.value })}
          />
          <TextField
            label={t("العنوان")}
            showCounter
            value={form.guardian.address}
            onChange={(e) => set("guardian", { address: e.target.value })}
          />
        </FieldRow>
      </Section>

      <Section title={t("الصحة والحساسية")}>
        <FieldRow>
          <Select
            label={t("فصيلة الدم")}
            options={bloodOptions}
            value={form.health.bloodType}
            onChange={(v) => set("health", { bloodType: v })}
          />
          <TextField
            label={t("الحساسية")}
            showCounter
            placeholder={t("لا يوجد")}
            value={form.health.allergies}
            onChange={(e) => set("health", { allergies: e.target.value })}
          />
          <TextField
            label={t("الأدوية المنتظمة")}
            showCounter
            placeholder={t("لا يوجد")}
            value={form.health.medications}
            onChange={(e) => set("health", { medications: e.target.value })}
          />
        </FieldRow>
        <TextArea
          label={t("ملاحظات صحية")}
          showCounter
          value={form.health.notes}
          onChange={(e) => set("health", { notes: e.target.value })}
        />
      </Section>

      <Section title={t("الأشخاص المصرح لهم بالاستلام")}>
        {form.pickups.map((p, i) => (
          <FieldRow key={i}>
            <TextField
              label={t("اسم الشخص")}
              required
              showCounter
              value={p.name}
              error={err(`pickups.${i}.name`)}
              onChange={(e) => setPickup(i, { name: e.target.value })}
            />
            <Select
              label={t("صلة القرابة")}
              required
              options={relationOptions}
              value={p.relation}
              onChange={(v) => setPickup(i, { relation: v })}
            />
            <TextField
              label={t("رقم الهاتف")}
              required
              showCounter
              maxLength={11}
              inputMode="tel"
              dir="ltr"
              value={p.phone}
              error={err(`pickups.${i}.phone`)}
              onChange={(e) => setPickup(i, { phone: e.target.value })}
            />
          </FieldRow>
        ))}
        <div className={styles.inlineActions}>
          <Button
            variant="tertiary"
            onClick={() =>
              setForm((f) => ({ ...f, pickups: [...f.pickups, { name: "", relation: t("الأم"), phone: "" }] }))
            }
          >
            {t("+ إضافة شخص آخر")}
          </Button>
          {form.pickups.length > 1 && (
            <Button variant="tertiary" onClick={() => setForm((f) => ({ ...f, pickups: f.pickups.slice(0, -1) }))}>
              {t("حذف آخر شخص")}
            </Button>
          )}
        </div>
      </Section>

      <Section title={t("زيارة الحضانة")}>
        <ToggleList
          label={t("حجز زيارة للحضانة")}
          checked={form.visit.requested}
          onChange={(v) => set("visit", { requested: v })}
        />
        {form.visit.requested && (
          <FieldRow>
            <DateField
              label={t("تاريخ الزيارة")}
              required
              min={todayIso()}
              value={form.visit.date}
              error={err("visit.date")}
              onChange={(v) => set("visit", { date: v })}
            />
            <Select
              label={t("موعد الزيارة")}
              options={visitSlotOptions}
              value={form.visit.time}
              onChange={(v) => set("visit", { time: v })}
            />
            <TextField
              label={t("ملاحظات للإدارة")}
              showCounter
              value={form.visit.notes}
              onChange={(e) => set("visit", { notes: e.target.value })}
            />
          </FieldRow>
        )}
      </Section>
    </form>
  );
}
