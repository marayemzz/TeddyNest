"use client";

import { Add, ArrowLeft2, ArrowRight2, TickCircle, Trash } from "iconsax-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ds/Button";
import { InfoGrid, InfoItem } from "@/components/ds/InfoItem";
import { PageBar } from "@/components/ds/PageBar";
import { FieldRow, H3, Section } from "@/components/ds/Section";
import { Select } from "@/components/ds/Select";
import { Status } from "@/components/ds/Status";
import { TextField } from "@/components/ds/TextField";
import { ageRangeLabel, staffRoleOptions } from "@/lib/access";
import { ar, fmtDate, fmtTime } from "@/lib/format";
import { newId, todayIso, useStore, type SetupData } from "@/lib/store";
import type { Staff } from "@/lib/types";
import {
  BranchesEditor,
  CalendarEditor,
  InstitutionEditor,
  ProgramsEditor,
  RoomsEditor,
  branchErrors,
  calendarErrors,
  institutionErrors,
  institutionTypeOptions,
  programErrors,
  roomErrors,
} from "../settings/editors";
import formStyles from "../admissions/ApplicationForm.module.css";
import styles from "../settings/Settings.module.css";

const steps = [
  { key: "institution", label: "الحضانة والترخيص" },
  { key: "branches", label: "الفروع" },
  { key: "programs", label: "البرامج العمرية" },
  { key: "rooms", label: "الفصول والسعة" },
  { key: "calendar", label: "التقويم الدراسي" },
  { key: "staff", label: "الموظفين" },
  { key: "review", label: "المراجعة والتفعيل" },
] as const;

/**
 * First-run setup: everything the rest of the app reads (institution type and license, branches,
 * programs, rooms, calendar, staff). The same editors are used later under Settings.
 */
export function SetupWizard() {
  const { state, dispatch } = useStore();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [tried, setTried] = useState(false);
  const [data, setData] = useState<SetupData>(() => ({
    institution: state.institution,
    branches: state.branches,
    programs: state.programs,
    rooms: state.rooms,
    calendar: state.calendar,
    staff: state.staff,
  }));
  const set = <K extends keyof SetupData>(k: K, v: SetupData[K]) => setData((d) => ({ ...d, [k]: v }));

  const stepError = (i: number): string | undefined => {
    switch (steps[i].key) {
      case "institution":
        return Object.values(institutionErrors(data.institution)).find(Boolean);
      case "branches":
        return branchErrors(data.branches);
      case "programs":
        return programErrors(data.programs);
      case "rooms":
        return roomErrors(data.rooms);
      case "calendar":
        return calendarErrors(data.calendar);
      case "staff":
        return data.staff.some((s) => !s.name.trim()) ? "اكتب اسم كل موظف" : undefined;
    }
  };

  const next = () => {
    setTried(true);
    if (stepError(step)) return;
    setTried(false);
    // Keep staff pointing at branches and rooms that still exist.
    setData((d) => {
      const branchIds = new Set(d.branches.map((b) => b.id));
      const roomIds = new Set(d.rooms.map((r) => r.id));
      return {
        ...d,
        staff: d.staff.map((st) => ({
          ...st,
          branchId: branchIds.has(st.branchId) ? st.branchId : (d.branches[0]?.id ?? ""),
          roomIds: st.roomIds.filter((r) => roomIds.has(r)),
        })),
      };
    });
    setStep((s) => Math.min(steps.length - 1, s + 1));
  };

  const finish = () => {
    const firstBad = steps.findIndex((_, i) => stepError(i));
    if (firstBad >= 0) {
      setStep(firstBad);
      setTried(true);
      return;
    }
    // Rooms removed in the wizard drop off the staff too.
    const roomIds = new Set(data.rooms.map((r) => r.id));
    dispatch({
      type: "completeSetup",
      data: { ...data, staff: data.staff.map((s) => ({ ...s, roomIds: s.roomIds.filter((r) => roomIds.has(r)) })) },
    });
    router.push("/");
  };

  const key = steps[step].key;
  const usedBranch = (id: string) => (data.rooms.some((r) => r.branchId === id) ? "مرتبط بفصول" : undefined);
  const usedProgram = (id: string) => (data.rooms.some((r) => r.programId === id) ? "مرتبط بفصول" : undefined);
  const usedRoom = (id: string) => (state.children.some((c) => c.info.classId === id) ? "به أطفال مسجلين" : undefined);
  const reachable = (i: number) => i <= step || !steps.slice(0, i).some((_, j) => stepError(j));

  return (
    <div className={formStyles.form}>
      <PageBar
        start={<H3 subheading={`الخطوة ${ar(step + 1)} من ${ar(steps.length)}`}>إعداد الحضانة: {steps[step].label}</H3>}
        actions={
          <>
            {step > 0 && (
              <Button
                variant="tertiary"
                icon={<ArrowRight2 variant="Linear" color="currentColor" />}
                onClick={() => setStep((s) => s - 1)}
              >
                السابق
              </Button>
            )}
            {key === "review" ? (
              <Button icon={<TickCircle variant="Linear" color="currentColor" />} onClick={finish}>
                تفعيل الحضانة
              </Button>
            ) : (
              <Button icon={<ArrowLeft2 variant="Linear" color="currentColor" />} iconPosition="end" onClick={next}>
                التالي
              </Button>
            )}
          </>
        }
      />

      <ol className={styles.steps} aria-label="خطوات الإعداد">
        {steps.map((s, i) => (
          <li key={s.key}>
            <button
              type="button"
              className={styles.stepBtn}
              aria-current={i === step ? "step" : undefined}
              disabled={!reachable(i)}
              onClick={() => setStep(i)}
            >
              <Status tone={i === step ? "info" : i < step ? "success" : "default"}>
                {ar(i + 1)}. {s.label}
              </Status>
            </button>
          </li>
        ))}
      </ol>

      {key === "institution" && (
        <InstitutionEditor value={data.institution} onChange={(v) => set("institution", v)} showErrors={tried} />
      )}
      {key === "branches" && (
        <BranchesEditor
          value={data.branches}
          onChange={(v) => set("branches", v)}
          locked={usedBranch}
          showErrors={tried}
        />
      )}
      {key === "programs" && (
        <ProgramsEditor
          value={data.programs}
          onChange={(v) => set("programs", v)}
          locked={usedProgram}
          showErrors={tried}
        />
      )}
      {key === "rooms" && (
        <RoomsEditor
          value={data.rooms}
          onChange={(v) => set("rooms", v)}
          branches={data.branches}
          programs={data.programs}
          locked={usedRoom}
          showErrors={tried}
        />
      )}
      {key === "calendar" && (
        <CalendarEditor value={data.calendar} onChange={(v) => set("calendar", v)} showErrors={tried} />
      )}
      {key === "staff" && <StaffStep data={data} onChange={(v) => set("staff", v)} showErrors={tried} />}
      {key === "review" && <Review data={data} />}
    </div>
  );
}

function StaffStep({
  data,
  onChange,
  showErrors,
}: {
  data: SetupData;
  onChange: (s: Staff[]) => void;
  showErrors: boolean;
}) {
  const set = (id: string, patch: Partial<Staff>) =>
    onChange(data.staff.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  return (
    <Section
      title="الموظفين"
      subheading="أضف المديرين والمعلمات الآن، وباقي الفريق لاحقًا من صفحة الموظفين"
      actions={
        <Button
          variant="secondary"
          size="medium"
          icon={<Add variant="Linear" color="currentColor" />}
          onClick={() =>
            onChange([
              ...data.staff,
              {
                id: newId("st"),
                name: "",
                role: "teacher",
                branchId: data.branches[0]?.id ?? "",
                roomIds: [],
                phone: "",
                email: "",
                nationalId: "",
                startDate: todayIso(),
                active: true,
              },
            ])
          }
        >
          إضافة موظف
        </Button>
      }
    >
      {data.staff.map((s) => {
        const inClass = s.role === "teacher" || s.role === "assistant";
        const rooms = data.rooms.filter((r) => r.branchId === s.branchId);
        return (
          <div key={s.id} className={styles.line}>
            <FieldRow columns={4}>
              <TextField
                label="الاسم"
                required
                value={s.name}
                error={showErrors && !s.name.trim() ? "هذا الحقل مطلوب" : undefined}
                onChange={(e) => set(s.id, { name: e.target.value })}
              />
              <Select
                label="الدور"
                options={staffRoleOptions}
                value={s.role}
                onChange={(v) => set(s.id, { role: v as Staff["role"] })}
              />
              <Select
                label="الفرع"
                options={data.branches.map((b) => ({ value: b.id, label: b.name }))}
                value={s.branchId}
                onChange={(v) => set(s.id, { branchId: v, roomIds: [] })}
              />
              {inClass ? (
                <Select
                  label="الفصل الأساسي"
                  options={rooms.map((r) => ({ value: r.id, label: r.name || "فصل" }))}
                  value={s.roomIds[0] ?? ""}
                  onChange={(v) => set(s.id, { roomIds: [v, ...s.roomIds.slice(1).filter((x) => x !== v)] })}
                />
              ) : (
                <TextField
                  label="رقم الهاتف"
                  dir="ltr"
                  maxLength={11}
                  value={s.phone}
                  onChange={(e) => set(s.id, { phone: e.target.value.replace(/\D/g, "") })}
                />
              )}
            </FieldRow>
            <span className={styles.remove}>
              <Button
                variant="error"
                iconOnly
                aria-label="حذف"
                disabled={s.role === "owner"}
                icon={<Trash variant="Linear" color="currentColor" />}
                onClick={() => onChange(data.staff.filter((x) => x.id !== s.id))}
              />
            </span>
          </div>
        );
      })}
    </Section>
  );
}

function Review({ data }: { data: SetupData }) {
  const i = data.institution;
  const capacity = data.rooms.reduce((n, r) => n + r.capacity, 0);
  return (
    <>
      <Section title="الحضانة">
        <InfoGrid>
          <InfoItem label="الاسم">{i.name}</InfoItem>
          <InfoItem label="نوع المؤسسة">{institutionTypeOptions.find((o) => o.value === i.type)?.label}</InfoItem>
          <InfoItem label="رقم الترخيص">{i.licenseNo}</InfoItem>
          <InfoItem label="انتهاء الترخيص">{fmtDate(i.licenseExpiry)}</InfoItem>
          <InfoItem label="مواعيد اليوم">
            {fmtTime(i.openTime)} – {fmtTime(i.closeTime)} · تأخير بعد {fmtTime(i.lateAfter)}
          </InfoItem>
          <InfoItem label="العام الدراسي">
            {data.calendar.label} ({fmtDate(data.calendar.start)} – {fmtDate(data.calendar.end)})
          </InfoItem>
        </InfoGrid>
      </Section>
      <Section title="الهيكل">
        <InfoGrid>
          <InfoItem label="الفروع">{data.branches.map((b) => b.name).join("، ")}</InfoItem>
          <InfoItem label="البرامج">
            {data.programs.map((p) => `${p.name} (${ageRangeLabel(p)}، ١:${ar(p.ratio)})`).join("، ")}
          </InfoItem>
          <InfoItem label="الفصول">
            {ar(data.rooms.length)} فصول بسعة {ar(capacity)} طفل
          </InfoItem>
          <InfoItem label="الموظفين">{ar(data.staff.length)} موظف</InfoItem>
          <InfoItem label="الإجازات">{ar(data.calendar.holidays.length)} إجازة رسمية</InfoItem>
        </InfoGrid>
      </Section>
    </>
  );
}
