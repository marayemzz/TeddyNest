"use client";

import { t } from "@/lib/i18n";

import { Edit2 } from "iconsax-react";
import { useState } from "react";
import { Button } from "@/components/ds/Button";
import { FormDialog } from "@/components/ds/ConfirmDialog";
import { DataTable } from "@/components/ds/DataTable";
import { DateField } from "@/components/ds/DateField";
import { EmptyState } from "@/components/ds/EmptyState";
import { FieldRow, Section } from "@/components/ds/Section";
import { Select } from "@/components/ds/Select";
import { StatisticCard, StatisticRow } from "@/components/ds/StatisticCard";
import { Status } from "@/components/ds/Status";
import { Toggle } from "@/components/ds/Toggle";
import l from "@/components/ds/layout.module.css";
import { roleLabel, useAccess, useLookups } from "@/lib/access";
import { ar, fmtDate, fmtTime } from "@/lib/format";
import {
  childrenAt,
  daySlots,
  onDuty,
  shiftHours,
  staffNeeded,
  weekdayName,
  weekdayOf,
  weekOrder,
} from "@/lib/schedule";
import { todayIso, useStore } from "@/lib/store";
import type { ClassRoom, Shift, Staff } from "@/lib/types";
import { nowSlot, timeOptions } from "../common/options";
import sched from "./Schedule.module.css";
import { useToast } from "@/components/ds/Toast";

const classroomRoles = new Set(["teacher", "assistant"]);

/** Weekly shifts per staff member and a staffing check against each room's ratio by half hour. */
export function Schedule() {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const { can } = useAccess();
  const { roomName, program, branchFilterOptions } = useLookups();
  const [branch, setBranch] = useState("all");
  const [date, setDate] = useState(todayIso());
  const [time, setTime] = useState(nowSlot());
  const [editing, setEditing] = useState<Staff | null>(null);
  const today = todayIso();

  const people = state.staff.filter((s) => s.active && (branch === "all" || s.branchId === branch));
  const rooms = state.rooms.filter((r) => branch === "all" || r.branchId === branch);
  const shiftsOf = (id: string) => state.shifts.filter((s) => s.staffId === id);
  const days = weekOrder.filter((d) => d !== 5);

  if (state.staff.length === 0) {
    return <EmptyState title={t("لا يوجد موظفين")} description={t("أضف الموظفين أولًا ثم وزع الورديات.")} />;
  }

  const { openTime, closeTime } = state.institution;
  const slots = daySlots(openTime, closeTime);
  const roomCheck = (r: ClassRoom) => {
    const ratio = program(r.programId)?.ratio ?? 0;
    const kids = childrenAt(state, r, date, time, today);
    const duty = onDuty(state, r.id, date, time);
    const needed = staffNeeded(kids, ratio);
    const shortSlots = slots.filter(
      (t) => onDuty(state, r.id, date, t).length < staffNeeded(childrenAt(state, r, date, t, today), ratio),
    );
    return { ratio, kids, duty, needed, shortSlots };
  };
  const checks = rooms.map((r) => ({ r, ...roomCheck(r) }));
  const shortNow = checks.filter((c) => c.duty.length < c.needed);
  const shortAny = checks.filter((c) => c.shortSlots.length > 0);
  const weekHours = people.reduce((n, p) => n + shiftsOf(p.id).reduce((m, s) => m + shiftHours(s), 0), 0);

  return (
    <>
      <div className={l.toolbar}>
        <div className={l.filters}>
          <Select
            label={t("الفرع")}
            options={branchFilterOptions}
            value={branch}
            onChange={setBranch}
            className={l.w150}
          />
        </div>
      </div>

      <StatisticRow>
        <StatisticCard
          title={t("موظفين بورديات")}
          value={ar(people.filter((p) => shiftsOf(p.id).length).length)}
          footer={t("من {0} موظف", ar(people.length))}
        />
        <StatisticCard
          title={t("ساعات العمل الأسبوعية")}
          value={ar(Math.round(weekHours))}
          footer={t("مجموع الورديات")}
        />
        <StatisticCard
          title={t("فصول بها نقص ({0})", fmtTime(time))}
          value={ar(shortNow.length)}
          footer={fmtDate(date)}
        />
        <StatisticCard
          title={t("فصول بها نقص خلال اليوم")}
          value={ar(shortAny.length)}
          footer={weekdayName(weekdayOf(date))}
        />
      </StatisticRow>

      <Section title={t("جدول الورديات الأسبوعي")} subheading={t("الجمعة إجازة أسبوعية")}>
        <DataTable<Staff>
          rows={people}
          rowKey={(p) => p.id}
          empty={t("لا يوجد موظفين في هذا الفرع")}
          columns={[
            {
              key: "name",
              header: t("الموظف"),
              width: 180,
              render: (p) => (
                <span>
                  {p.name}
                  <br />
                  {roleLabel(p.role)}
                  {p.roomIds.length ? t(" · {0}", p.roomIds.map(roomName).join(t("، "))) : ""}
                </span>
              ),
            },
            ...days.map((d) => ({
              key: `d${d}`,
              header: weekdayName(d),
              render: (p: Staff) => {
                const s = shiftsOf(p.id).find((x) => x.weekday === d);
                if (!s) return "—";
                const other = s.roomId && !p.roomIds.includes(s.roomId);
                return (
                  <span>
                    {fmtTime(s.start)}
                    <br />
                    {fmtTime(s.end)}
                    {other ? ` · ${roomName(s.roomId)}` : ""}
                  </span>
                );
              },
            })),
            {
              key: "hours",
              header: t("ساعات"),
              width: 70,
              align: "center" as const,
              render: (p: Staff) => ar(Math.round(shiftsOf(p.id).reduce((m, s) => m + shiftHours(s), 0))),
            },
            {
              key: "act",
              header: t("الاجراءات"),
              width: 80,
              align: "center" as const,
              render: (p: Staff) =>
                can("staff", "edit") ? (
                  <Button
                    variant="tertiary"
                    iconOnly
                    aria-label={t("تعديل ورديات {0}", p.name)}
                    title={t("تعديل الورديات")}
                    icon={<Edit2 variant="Linear" color="currentColor" />}
                    onClick={() => setEditing(p)}
                  />
                ) : (
                  "—"
                ),
            },
          ]}
        />
      </Section>

      <Section
        title={t("فحص نسبة المعلمات للأطفال")}
        subheading={t("اليوم: الأطفال الموجودين فعليًا. الأيام القادمة: كل الأطفال النشطين بدون إذن غياب.")}
        actions={
          <>
            <DateField label={t("التاريخ")} value={date} onChange={setDate} className={l.w200} />
            <Select label={t("الوقت")} options={timeOptions} value={time} onChange={setTime} className={l.w150} />
          </>
        }
      >
        <DataTable<(typeof checks)[number]>
          rows={checks}
          rowKey={(c) => c.r.id}
          columns={[
            { key: "room", header: t("الفصل"), render: (c) => c.r.name },
            { key: "ratio", header: t("النسبة"), render: (c) => t("١:{0}", ar(c.ratio)) },
            { key: "kids", header: t("الأطفال"), render: (c) => ar(c.kids) },
            {
              key: "duty",
              header: t("في الوردية"),
              render: (c) =>
                c.duty.length
                  ? c.duty.map((s) => state.staff.find((x) => x.id === s.staffId)?.name ?? "—").join(t("، "))
                  : t("لا أحد"),
            },
            { key: "need", header: t("المطلوب"), align: "center", render: (c) => ar(c.needed) },
            {
              key: "state",
              header: t("الحالة"),
              align: "center",
              render: (c) =>
                c.duty.length >= c.needed ? (
                  <Status tone="success">{t("مكتمل")}</Status>
                ) : (
                  <Status tone="danger">{t("ينقص {0}", ar(c.needed - c.duty.length))}</Status>
                ),
            },
            {
              key: "slots",
              header: t("أوقات النقص خلال اليوم"),
              render: (c) => (c.shortSlots.length ? ranges(c.shortSlots) : t("لا يوجد")),
            },
          ]}
        />
      </Section>

      {editing && (
        <ShiftEditor
          person={editing}
          shifts={shiftsOf(editing.id)}
          onClose={() => setEditing(null)}
          onSave={(next) => {
            for (const s of shiftsOf(editing.id)) dispatch({ type: "remove", collection: "shifts", id: s.id });
            for (const s of next) dispatch({ type: "upsert", collection: "shifts", item: s });
            setEditing(null);
            toast.success(t("تم حفظ جدول الورديات"));
          }}
        />
      )}
    </>
  );
}

/** ["07:30","08:00","10:00"] -> "٧:٣٠ ص – ٨:٣٠ ص، ١٠:٠٠ ص – ١٠:٣٠ ص" */
function ranges(slots: string[]): string {
  const add30 = (t: string) => {
    const m = Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5)) + 30;
    return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  };
  const out: [string, string][] = [];
  for (const t of slots) {
    const last = out[out.length - 1];
    if (last && last[1] === t) last[1] = add30(t);
    else out.push([t, add30(t)]);
  }
  return out.map(([a, b]) => `${fmtTime(a)} – ${fmtTime(b)}`).join(t("، "));
}

type DayPlan = { on: boolean; start: string; end: string; roomId: string };

function ShiftEditor({
  person,
  shifts,
  onClose,
  onSave,
}: {
  person: Staff;
  shifts: Shift[];
  onClose: () => void;
  onSave: (shifts: Shift[]) => void;
}) {
  const { state } = useStore();
  const { institution } = state;
  const roomChoices = state.rooms.filter((r) => r.branchId === person.branchId);
  const defaultRoom = person.roomIds[0] ?? roomChoices[0]?.id ?? "";
  const needsRoom = classroomRoles.has(person.role);
  const days = weekOrder.filter((d) => d !== 5);
  const [plan, setPlan] = useState<Record<number, DayPlan>>(() =>
    Object.fromEntries(
      days.map((d) => {
        const s = shifts.find((x) => x.weekday === d);
        return [
          d,
          s
            ? { on: true, start: s.start, end: s.end, roomId: s.roomId }
            : { on: false, start: institution.openTime, end: institution.closeTime, roomId: defaultRoom },
        ];
      }),
    ),
  );
  const set = (d: number, patch: Partial<DayPlan>) => setPlan((p) => ({ ...p, [d]: { ...p[d], ...patch } }));
  const bad = days.filter((d) => plan[d].on && plan[d].end <= plan[d].start);

  return (
    <FormDialog
      open
      wide
      title={t("ورديات {0}", person.name)}
      confirmLabel={t("حفظ الورديات")}
      confirmDisabled={bad.length > 0}
      onClose={onClose}
      onConfirm={() =>
        onSave(
          days
            .filter((d) => plan[d].on)
            .map((d) => ({
              id: `sh-${person.id}-${d}`,
              staffId: person.id,
              weekday: d,
              start: plan[d].start,
              end: plan[d].end,
              roomId: needsRoom ? plan[d].roomId : "",
            })),
        )
      }
    >
      {days.map((d) => (
        <div key={d} className={l.row}>
          <div className={sched.day}>
            <Toggle checked={plan[d].on} onChange={(on) => set(d, { on })} label={t("يعمل يوم {0}", weekdayName(d))} />
            <span className={l.metaText}>{weekdayName(d)}</span>
          </div>
          {plan[d].on && (
            <FieldRow columns={needsRoom ? 3 : 2}>
              <Select
                options={timeOptions}
                value={plan[d].start}
                onChange={(start) => set(d, { start })}
                error={bad.includes(d) ? t("وقت النهاية قبل البداية") : undefined}
              />
              <Select options={timeOptions} value={plan[d].end} onChange={(end) => set(d, { end })} />
              {needsRoom && (
                <Select
                  options={roomChoices.map((r) => ({ value: r.id, label: r.name }))}
                  value={plan[d].roomId}
                  onChange={(roomId) => set(d, { roomId })}
                />
              )}
            </FieldRow>
          )}
        </div>
      ))}
    </FormDialog>
  );
}
