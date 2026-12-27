"use client";

import { t } from "@/lib/i18n";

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
import { useToast } from "@/components/ds/Toast";

type Draft = { value: string; note: string };

const valueOptions: Record<LogKind, { label: string; options?: typeof amountOptions }> = {
  meal: {
    get label() {
      return t("الكمية");
    },
    options: amountOptions,
  },
  nap: {
    get label() {
      return t("استيقظ الساعة");
    },
    options: timeOptions,
  },
  diaper: {
    get label() {
      return t("النوع");
    },
    options: diaperOptions,
  },
  mood: {
    get label() {
      return t("المزاج");
    },
    options: moodOptions,
  },
  note: {
    get label() {
      return t("الملاحظة");
    },
  },
};

/**
 * Daily care log by room: meals, naps, toileting, mood and notes for parents.
 * Bulk entry: pick the kind, set one value for all, adjust the exceptions, save once.
 */
export function DailyScreen() {
  const { state, dispatch } = useStore();
  const toast = useToast();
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
    toast.success(t("تم حفظ {0} تسجيل في اليوميات", ar(entries.length)));
    setDraft({});
    setSaved(entries.length);
  };

  const opts = valueOptions[kind];

  return (
    <>
      <div className={l.toolbar}>
        <div className={l.filters}>
          <Select
            options={visibleRooms.map((r) => ({ value: r.id, label: t("فصل {0}", r.name) }))}
            value={room}
            onChange={(v) => {
              setRoom(v);
              setDraft({});
            }}
            className={styles.wide}
          />
          <DateField value={date} onChange={setDate} className={l.w200} />
        </div>
      </div>

      <StatisticRow>
        <StatisticCard title={t("وجبات مسجلة")} value={ar(count("meal"))} footer={t("لـ {0} أطفال", ar(kids.length))} />
        <StatisticCard title={t("فترات نوم")} value={ar(count("nap"))} footer={t("القيلولة")} />
        <StatisticCard title={t("الحمام والحفاض")} value={ar(count("diaper"))} footer={t("مرات التسجيل")} />
        <StatisticCard
          title={t("ملاحظات للأهل")}
          value={ar(count("note") + count("mood"))}
          footer={t("المزاج والملاحظات")}
        />
      </StatisticRow>

      {canAdd && (
        <Section
          title={t("تسجيل جماعي")}
          subheading={t("اختر النوع والوقت، طبّق قيمة واحدة على الكل، ثم عدّل الاستثناءات")}
          actions={
            <Button
              icon={<TickCircle variant="Linear" color="currentColor" />}
              disabled={!pending.length}
              onClick={save}
            >
              {pending.length
                ? t("حفظ {0} سجل", ar(pending.length))
                : saved
                  ? t("تم حفظ {0} سجل", ar(saved))
                  : t("حفظ")}
            </Button>
          }
        >
          <div className={l.filters}>
            <Select
              label={t("النوع")}
              options={logKinds}
              value={kind}
              onChange={(v) => {
                setKind(v as LogKind);
                setDraft({});
              }}
              className={styles.wide}
            />
            {kind === "meal" && (
              <Select label={t("الوجبة")} options={mealOptions} value={meal} onChange={setMeal} className={l.w150} />
            )}
            <Select
              label={kind === "nap" ? t("نام الساعة") : t("الوقت")}
              options={timeOptions}
              value={time}
              onChange={setTime}
              className={l.w150}
            />
            {opts.options && (
              <Select
                label={t("تطبيق على الكل")}
                placeholder={t("اختر")}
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
            empty={t("لا يوجد أطفال في هذا الفصل")}
            columns={[
              {
                key: "name",
                header: t("اسم الطفل"),
                render: (c) => (
                  <span className={styles.inline}>
                    {c.info.name}
                    {!here(c) && <Status tone="cancelled">{t("لم يصل")}</Status>}
                    {kind === "meal" && c.health.allergies && (
                      <Status tone="warning">
                        {t("حساسية:")} {c.health.allergies}
                      </Status>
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
                header: kind === "note" ? t("الملاحظة للأهل") : t("ملاحظة (اختياري)"),
                render: (c) => (
                  <TextField
                    aria-label={t("ملاحظة {0}", c.info.name)}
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

      <Section title={t("سجل اليوم")} subheading={t("يظهر لولي الأمر في ملف طفله")}>
        <DataTable<DailyLog>
          rows={logs}
          rowKey={(x) => x.id}
          empty={t("لا توجد سجلات لهذا اليوم")}
          columns={[
            { key: "time", header: t("الوقت"), width: 110, render: (x) => fmtTime(x.time) },
            { key: "child", header: t("الطفل"), render: (x) => childName(x.childId) },
            { key: "kind", header: t("النوع"), width: 150, render: (x) => kindLabel(x.kind) },
            {
              key: "text",
              header: t("التفاصيل"),
              render: (x) => (x.kind !== "note" && x.note ? `${logText(x)} · ${x.note}` : logText(x)),
            },
            { key: "by", header: t("بواسطة"), render: (x) => x.by },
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
                        aria-label={t("حذف")}
                        icon={<Trash variant="Linear" color="currentColor" />}
                        onClick={() => {
                          dispatch({ type: "removeLog", id: x.id });
                          toast.warning(t("تم حذف التسجيل"));
                        }}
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
