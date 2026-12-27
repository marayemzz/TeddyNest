"use client";

import { t } from "@/lib/i18n";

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
import { useToast } from "@/components/ds/Toast";

const steps = [
  {
    key: "institution",
    get label() {
      return t("الحضانة والترخيص");
    },
  },
  {
    key: "branches",
    get label() {
      return t("الفروع");
    },
  },
  {
    key: "programs",
    get label() {
      return t("البرامج العمرية");
    },
  },
  {
    key: "rooms",
    get label() {
      return t("الفصول والسعة");
    },
  },
  {
    key: "calendar",
    get label() {
      return t("التقويم الدراسي");
    },
  },
  {
    key: "staff",
    get label() {
      return t("الموظفين");
    },
  },
  {
    key: "review",
    get label() {
      return t("المراجعة والتفعيل");
    },
  },
] as const;

/**
 * First-run setup: everything the rest of the app reads (institution type and license, branches,
 * programs, rooms, calendar, staff). The same editors are used later under Settings.
 */
export function SetupWizard() {
  const toast = useToast();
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
        return data.staff.some((s) => !s.name.trim()) ? t("اكتب اسم كل موظف") : undefined;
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
      toast.error(t("تعذّر الحفظ"), { message: t("راجع الحقول المطلوبة وحاول مرة أخرى.") });
      return;
    }
    // Rooms removed in the wizard drop off the staff too.
    const roomIds = new Set(data.rooms.map((r) => r.id));
    dispatch({
      type: "completeSetup",
      data: { ...data, staff: data.staff.map((s) => ({ ...s, roomIds: s.roomIds.filter((r) => roomIds.has(r)) })) },
    });
    toast.success(t("تم إعداد الحضانة بنجاح"), { message: t("أهلًا بك في TeddyNest.") });
    router.push("/");
  };

  const key = steps[step].key;
  const usedBranch = (id: string) => (data.rooms.some((r) => r.branchId === id) ? t("مرتبط بفصول") : undefined);
  const usedProgram = (id: string) => (data.rooms.some((r) => r.programId === id) ? t("مرتبط بفصول") : undefined);
  const usedRoom = (id: string) =>
    state.children.some((c) => c.info.classId === id) ? t("به أطفال مسجلين") : undefined;
  const reachable = (i: number) => i <= step || !steps.slice(0, i).some((_, j) => stepError(j));

  return (
    <div className={formStyles.form}>
      <PageBar
        start={
          <H3 subheading={t("الخطوة {0} من {1}", ar(step + 1), ar(steps.length))}>
            {t("إعداد الحضانة:")} {steps[step].label}
          </H3>
        }
        actions={
          <>
            {step > 0 && (
              <Button
                variant="tertiary"
                icon={<ArrowRight2 variant="Linear" color="currentColor" className="dirIcon" />}
                onClick={() => setStep((s) => s - 1)}
              >
                {t("السابق")}
              </Button>
            )}
            {key === "review" ? (
              <Button icon={<TickCircle variant="Linear" color="currentColor" />} onClick={finish}>
                {t("تفعيل الحضانة")}
              </Button>
            ) : (
              <Button
                icon={<ArrowLeft2 variant="Linear" color="currentColor" className="dirIcon" />}
                iconPosition="end"
                onClick={next}
              >
                {t("التالي")}
              </Button>
            )}
          </>
        }
      />

      <ol className={styles.steps} aria-label={t("خطوات الإعداد")}>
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
      title={t("الموظفين")}
      subheading={t("أضف المديرين والمعلمات الآن، وباقي الفريق لاحقًا من صفحة الموظفين")}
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
          {t("إضافة موظف")}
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
                label={t("الاسم")}
                required
                value={s.name}
                error={showErrors && !s.name.trim() ? t("هذا الحقل مطلوب") : undefined}
                onChange={(e) => set(s.id, { name: e.target.value })}
              />
              <Select
                label={t("الدور")}
                options={staffRoleOptions}
                value={s.role}
                onChange={(v) => set(s.id, { role: v as Staff["role"] })}
              />
              <Select
                label={t("الفرع")}
                options={data.branches.map((b) => ({ value: b.id, label: b.name }))}
                value={s.branchId}
                onChange={(v) => set(s.id, { branchId: v, roomIds: [] })}
              />
              {inClass ? (
                <Select
                  label={t("الفصل الأساسي")}
                  options={rooms.map((r) => ({ value: r.id, label: r.name || t("فصل") }))}
                  value={s.roomIds[0] ?? ""}
                  onChange={(v) => set(s.id, { roomIds: [v, ...s.roomIds.slice(1).filter((x) => x !== v)] })}
                />
              ) : (
                <TextField
                  label={t("رقم الهاتف")}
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
                aria-label={t("حذف")}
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
      <Section title={t("الحضانة")}>
        <InfoGrid>
          <InfoItem label={t("الاسم")}>{i.name}</InfoItem>
          <InfoItem label={t("نوع المؤسسة")}>{institutionTypeOptions.find((o) => o.value === i.type)?.label}</InfoItem>
          <InfoItem label={t("رقم الترخيص")}>{i.licenseNo}</InfoItem>
          <InfoItem label={t("انتهاء الترخيص")}>{fmtDate(i.licenseExpiry)}</InfoItem>
          <InfoItem label={t("مواعيد اليوم")}>
            {fmtTime(i.openTime)} – {fmtTime(i.closeTime)} {t("· تأخير بعد")} {fmtTime(i.lateAfter)}
          </InfoItem>
          <InfoItem label={t("العام الدراسي")}>
            {data.calendar.label} ({fmtDate(data.calendar.start)} – {fmtDate(data.calendar.end)})
          </InfoItem>
        </InfoGrid>
      </Section>
      <Section title={t("الهيكل")}>
        <InfoGrid>
          <InfoItem label={t("الفروع")}>{data.branches.map((b) => b.name).join(t("، "))}</InfoItem>
          <InfoItem label={t("البرامج")}>
            {data.programs.map((p) => t("{0} ({1}، ١:{2})", p.name, ageRangeLabel(p), ar(p.ratio))).join(t("، "))}
          </InfoItem>
          <InfoItem label={t("الفصول")}>
            {ar(data.rooms.length)} {t("فصول بسعة")} {ar(capacity)} {t("طفل")}
          </InfoItem>
          <InfoItem label={t("الموظفين")}>
            {ar(data.staff.length)} {t("موظف")}
          </InfoItem>
          <InfoItem label={t("الإجازات")}>
            {ar(data.calendar.holidays.length)} {t("إجازة رسمية")}
          </InfoItem>
        </InfoGrid>
      </Section>
    </>
  );
}
