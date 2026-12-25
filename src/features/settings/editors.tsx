"use client";

import { Add, Trash } from "iconsax-react";
import { Button } from "@/components/ds/Button";
import { DateField } from "@/components/ds/DateField";
import { FieldRow, Section } from "@/components/ds/Section";
import { Select } from "@/components/ds/Select";
import { TextField } from "@/components/ds/TextField";
import { ageRangeLabel } from "@/lib/access";
import { ar } from "@/lib/format";
import { newId } from "@/lib/store";
import type { AcademicCalendar, Branch, ClassRoom, Institution, Program } from "@/lib/types";
import { timeOptions } from "../common/options";
import styles from "./Settings.module.css";

/* Shared by the setup wizard and the settings pages. Each editor is controlled: value + onChange. */

export const institutionTypeOptions = [
  { value: "moss_nursery", label: "حضانة مرخصة من وزارة التضامن الاجتماعي (من الميلاد حتى ٤ سنوات)" },
  { value: "moe_kg", label: "رياض أطفال KG1/KG2 بمدرسة تابعة لوزارة التربية والتعليم (٤–٦ سنوات)" },
];

const ageOptions = Array.from({ length: 13 }, (_, i) => i * 6).map((m) => ({
  value: String(m),
  label:
    m === 0
      ? "من الميلاد"
      : m % 12 === 0
        ? `${ar(m / 12)} ${m === 12 ? "سنة" : m === 24 ? "سنتان" : "سنوات"}`
        : `${ar(m)} شهر`,
}));

const ratioOptions = [3, 4, 5, 6, 8, 10, 12, 15, 20, 25].map((n) => ({
  value: String(n),
  label: `١:${ar(n)} (${ar(n)} ${n <= 10 ? "أطفال" : "طفلًا"} لكل معلمة)`,
}));

type Errors = Record<string, string | undefined>;

export function institutionErrors(i: Institution): Errors {
  return {
    name: !i.name.trim() ? "هذا الحقل مطلوب" : undefined,
    licenseNo: !i.licenseNo.trim() ? "رقم الترخيص مطلوب" : undefined,
    licenseExpiry: !i.licenseExpiry ? "تاريخ انتهاء الترخيص مطلوب" : undefined,
    phone: i.phone && !/^0\d{9,10}$/.test(i.phone) ? "رقم هاتف غير صحيح" : undefined,
    closeTime: i.closeTime <= i.openTime ? "موعد الانصراف بعد موعد الفتح" : undefined,
  };
}

export function InstitutionEditor({
  value: i,
  onChange,
  showErrors,
}: {
  value: Institution;
  onChange: (i: Institution) => void;
  showErrors?: boolean;
}) {
  const set = (patch: Partial<Institution>) => onChange({ ...i, ...patch });
  const e = showErrors ? institutionErrors(i) : {};
  return (
    <>
      <Section title="بيانات الحضانة والترخيص">
        <FieldRow columns={1}>
          <Select
            label="نوع المؤسسة"
            required
            options={institutionTypeOptions}
            value={i.type}
            onChange={(v) => set({ type: v as Institution["type"] })}
          />
        </FieldRow>
        <FieldRow>
          <TextField
            label="اسم الحضانة"
            required
            showCounter
            value={i.name}
            error={e.name}
            onChange={(ev) => set({ name: ev.target.value })}
          />
          <TextField
            label="الاسم باللاتيني"
            dir="ltr"
            showCounter
            value={i.nameEn}
            onChange={(ev) => set({ nameEn: ev.target.value })}
          />
          <TextField
            label={i.type === "moss_nursery" ? "رقم ترخيص التضامن" : "كود المدرسة بالإدارة التعليمية"}
            required
            dir="ltr"
            value={i.licenseNo}
            error={e.licenseNo}
            onChange={(ev) => set({ licenseNo: ev.target.value })}
          />
        </FieldRow>
        <FieldRow>
          <DateField
            label="تاريخ انتهاء الترخيص"
            required
            value={i.licenseExpiry}
            error={e.licenseExpiry}
            onChange={(v) => set({ licenseExpiry: v })}
          />
          <TextField
            label="هاتف الحضانة"
            dir="ltr"
            maxLength={11}
            value={i.phone}
            error={e.phone}
            onChange={(ev) => set({ phone: ev.target.value.replace(/\D/g, "") })}
          />
          <TextField
            label="البريد الإلكتروني"
            dir="ltr"
            value={i.email}
            onChange={(ev) => set({ email: ev.target.value })}
          />
        </FieldRow>
      </Section>
      <Section title="مواعيد اليوم" subheading="تُستخدم في تسجيل التأخير وتنبيهات الغياب والانصراف المتأخر">
        <FieldRow columns={4}>
          <Select label="موعد الفتح" options={timeOptions} value={i.openTime} onChange={(v) => set({ openTime: v })} />
          <Select
            label="يُحسب تأخير بعد"
            options={timeOptions}
            value={i.lateAfter}
            onChange={(v) => set({ lateAfter: v })}
          />
          <Select
            label="تنبيه الغياب بدون إذن بعد"
            options={timeOptions}
            value={i.absentAlertAfter}
            onChange={(v) => set({ absentAlertAfter: v })}
          />
          <Select
            label="موعد الانصراف"
            options={timeOptions}
            value={i.closeTime}
            error={e.closeTime}
            onChange={(v) => set({ closeTime: v })}
          />
        </FieldRow>
      </Section>
    </>
  );
}

export function branchErrors(list: Branch[]): string | undefined {
  if (!list.length) return "أضف فرعًا واحدًا على الأقل";
  if (list.some((b) => !b.name.trim())) return "اكتب اسم كل فرع";
}

export function BranchesEditor({
  value,
  onChange,
  locked,
  showErrors,
}: {
  value: Branch[];
  onChange: (b: Branch[]) => void;
  /** Branches that still have rooms cannot be removed. */
  locked: (id: string) => string | undefined;
  showErrors?: boolean;
}) {
  const set = (id: string, patch: Partial<Branch>) =>
    onChange(value.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  const err = showErrors ? branchErrors(value) : undefined;
  return (
    <Section
      title="الفروع"
      subheading="كل فرع له فصوله وموظفيه"
      actions={
        <Button
          variant="secondary"
          size="medium"
          icon={<Add variant="Linear" color="currentColor" />}
          onClick={() => onChange([...value, { id: newId("br"), name: "", address: "", phone: "" }])}
        >
          إضافة فرع
        </Button>
      }
    >
      {err && <p className={styles.error}>{err}</p>}
      {value.map((b) => (
        <div key={b.id} className={styles.line}>
          <FieldRow>
            <TextField
              label="اسم الفرع"
              required
              value={b.name}
              error={showErrors && !b.name.trim() ? "هذا الحقل مطلوب" : undefined}
              onChange={(e) => set(b.id, { name: e.target.value })}
            />
            <TextField label="العنوان" value={b.address} onChange={(e) => set(b.id, { address: e.target.value })} />
            <TextField
              label="هاتف الفرع"
              dir="ltr"
              maxLength={11}
              value={b.phone}
              onChange={(e) => set(b.id, { phone: e.target.value.replace(/\D/g, "") })}
            />
          </FieldRow>
          <RemoveButton reason={locked(b.id)} onClick={() => onChange(value.filter((x) => x.id !== b.id))} />
        </div>
      ))}
    </Section>
  );
}

export function programErrors(list: Program[]): string | undefined {
  if (!list.length) return "أضف برنامجًا واحدًا على الأقل";
  if (list.some((p) => !p.name.trim())) return "اكتب اسم كل برنامج";
  if (list.some((p) => p.ageToMonths <= p.ageFromMonths)) return "نهاية العمر يجب أن تكون بعد بدايته";
}

export function ProgramsEditor({
  value,
  onChange,
  locked,
  showErrors,
}: {
  value: Program[];
  onChange: (p: Program[]) => void;
  locked: (id: string) => string | undefined;
  showErrors?: boolean;
}) {
  const set = (id: string, patch: Partial<Program>) =>
    onChange(value.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  const err = showErrors ? programErrors(value) : undefined;
  return (
    <Section
      title="البرامج والفئات العمرية"
      subheading="النسبة الافتراضية قابلة للتعديل حسب ترخيصك"
      actions={
        <Button
          variant="secondary"
          size="medium"
          icon={<Add variant="Linear" color="currentColor" />}
          onClick={() =>
            onChange([...value, { id: newId("pr"), name: "", ageFromMonths: 24, ageToMonths: 36, ratio: 8 }])
          }
        >
          إضافة برنامج
        </Button>
      }
    >
      {err && <p className={styles.error}>{err}</p>}
      {value.map((p) => (
        <div key={p.id} className={styles.line}>
          <FieldRow columns={4}>
            <TextField
              label="اسم البرنامج"
              required
              value={p.name}
              onChange={(e) => set(p.id, { name: e.target.value })}
            />
            <Select
              label="من عمر"
              options={ageOptions}
              value={String(p.ageFromMonths)}
              onChange={(v) => set(p.id, { ageFromMonths: Number(v) })}
            />
            <Select
              label="حتى عمر"
              options={ageOptions.slice(1)}
              value={String(p.ageToMonths)}
              error={p.ageToMonths <= p.ageFromMonths ? "بعد عمر البداية" : undefined}
              onChange={(v) => set(p.id, { ageToMonths: Number(v) })}
            />
            <Select
              label="النسبة"
              options={ratioOptions}
              value={String(p.ratio)}
              onChange={(v) => set(p.id, { ratio: Number(v) })}
            />
          </FieldRow>
          <RemoveButton reason={locked(p.id)} onClick={() => onChange(value.filter((x) => x.id !== p.id))} />
        </div>
      ))}
    </Section>
  );
}

export function roomErrors(list: ClassRoom[]): string | undefined {
  if (!list.length) return "أضف فصلًا واحدًا على الأقل";
  if (list.some((r) => !r.name.trim() || !r.branchId || !r.programId)) return "أكمل بيانات كل فصل";
  if (list.some((r) => !(r.capacity > 0))) return "السعة يجب أن تكون أكبر من صفر";
}

export function RoomsEditor({
  value,
  onChange,
  branches,
  programs,
  locked,
  enrolled,
  showErrors,
}: {
  value: ClassRoom[];
  onChange: (r: ClassRoom[]) => void;
  branches: Branch[];
  programs: Program[];
  locked: (id: string) => string | undefined;
  enrolled?: (id: string) => number;
  showErrors?: boolean;
}) {
  const set = (id: string, patch: Partial<ClassRoom>) =>
    onChange(value.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const err = showErrors ? roomErrors(value) : undefined;
  return (
    <Section
      title="الفصول والسعة"
      subheading="كل فصل يتبع فرعًا وبرنامجًا عمريًا"
      actions={
        <Button
          variant="secondary"
          size="medium"
          icon={<Add variant="Linear" color="currentColor" />}
          onClick={() =>
            onChange([
              ...value,
              {
                id: newId("rm"),
                name: "",
                branchId: branches[0]?.id ?? "",
                programId: programs[0]?.id ?? "",
                capacity: 15,
              },
            ])
          }
        >
          إضافة فصل
        </Button>
      }
    >
      {err && <p className={styles.error}>{err}</p>}
      {value.map((r) => {
        const n = enrolled?.(r.id) ?? 0;
        return (
          <div key={r.id} className={styles.line}>
            <FieldRow columns={4}>
              <TextField
                label="اسم الفصل"
                required
                value={r.name}
                onChange={(e) => set(r.id, { name: e.target.value })}
              />
              <Select
                label="الفرع"
                required
                options={branches.map((b) => ({ value: b.id, label: b.name || "فرع بدون اسم" }))}
                value={r.branchId}
                onChange={(v) => set(r.id, { branchId: v })}
              />
              <Select
                label="البرنامج"
                required
                options={programs.map((p) => ({ value: p.id, label: `${p.name || "برنامج"} (${ageRangeLabel(p)})` }))}
                value={r.programId}
                onChange={(v) => set(r.id, { programId: v })}
              />
              <TextField
                label="السعة القصوى"
                required
                dir="ltr"
                inputMode="numeric"
                value={r.capacity ? String(r.capacity) : ""}
                helper={enrolled ? `مسجل الآن ${ar(n)}` : undefined}
                error={n > r.capacity ? `أقل من عدد المسجلين (${ar(n)})` : undefined}
                onChange={(e) => set(r.id, { capacity: Number(e.target.value.replace(/\D/g, "")) || 0 })}
              />
            </FieldRow>
            <RemoveButton reason={locked(r.id)} onClick={() => onChange(value.filter((x) => x.id !== r.id))} />
          </div>
        );
      })}
    </Section>
  );
}

export function calendarErrors(c: AcademicCalendar): string | undefined {
  if (!c.start || !c.end || c.end <= c.start) return "حدد بداية ونهاية العام الدراسي";
  if (c.terms.some((t) => !t.name.trim() || !t.start || !t.end || t.end <= t.start))
    return "أكمل بيانات الفصول الدراسية";
  if (c.holidays.some((h) => !h.name.trim() || !h.date)) return "أكمل بيانات الإجازات";
}

export function CalendarEditor({
  value: c,
  onChange,
  showErrors,
}: {
  value: AcademicCalendar;
  onChange: (c: AcademicCalendar) => void;
  showErrors?: boolean;
}) {
  const set = (patch: Partial<AcademicCalendar>) => onChange({ ...c, ...patch });
  const err = showErrors ? calendarErrors(c) : undefined;
  return (
    <>
      <Section title="العام الدراسي">
        {err && <p className={styles.error}>{err}</p>}
        <FieldRow>
          <TextField label="اسم العام" value={c.label} onChange={(e) => set({ label: e.target.value })} />
          <DateField label="بداية العام" required value={c.start} onChange={(v) => set({ start: v })} />
          <DateField label="نهاية العام" required value={c.end} onChange={(v) => set({ end: v })} />
        </FieldRow>
      </Section>
      <Section
        title="الفصول الدراسية"
        actions={
          <Button
            variant="secondary"
            size="medium"
            icon={<Add variant="Linear" color="currentColor" />}
            onClick={() => set({ terms: [...c.terms, { id: newId("t"), name: "", start: "", end: "" }] })}
          >
            إضافة فصل دراسي
          </Button>
        }
      >
        {c.terms.map((t) => (
          <div key={t.id} className={styles.line}>
            <FieldRow>
              <TextField
                label="الاسم"
                value={t.name}
                onChange={(e) =>
                  set({ terms: c.terms.map((x) => (x.id === t.id ? { ...x, name: e.target.value } : x)) })
                }
              />
              <DateField
                label="من"
                value={t.start}
                onChange={(v) => set({ terms: c.terms.map((x) => (x.id === t.id ? { ...x, start: v } : x)) })}
              />
              <DateField
                label="إلى"
                value={t.end}
                onChange={(v) => set({ terms: c.terms.map((x) => (x.id === t.id ? { ...x, end: v } : x)) })}
              />
            </FieldRow>
            <RemoveButton onClick={() => set({ terms: c.terms.filter((x) => x.id !== t.id) })} />
          </div>
        ))}
      </Section>
      <Section
        title="الإجازات الرسمية"
        subheading="لا يُطلب تسجيل حضور في أيام الإجازات"
        actions={
          <Button
            variant="secondary"
            size="medium"
            icon={<Add variant="Linear" color="currentColor" />}
            onClick={() => set({ holidays: [...c.holidays, { id: newId("h"), name: "", date: "" }] })}
          >
            إضافة إجازة
          </Button>
        }
      >
        {c.holidays.length === 0 && <p className={styles.muted}>لا توجد إجازات مسجلة</p>}
        {c.holidays.map((h) => (
          <div key={h.id} className={styles.line}>
            <FieldRow columns={2}>
              <TextField
                label="المناسبة"
                value={h.name}
                onChange={(e) =>
                  set({ holidays: c.holidays.map((x) => (x.id === h.id ? { ...x, name: e.target.value } : x)) })
                }
              />
              <DateField
                label="التاريخ"
                value={h.date}
                onChange={(v) => set({ holidays: c.holidays.map((x) => (x.id === h.id ? { ...x, date: v } : x)) })}
              />
            </FieldRow>
            <RemoveButton onClick={() => set({ holidays: c.holidays.filter((x) => x.id !== h.id) })} />
          </div>
        ))}
      </Section>
    </>
  );
}

function RemoveButton({ reason, onClick }: { reason?: string; onClick: () => void }) {
  return (
    <span className={styles.remove} title={reason}>
      <Button
        variant="error"
        iconOnly
        icon={<Trash variant="Linear" color="currentColor" />}
        aria-label={reason ?? "حذف"}
        disabled={Boolean(reason)}
        onClick={onClick}
      />
    </span>
  );
}
