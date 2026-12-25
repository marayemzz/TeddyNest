"use client";

import { TickCircle, Trash } from "iconsax-react";
import { useState } from "react";
import { Button } from "@/components/ds/Button";
import { DataTable } from "@/components/ds/DataTable";
import { DateField } from "@/components/ds/DateField";
import { Section } from "@/components/ds/Section";
import { Select } from "@/components/ds/Select";
import { StatisticCard, StatisticRow } from "@/components/ds/StatisticCard";
import { Status } from "@/components/ds/Status";
import { TextField } from "@/components/ds/TextField";
import l from "@/components/ds/layout.module.css";
import { useAccess } from "@/lib/access";
import { ar, fmtTime } from "@/lib/format";
import { newId, todayIso, useStore } from "@/lib/store";
import type { Child, DailyLog, LogKind } from "@/lib/types";
import { nowSlot, timeOptions } from "../common/options";
import { amountOptions, diaperOptions, kindLabel, logKinds, logText, mealOptions, moodOptions } from "./labels";
import styles from "./Daily.module.css";

type Draft = { value: string; note: string };

const valueOptions: Record<LogKind, { label: string; options?: typeof amountOptions }> = {
  meal: { label: "الكمية", options: amountOptions },
  nap: { label: "استيقظ الساعة", options: timeOptions },
  diaper: { label: "النوع", options: diaperOptions },
  mood: { label: "المزاج", options: moodOptions },
  note: { label: "الملاحظة" },
};

/**
 * Daily care log by room: meals, naps, toileting, mood and notes for parents.
 * Bulk entry: pick the kind, set one value for all, adjust the exceptions, save once.
 */
export function DailyScreen() {
  const { state, dispatch } = useStore();
  const { visibleRooms, visibleChildren, can, displayName } = useAccess();
  const [room, setRoom] = useState(
    () =>
      [...visibleRooms].sort(
        (a, b) =>
          state.children.filter((c) => c.info.classId === b.id).length -
          state.children.filter((c) => c.info.classId === a.id).length,
      )[0]?.id ?? "",
  );
  const [date, setDate] = useState(todayIso());
  const [kind, setKind] = useState<LogKind>("meal");
  const [meal, setMeal] = useState("breakfast");
  const [time, setTime] = useState(nowSlot);
  const [draft, setDraft] = useState<Record<string, Draft>>({});
  const [saved, setSaved] = useState(0);
  const canAdd = can("daily", "add");
  const canEdit = can("daily", "edit");

  const day = state.attendance[date] ?? {};
  const kids = visibleChildren().filter((c) => c.status === "active" && c.info.classId === room);
  const here = (c: Child) => Boolean(day[c.id]?.arrival) || date !== todayIso();
  const logs = state.logs
    .filter((x) => x.date === date && kids.some((c) => c.id === x.childId))
    .sort((a, b) => b.time.localeCompare(a.time));
  const childName = (id: string) => kids.find((c) => c.id === id)?.info.name ?? "—";
  const count = (k: LogKind) => logs.filter((x) => x.kind === k).length;

  const setRow = (id: string, patch: Partial<Draft>) =>
    setDraft((d) => ({ ...d, [id]: { ...(d[id] ?? { value: "", note: "" }), ...patch } }));
  const applyAll = (value: string) =>
    setDraft((d) => {
      const next = { ...d };
      for (const c of kids) if (here(c)) next[c.id] = { note: next[c.id]?.note ?? "", value };
      return next;
    });

  const pending = kids.filter((c) => {
    const d = draft[c.id];
    return d && (kind === "note" ? d.note.trim() : d.value);
  });

  const save = () => {
    const entries: DailyLog[] = pending.map((c) => {
      const d = draft[c.id];
      return {
        id: newId("log"),
        childId: c.id,
        date,
        time,
        kind,
        value: kind === "meal" ? meal : kind === "note" || kind === "nap" ? "" : d.value,
        extra: kind === "meal" || kind === "nap" ? d.value : "",
        note: d.note.trim(),
        by: displayName,
      };
    });
    dispatch({ type: "addLogs", logs: entries });
    setDraft({});
    setSaved(entries.length);
  };

  const opts = valueOptions[kind];

  return (
    <>
      <div className={l.toolbar}>
        <div className={l.filters}>
          <Select
            options={visibleRooms.map((r) => ({ value: r.id, label: `فصل ${r.name}` }))}
            value={room}
            onChange={(v) => {
              setRoom(v);
              setDraft({});
            }}
            className={styles.wide}
          />
          <DateField value={date} onChange={setDate} className={l.w150} />
        </div>
      </div>

      <StatisticRow>
        <StatisticCard title="وجبات مسجلة" value={ar(count("meal"))} footer={`لـ ${ar(kids.length)} أطفال`} />
        <StatisticCard title="فترات نوم" value={ar(count("nap"))} footer="القيلولة" />
        <StatisticCard title="الحمام والحفاض" value={ar(count("diaper"))} footer="مرات التسجيل" />
        <StatisticCard title="ملاحظات للأهل" value={ar(count("note") + count("mood"))} footer="المزاج والملاحظات" />
      </StatisticRow>

      {canAdd && (
        <Section
          title="تسجيل جماعي"
          subheading="اختر النوع والوقت، طبّق قيمة واحدة على الكل، ثم عدّل الاستثناءات"
          actions={
            <Button
              icon={<TickCircle variant="Linear" color="currentColor" />}
              disabled={!pending.length}
              onClick={save}
            >
              {pending.length ? `حفظ ${ar(pending.length)} سجل` : saved ? `تم حفظ ${ar(saved)} سجل` : "حفظ"}
            </Button>
          }
        >
          <div className={l.filters}>
            <Select
              label="النوع"
              options={logKinds}
              value={kind}
              onChange={(v) => {
                setKind(v as LogKind);
                setDraft({});
              }}
              className={styles.wide}
            />
            {kind === "meal" && (
              <Select label="الوجبة" options={mealOptions} value={meal} onChange={setMeal} className={l.w150} />
            )}
            <Select
              label={kind === "nap" ? "نام الساعة" : "الوقت"}
              options={timeOptions}
              value={time}
              onChange={setTime}
              className={l.w150}
            />
            {opts.options && (
              <Select
                label="تطبيق على الكل"
                placeholder="اختر"
                options={opts.options}
                value=""
                onChange={applyAll}
                className={styles.wide}
              />
            )}
          </div>
          <DataTable<Child>
            rows={kids}
            rowKey={(c) => c.id}
            empty="لا يوجد أطفال في هذا الفصل"
            columns={[
              {
                key: "name",
                header: "اسم الطفل",
                render: (c) => (
                  <span className={styles.inline}>
                    {c.info.name}
                    {!here(c) && <Status tone="cancelled">لم يصل</Status>}
                    {kind === "meal" && c.health.allergies && (
                      <Status tone="warning">حساسية: {c.health.allergies}</Status>
                    )}
                  </span>
                ),
              },
              ...(opts.options
                ? [
                    {
                      key: "value",
                      header: opts.label,
                      width: 220,
                      render: (c: Child) => (
                        <Select
                          disabled={!here(c)}
                          options={opts.options!}
                          value={draft[c.id]?.value ?? ""}
                          placeholder="—"
                          onChange={(v) => setRow(c.id, { value: v })}
                        />
                      ),
                    },
                  ]
                : []),
              {
                key: "note",
                header: kind === "note" ? "الملاحظة للأهل" : "ملاحظة (اختياري)",
                render: (c) => (
                  <TextField
                    aria-label={`ملاحظة ${c.info.name}`}
                    disabled={!here(c)}
                    value={draft[c.id]?.note ?? ""}
                    onChange={(e) => setRow(c.id, { note: e.target.value })}
                  />
                ),
              },
            ]}
          />
        </Section>
      )}

      <Section title="سجل اليوم" subheading="يظهر لولي الأمر في ملف طفله">
        <DataTable<DailyLog>
          rows={logs}
          rowKey={(x) => x.id}
          empty="لا توجد سجلات لهذا اليوم"
          columns={[
            { key: "time", header: "الوقت", width: 110, render: (x) => fmtTime(x.time) },
            { key: "child", header: "الطفل", render: (x) => childName(x.childId) },
            { key: "kind", header: "النوع", width: 150, render: (x) => kindLabel(x.kind) },
            {
              key: "text",
              header: "التفاصيل",
              render: (x) => (x.kind !== "note" && x.note ? `${logText(x)} · ${x.note}` : logText(x)),
            },
            { key: "by", header: "بواسطة", render: (x) => x.by },
            ...(canEdit
              ? [
                  {
                    key: "del",
                    header: "",
                    width: 70,
                    align: "center" as const,
                    render: (x: DailyLog) => (
                      <Button
                        variant="tertiary"
                        iconOnly
                        aria-label="حذف"
                        icon={<Trash variant="Linear" color="currentColor" />}
                        onClick={() => dispatch({ type: "removeLog", id: x.id })}
                      />
                    ),
                  },
                ]
              : []),
          ]}
        />
      </Section>
    </>
  );
}
