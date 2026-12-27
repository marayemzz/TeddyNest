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
import { TextArea, TextField } from "@/components/ds/TextField";
import { ToggleList } from "@/components/ds/Toggle";
import { useStore } from "@/lib/store";
import type { Child, Guardian, Person } from "@/lib/types";
import { useLookups } from "@/lib/access";
import { egp } from "@/lib/billing";
import { bloodOptions, genderOptions, relationOptions } from "../common/options";
import formStyles from "../admissions/ApplicationForm.module.css";
import { routes } from "@/lib/routes";
import { useToast } from "@/components/ds/Toast";

/** Edit a child file. Same sections and fields as the New Application form. */
export function ChildForm() {
  const id = useSearchParams().get("id") ?? "";
  const { state, hydrated } = useStore();
  const child = state.children.find((c) => c.id === id);
  if (!hydrated) return null;
  if (!child) {
    return (
      <EmptyState
        title={t("الطفل غير موجود")}
        actions={<ButtonLink href="/children">{t("العودة لقائمة الأطفال")}</ButtonLink>}
      />
    );
  }
  return <ChildFormInner key={child.id} child={child} />;
}

function ChildFormInner({ child }: { child: Child }) {
  const router = useRouter();
  const { dispatch, state } = useStore();
  const toast = useToast();
  const optionalFees = state.feeItems.filter((f) => f.optional);
  const { roomOptions: classOptions, branchOptions } = useLookups();
  const [c, setC] = useState<Child>(() => structuredClone(child));
  const [error, setError] = useState<string>();

  const info = (patch: Partial<Child["info"]>) => setC((x) => ({ ...x, info: { ...x.info, ...patch } }));
  const health = (patch: Partial<Child["health"]>) => setC((x) => ({ ...x, health: { ...x.health, ...patch } }));
  const guardian = (i: number, patch: Partial<Guardian>) =>
    setC((x) => ({ ...x, guardians: x.guardians.map((g, j) => (j === i ? { ...g, ...patch } : g)) }));
  const pickup = (i: number, patch: Partial<Person>) =>
    setC((x) => ({ ...x, pickups: x.pickups.map((p, j) => (j === i ? { ...p, ...patch } : p)) }));

  const save = () => {
    if (!c.info.name.trim()) {
      setError(t("هذا الحقل مطلوب"));
      toast.error(t("تعذّر الحفظ"), { message: t("راجع الحقول المطلوبة وحاول مرة أخرى.") });
      return;
    }
    dispatch({ type: "updateChild", child: c });
    toast.success(t("تم حفظ ملف الطفل"));
    router.push(routes.child(c.id));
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
        backHref={routes.child(c.id)}
        start={
          <Breadcrumb
            items={[
              { label: t("الأطفال"), href: "/children" },
              { label: child.info.name, href: routes.child(c.id) },
              { label: t("تعديل الملف") },
            ]}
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

      <Section title={t("بيانات الطفل")}>
        <FieldRow>
          <TextField
            label={t("اسم الطفل")}
            required
            showCounter
            value={c.info.name}
            error={error}
            onChange={(e) => info({ name: e.target.value })}
          />
          <TextField
            label={t("الاسم باللاتيني")}
            showCounter
            dir="ltr"
            value={c.info.nameEn}
            onChange={(e) => info({ nameEn: e.target.value })}
          />
          <DateField
            label={t("تاريخ الميلاد")}
            required
            value={c.info.birthDate}
            onChange={(v) => info({ birthDate: v })}
          />
        </FieldRow>
        <FieldRow>
          <Select
            label={t("النوع")}
            required
            options={genderOptions}
            value={c.info.gender}
            onChange={(v) => info({ gender: v as "female" | "male" })}
          />
          <Select
            label={t("الفصل")}
            required
            options={classOptions}
            value={c.info.classId}
            onChange={(v) => info({ classId: v })}
          />
          <Select
            label={t("الفرع")}
            required
            options={branchOptions}
            value={c.branch}
            onChange={(v) => setC((x) => ({ ...x, branch: v }))}
          />
        </FieldRow>
      </Section>

      <Section title={t("أولياء الأمور وأرقام الطوارئ")} subheading={t("ولي الأمر الأساسي يستقبل الإشعارات والفواتير")}>
        {c.guardians.map((g, i) => (
          <div key={i} className={formStyles.group}>
            <FieldRow>
              <TextField
                label={t("الاسم")}
                required
                showCounter
                value={g.name}
                onChange={(e) => guardian(i, { name: e.target.value })}
              />
              <Select
                label={t("صلة القرابة")}
                options={relationOptions}
                value={g.relation}
                onChange={(v) => guardian(i, { relation: v })}
              />
              <TextField
                label={t("رقم الهاتف")}
                required
                showCounter
                maxLength={11}
                dir="ltr"
                value={g.phone}
                onChange={(e) => guardian(i, { phone: e.target.value })}
              />
            </FieldRow>
            <FieldRow>
              <TextField
                label={t("الرقم القومي")}
                dir="ltr"
                maxLength={14}
                showCounter
                value={g.nationalId}
                onChange={(e) => guardian(i, { nationalId: e.target.value.replace(/\D/g, "") })}
              />
              <TextField
                label={t("البريد الإلكتروني")}
                dir="ltr"
                value={g.email}
                onChange={(e) => guardian(i, { email: e.target.value })}
              />
            </FieldRow>
            <div className={formStyles.inlineActions}>
              <ToggleList
                label={t("ولي الأمر الأساسي")}
                checked={!!g.primary}
                onChange={(on) =>
                  on && setC((x) => ({ ...x, guardians: x.guardians.map((y, j) => ({ ...y, primary: j === i })) }))
                }
              />
              <ToggleList
                label={t("ممنوع من الاستلام")}
                description={t("بحكم محكمة أو ترتيب حضانة")}
                checked={!!g.noPickup}
                onChange={(on) => guardian(i, { noPickup: on })}
              />
              {c.guardians.length > 1 && !g.primary && (
                <Button
                  variant="tertiary"
                  onClick={() => setC((x) => ({ ...x, guardians: x.guardians.filter((_, j) => j !== i) }))}
                >
                  {t("حذف ولي الأمر")}
                </Button>
              )}
            </div>
          </div>
        ))}
        <div className={formStyles.inlineActions}>
          <Button
            variant="tertiary"
            onClick={() =>
              setC((x) => ({
                ...x,
                guardians: [
                  ...x.guardians,
                  { name: "", relation: t("الأم"), phone: "", nationalId: "", email: "", address: "" },
                ],
              }))
            }
          >
            {t("+ إضافة ولي أمر")}
          </Button>
        </div>
        <FieldRow>
          <TextField
            label={t("رقم طوارئ إضافي")}
            showCounter
            maxLength={11}
            dir="ltr"
            value={c.emergencyPhone}
            onChange={(e) => setC((x) => ({ ...x, emergencyPhone: e.target.value }))}
          />
        </FieldRow>
        <TextArea
          label={t("ملاحظات الحضانة والولاية")}
          showCounter
          placeholder={t("مثال: الأم صاحبة الحضانة، الأب يرى الطفل يوم الخميس فقط")}
          value={c.custodyNotes}
          onChange={(e) => setC((x) => ({ ...x, custodyNotes: e.target.value }))}
        />
      </Section>

      {optionalFees.length > 0 && (
        <Section title={t("الخدمات الإضافية")} subheading={t("تُضاف للفاتورة الشهرية للطفل")}>
          {optionalFees.map((f) => (
            <ToggleList
              key={f.id}
              label={f.name}
              description={egp(f.amount)}
              checked={c.services?.includes(f.id) ?? false}
              onChange={(on) =>
                setC((x) => ({
                  ...x,
                  services: on ? [...(x.services ?? []), f.id] : (x.services ?? []).filter((id) => id !== f.id),
                }))
              }
            />
          ))}
        </Section>
      )}

      <Section title={t("الصحة والحساسية")}>
        <FieldRow>
          <Select
            label={t("فصيلة الدم")}
            options={bloodOptions}
            value={c.health.bloodType}
            onChange={(v) => health({ bloodType: v })}
          />
          <TextField
            label={t("الحساسية")}
            showCounter
            placeholder={t("لا يوجد")}
            value={c.health.allergies}
            onChange={(e) => health({ allergies: e.target.value })}
          />
          <TextField
            label={t("الأدوية المنتظمة")}
            showCounter
            placeholder={t("لا يوجد")}
            value={c.health.medications}
            onChange={(e) => health({ medications: e.target.value })}
          />
        </FieldRow>
        <TextArea
          label={t("ملاحظات صحية")}
          showCounter
          value={c.health.notes}
          onChange={(e) => health({ notes: e.target.value })}
        />
      </Section>

      <Section title={t("الأشخاص المصرح لهم بالاستلام")}>
        {c.pickups.map((p, i) => (
          <FieldRow key={i} columns={4}>
            <TextField
              label={t("اسم الشخص")}
              required
              showCounter
              value={p.name}
              onChange={(e) => pickup(i, { name: e.target.value })}
            />
            <Select
              label={t("صلة القرابة")}
              required
              options={relationOptions}
              value={p.relation}
              onChange={(v) => pickup(i, { relation: v })}
            />
            <TextField
              label={t("رقم الهاتف")}
              required
              showCounter
              maxLength={11}
              dir="ltr"
              value={p.phone}
              onChange={(e) => pickup(i, { phone: e.target.value })}
            />
            <TextField
              label={t("الرقم القومي")}
              dir="ltr"
              maxLength={14}
              helper={t("للتحقق من الهوية عند الاستلام")}
              value={p.nationalId ?? ""}
              onChange={(e) => pickup(i, { nationalId: e.target.value.replace(/\D/g, "") })}
            />
          </FieldRow>
        ))}
        <div className={formStyles.inlineActions}>
          <Button
            variant="tertiary"
            onClick={() =>
              setC((x) => ({ ...x, pickups: [...x.pickups, { name: "", relation: t("الأم"), phone: "" }] }))
            }
          >
            {t("+ إضافة شخص آخر")}
          </Button>
          {c.pickups.length > 1 && (
            <Button variant="tertiary" onClick={() => setC((x) => ({ ...x, pickups: x.pickups.slice(0, -1) }))}>
              {t("حذف آخر شخص")}
            </Button>
          )}
        </div>
      </Section>
    </form>
  );
}
