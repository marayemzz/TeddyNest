"use client";

import { Add, CloseCircle, TickCircle } from "iconsax-react";
import { useState } from "react";
import { Button } from "@/components/ds/Button";
import { FormDialog } from "@/components/ds/ConfirmDialog";
import { DataTable } from "@/components/ds/DataTable";
import { DateField } from "@/components/ds/DateField";
import { Section } from "@/components/ds/Section";
import { Select } from "@/components/ds/Select";
import { StatisticCard, StatisticRow } from "@/components/ds/StatisticCard";
import { Status } from "@/components/ds/Status";
import { TextArea, TextField } from "@/components/ds/TextField";
import l from "@/components/ds/layout.module.css";
import { useAccess } from "@/lib/access";
import { ar, fmtDate, fmtTime } from "@/lib/format";
import { newId, nowIso, todayIso, useStore } from "@/lib/store";
import type { Child, MedicationDose, MedicationPlan } from "@/lib/types";
import { personLabel, timeOptions } from "../common/options";
import styles from "./Medication.module.css";

type Slot = { key: string; plan: MedicationPlan; child: Child; time: string; dose?: MedicationDose };

/** Medication given at the nursery: written plans with parent consent and a dose-by-dose log. */
export function MedicationScreen() {
  const { state, dispatch } = useStore();
  const { visibleChildren, can, displayName } = useAccess();
  const [date, setDate] = useState(todayIso());
  const [adding, setAdding] = useState(false);
  const [skipping, setSkipping] = useState<Slot | null>(null);
  const kids = new Map(visibleChildren().map((c) => [c.id, c]));
  const plans = state.medPlans.filter((p) => kids.has(p.childId));
  const canGive = can("medication", "add");
  const now = new Date().toTimeString().slice(0, 5);

  const slots: Slot[] = plans
    .filter((p) => p.active && p.from <= date && date <= p.to)
    .flatMap((p) =>
      p.times.map((time) => ({
        key: `${p.id}-${time}`,
        plan: p,
        child: kids.get(p.childId)!,
        time,
        dose: state.medDoses.find((d) => d.planId === p.id && d.date === date && d.time === time),
      })),
    )
    .sort((a, b) => a.time.localeCompare(b.time));

  const late = (s: Slot) => !s.dose && date === todayIso() && s.time < now;
  const record = (s: Slot, status: MedicationDose["status"], note = "") =>
    dispatch({
      type: "recordDose",
      dose: {
        id: newId("dose"),
        planId: s.plan.id,
        date,
        time: s.time,
        status,
        givenAt: nowIso(),
        by: displayName,
        note,
      },
    });

  return (
    <>
      <div className={l.toolbar}>
        <div className={l.filters}>
          <DateField value={date} onChange={setDate} className={l.w150} />
        </div>
        {can("medication", "edit") && (
          <div className={l.group}>
            <Button icon={<Add variant="Linear" color="currentColor" />} onClick={() => setAdding(true)}>
              خطة دواء جديدة
            </Button>
          </div>
        )}
      </div>

      <StatisticRow>
        <StatisticCard title="جرعات اليوم" value={ar(slots.length)} footer={fmtDate(date)} />
        <StatisticCard
          title="تم إعطاؤها"
          value={ar(slots.filter((s) => s.dose?.status === "given").length)}
          footer="مسجلة بالوقت واسم الموظف"
        />
        <StatisticCard title="متأخرة" value={ar(slots.filter(late).length)} footer="موعدها فات ولم تسجل" />
        <StatisticCard
          title="خطط سارية"
          value={ar(plans.filter((p) => p.active && p.to >= todayIso()).length)}
          footer="بموافقة مكتوبة من ولي الأمر"
        />
      </StatisticRow>

      <Section title="جدول الجرعات">
        <DataTable<Slot>
          rows={slots}
          rowKey={(s) => s.key}
          empty="لا توجد جرعات في هذا اليوم"
          columns={[
            { key: "time", header: "الموعد", width: 110, render: (s) => fmtTime(s.time) },
            { key: "child", header: "الطفل", render: (s) => s.child.info.name },
            { key: "med", header: "الدواء والجرعة", render: (s) => `${s.plan.name} · ${s.plan.dose}` },
            { key: "ins", header: "التعليمات", render: (s) => s.plan.instructions || "—" },
            {
              key: "status",
              header: "الحالة",
              align: "center",
              render: (s) =>
                s.dose ? (
                  <Status tone={s.dose.status === "given" ? "success" : "cancelled"}>
                    {s.dose.status === "given" ? "أُعطيت" : "لم تُعطَ"}
                  </Status>
                ) : late(s) ? (
                  <Status tone="danger">متأخرة</Status>
                ) : (
                  <Status tone="pending">في الموعد</Status>
                ),
            },
            {
              key: "log",
              header: "التسجيل",
              render: (s) =>
                s.dose
                  ? s.dose.status === "given"
                    ? `${fmtTime(s.dose.givenAt.slice(11, 16))} · ${s.dose.by}`
                    : s.dose.note
                  : "—",
            },
            {
              key: "actions",
              header: "الاجراءات",
              align: "center",
              width: 220,
              render: (s) =>
                canGive && !s.dose ? (
                  <span className={l.group}>
                    <Button
                      size="medium"
                      icon={<TickCircle variant="Linear" color="currentColor" />}
                      onClick={() => record(s, "given")}
                    >
                      تم الإعطاء
                    </Button>
                    <Button
                      size="medium"
                      variant="tertiary"
                      iconOnly
                      aria-label="لم تُعطَ"
                      icon={<CloseCircle variant="Linear" color="currentColor" />}
                      onClick={() => setSkipping(s)}
                    />
                  </span>
                ) : (
                  "—"
                ),
            },
          ]}
        />
      </Section>

      <Section title="خطط الأدوية">
        <DataTable<MedicationPlan>
          rows={[...plans].sort((a, b) => b.from.localeCompare(a.from))}
          rowKey={(p) => p.id}
          empty="لا توجد خطط أدوية"
          columns={[
            { key: "child", header: "الطفل", render: (p) => kids.get(p.childId)?.info.name ?? "—" },
            { key: "med", header: "الدواء", render: (p) => `${p.name} · ${p.dose}` },
            { key: "times", header: "المواعيد", render: (p) => p.times.map(fmtTime).join("، ") },
            { key: "period", header: "الفترة", render: (p) => `${fmtDate(p.from)} – ${fmtDate(p.to)}` },
            { key: "consent", header: "موافقة", render: (p) => p.consentBy },
            {
              key: "state",
              header: "الحالة",
              align: "center",
              render: (p) =>
                p.active && p.to >= todayIso() ? (
                  <Status tone="success">سارية</Status>
                ) : (
                  <Status tone="cancelled">منتهية</Status>
                ),
            },
            {
              key: "actions",
              header: "",
              align: "center",
              width: 120,
              render: (p) =>
                can("medication", "edit") && p.active ? (
                  <Button
                    size="medium"
                    variant="tertiary"
                    onClick={() => dispatch({ type: "upsert", collection: "medPlans", item: { ...p, active: false } })}
                  >
                    إيقاف
                  </Button>
                ) : null,
            },
          ]}
        />
      </Section>

      <PlanDialog
        key={`plan-${adding}`}
        open={adding}
        kids={[...kids.values()].filter((c) => c.status === "active")}
        onClose={() => setAdding(false)}
        onSave={(plan) => {
          dispatch({ type: "upsert", collection: "medPlans", item: plan });
          setAdding(false);
        }}
      />
      <SkipDialog
        key={`skip-${skipping?.key}`}
        slot={skipping}
        onClose={() => setSkipping(null)}
        onSave={(note) => {
          if (skipping) record(skipping, "skipped", note);
          setSkipping(null);
        }}
      />
    </>
  );
}

function PlanDialog({
  open,
  kids,
  onClose,
  onSave,
}: {
  open: boolean;
  kids: Child[];
  onClose: () => void;
  onSave: (p: MedicationPlan) => void;
}) {
  const today = todayIso();
  const [p, setP] = useState<MedicationPlan>(() => ({
    id: newId("med"),
    childId: "",
    name: "",
    dose: "",
    times: ["10:00"],
    from: today,
    to: today,
    instructions: "",
    consentBy: "",
    active: true,
  }));
  const [tried, setTried] = useState(false);
  const set = (patch: Partial<MedicationPlan>) => setP((x) => ({ ...x, ...patch }));
  const child = kids.find((c) => c.id === p.childId);
  const errors = {
    child: !p.childId ? "اختر الطفل" : undefined,
    name: !p.name.trim() ? "اسم الدواء مطلوب" : undefined,
    dose: !p.dose.trim() ? "الجرعة مطلوبة" : undefined,
    to: p.to < p.from ? "بعد تاريخ البداية" : undefined,
    consent: !p.consentBy ? "لا يُعطى دواء بدون موافقة مكتوبة من ولي الأمر" : undefined,
  };
  const err = (k: keyof typeof errors) => (tried ? errors[k] : undefined);

  return (
    <FormDialog
      open={open}
      wide
      title="خطة دواء جديدة"
      confirmLabel="حفظ الخطة"
      onClose={onClose}
      onConfirm={() => {
        setTried(true);
        if (Object.values(errors).some(Boolean)) return;
        onSave({ ...p, times: [...new Set(p.times)].sort() });
      }}
    >
      <div className={styles.twoCols}>
        <Select
          label="الطفل"
          required
          options={kids.map((c) => ({ value: c.id, label: c.info.name }))}
          value={p.childId}
          error={err("child")}
          onChange={(v) => set({ childId: v, consentBy: "" })}
        />
        <Select
          label="موافقة ولي الأمر"
          required
          options={(child?.guardians ?? []).map((g) => ({ value: g.name, label: personLabel(g) }))}
          value={p.consentBy}
          error={err("consent")}
          onChange={(v) => set({ consentBy: v })}
        />
        <TextField
          label="اسم الدواء"
          required
          value={p.name}
          error={err("name")}
          onChange={(e) => set({ name: e.target.value })}
        />
        <TextField
          label="الجرعة"
          required
          placeholder="مثال: ٥ مل"
          value={p.dose}
          error={err("dose")}
          onChange={(e) => set({ dose: e.target.value })}
        />
        <DateField label="من" required value={p.from} onChange={(v) => set({ from: v })} />
        <DateField label="إلى" required value={p.to} error={err("to")} onChange={(v) => set({ to: v })} />
      </div>
      <div className={styles.times}>
        {p.times.map((t, i) => (
          <Select
            key={i}
            label={`الموعد ${ar(i + 1)}`}
            options={timeOptions}
            value={t}
            onChange={(v) => set({ times: p.times.map((x, j) => (j === i ? v : x)) })}
          />
        ))}
        {p.times.length < 4 && (
          <Button variant="tertiary" onClick={() => set({ times: [...p.times, "14:00"] })}>
            + موعد آخر
          </Button>
        )}
      </div>
      <TextArea label="التعليمات" value={p.instructions} onChange={(e) => set({ instructions: e.target.value })} />
    </FormDialog>
  );
}

function SkipDialog({
  slot,
  onClose,
  onSave,
}: {
  slot: Slot | null;
  onClose: () => void;
  onSave: (note: string) => void;
}) {
  const [note, setNote] = useState("");
  const [tried, setTried] = useState(false);
  return (
    <FormDialog
      open={!!slot}
      title={slot ? `لم تُعطَ جرعة ${slot.child.info.name}` : ""}
      confirmLabel="تسجيل"
      onClose={onClose}
      onConfirm={() => {
        setTried(true);
        if (note.trim()) onSave(note.trim());
      }}
    >
      <TextArea
        label="السبب"
        required
        placeholder="رفض الطفل، غائب، طلب ولي الأمر…"
        value={note}
        error={tried && !note.trim() ? "اكتب السبب" : undefined}
        onChange={(e) => setNote(e.target.value)}
      />
    </FormDialog>
  );
}
