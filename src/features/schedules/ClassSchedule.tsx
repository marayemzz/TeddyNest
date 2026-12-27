"use client";

import { t } from "@/lib/i18n";

import { Add, Notification, TickCircle } from "iconsax-react";
import { useState } from "react";
import { Button } from "@/components/ds/Button";
import { ConfirmDialog, FormDialog } from "@/components/ds/ConfirmDialog";
import { DataTable } from "@/components/ds/DataTable";
import { DateField } from "@/components/ds/DateField";
import { ItemActions } from "@/components/ds/ItemActions";
import { Section, FieldRow } from "@/components/ds/Section";
import { Select } from "@/components/ds/Select";
import { Status, type StatusTone } from "@/components/ds/Status";
import { TextArea, TextField } from "@/components/ds/TextField";
import l from "@/components/ds/layout.module.css";
import { fmtDayDate, fmtTime } from "@/lib/format";
import { useAccess } from "@/lib/access";
import { weekdayName, weekdayOf } from "@/lib/schedule";
import { newId, nowIso, todayIso, useStore } from "@/lib/store";
import type { ActivityKind, ScheduleSlot } from "@/lib/types";
import { timeOptions } from "../common/options";
import { workDays } from "@/lib/seed";
import styles from "./ClassSchedule.module.css";
import { useToast } from "@/components/ds/Toast";

export const activityKinds: Record<ActivityKind, { label: () => string; tone: StatusTone }> = {
  arrival: { label: () => t("استقبال"), tone: "default" },
  meal: { label: () => t("وجبة"), tone: "warning" },
  learning: { label: () => t("تعليمي"), tone: "info" },
  outdoor: { label: () => t("لعب خارجي"), tone: "success" },
  art: { label: () => t("فن ونشاط"), tone: "pending" },
  nap: { label: () => t("قيلولة"), tone: "cancelled" },
  story: { label: () => t("قصة"), tone: "default" },
  departure: { label: () => t("انصراف"), tone: "default" },
};

const kindOptions = () =>
  (Object.keys(activityKinds) as ActivityKind[]).map((k) => ({ value: k, label: activityKinds[k].label() }));

/**
 * Class timetables. Daily: one class on one date, in time order.
 * Weekly: one class, time blocks down the side and the school days across.
 * Staff with edit rights can add, change and remove blocks; changes are flagged
 * until they notify the class's parents (an announcement to that class).
 */
export function ClassSchedule({ mode }: { mode: "daily" | "weekly" }) {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const { visibleRooms, can, displayName, session } = useAccess();
  const [roomId, setRoomId] = useState(() => visibleRooms[0]?.id ?? "");
  // Friday is the day off: open on the next school day.
  const [date, setDate] = useState(() => {
    const d = new Date(`${todayIso()}T12:00:00`);
    if (d.getDay() === 5) d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [editing, setEditing] = useState<ScheduleSlot | null>(null);
  const [removing, setRemoving] = useState<ScheduleSlot | null>(null);
  const [notifying, setNotifying] = useState(false);
  const editable = can("schedules", "edit") && session.role !== "parent";
  const room = visibleRooms.find((r) => r.id === roomId);
  const slots = state.scheduleSlots.filter((s) => s.roomId === roomId);
  const changed = state.scheduleChanged.includes(roomId);
  const roomOptions = visibleRooms.map((r) => ({ value: r.id, label: t("فصل {0}", r.name) }));

  const newSlot = (weekday: number): ScheduleSlot => ({
    id: newId("sl"),
    roomId,
    weekday,
    start: "09:00",
    end: "09:45",
    activity: "",
    kind: "learning",
  });

  const toolbar = (
    <div className={l.toolbar}>
      <div className={l.filters}>
        <Select options={roomOptions} value={roomId} onChange={setRoomId} className={l.w200} />
        {mode === "daily" && <DateField value={date} onChange={setDate} className={l.w200} />}
      </div>
      {editable && (
        <div className={l.group}>
          <Button
            variant="secondary"
            icon={<Add variant="Linear" color="currentColor" />}
            onClick={() => setEditing(newSlot(mode === "daily" ? weekdayOf(date) : workDays[0]))}
          >
            {t("إضافة نشاط")}
          </Button>
          <Button
            variant={changed ? "confirm" : "secondary"}
            icon={<Notification variant="Linear" color="currentColor" />}
            disabled={!changed}
            onClick={() => setNotifying(true)}
          >
            {changed ? t("إبلاغ أولياء الأمور بالتعديلات") : t("أولياء الأمور على علم بآخر جدول")}
          </Button>
        </div>
      )}
    </div>
  );

  const actions = (s: ScheduleSlot) =>
    editable ? <ItemActions onEdit={() => setEditing(s)} onDelete={() => setRemoving(s)} /> : null;

  let body;
  if (mode === "daily") {
    const day = weekdayOf(date);
    const rows = slots.filter((s) => s.weekday === day).sort((a, b) => a.start.localeCompare(b.start));
    body = (
      <Section title={t("جدول يوم {0}", fmtDayDate(date))} subheading={room ? t("فصل {0}", room.name) : undefined}>
        <DataTable<ScheduleSlot>
          rows={rows}
          rowKey={(s) => s.id}
          pageSize={20}
          empty={t("لا توجد أنشطة في هذا اليوم. الجمعة إجازة أسبوعية.")}
          columns={[
            {
              key: "time",
              header: t("الوقت"),
              width: 180,
              render: (s) => t("{0} – {1}", fmtTime(s.start), fmtTime(s.end)),
            },
            { key: "activity", header: t("النشاط"), render: (s) => s.activity },
            {
              key: "kind",
              header: t("النوع"),
              align: "center",
              width: 150,
              render: (s) => <Status tone={activityKinds[s.kind].tone}>{activityKinds[s.kind].label()}</Status>,
            },
            { key: "notes", header: t("ملاحظات"), render: (s) => s.notes || "—" },
            ...(editable
              ? [{ key: "actions", header: t("الاجراءات"), align: "center" as const, width: 120, render: actions }]
              : []),
          ]}
        />
      </Section>
    );
  } else {
    const times = [...new Set(slots.map((s) => `${s.start}|${s.end}`))].sort();
    body = (
      <Section title={t("الجدول الأسبوعي")} subheading={room ? t("فصل {0}", room.name) : undefined}>
        <DataTable<string>
          rows={times}
          rowKey={(k) => k}
          pageSize={30}
          empty={t("لا يوجد جدول لهذا الفصل بعد")}
          columns={[
            {
              key: "time",
              header: t("الوقت"),
              width: 130,
              wrap: true,
              render: (k) => t("{0} – {1}", fmtTime(k.slice(0, 5)), fmtTime(k.slice(6))),
            },
            ...workDays.map((d) => ({
              key: `d${d}`,
              header: weekdayName(d),
              wrap: true,
              render: (k: string) => {
                const s = slots.find((x) => x.weekday === d && `${x.start}|${x.end}` === k);
                if (!s) return "—";
                return editable ? (
                  <button type="button" className={styles.cell} onClick={() => setEditing(s)} title={t("تعديل النشاط")}>
                    {s.activity}
                  </button>
                ) : (
                  <span title={s.activity}>{s.activity}</span>
                );
              },
            })),
          ]}
        />
      </Section>
    );
  }

  return (
    <>
      {toolbar}
      {body}

      {editing && (
        <SlotDialog
          slot={editing}
          isNew={!state.scheduleSlots.some((s) => s.id === editing.id)}
          onClose={() => setEditing(null)}
          onSave={(item) => {
            dispatch({ type: "upsert", collection: "scheduleSlots", item });
            setEditing(null);
            toast.success(t("تم حفظ النشاط"), { message: t("لا تنسَ إبلاغ أولياء الأمور بالتحديث.") });
          }}
        />
      )}

      <ConfirmDialog
        open={!!removing}
        title={t("حذف النشاط")}
        message={t("هل تريد حذف «{0}» من جدول يوم {1}؟", removing?.activity ?? "", weekdayName(removing?.weekday ?? 0))}
        confirmLabel={t("حذف")}
        tone="danger"
        onConfirm={() => {
          if (removing) {
            dispatch({ type: "remove", collection: "scheduleSlots", id: removing.id });
            toast.warning(t("تم حذف النشاط"));
          }
          setRemoving(null);
        }}
        onClose={() => setRemoving(null)}
      />

      {notifying && room && (
        <NotifyDialog
          roomName={room.name}
          onClose={() => setNotifying(false)}
          onSend={(title, bodyText) => {
            dispatch({
              type: "notifySchedule",
              roomId,
              announcement: {
                id: newId("an"),
                title,
                body: bodyText,
                audience: { kind: "room", id: roomId },
                at: nowIso(),
                by: displayName,
                readBy: [],
              },
            });
            setNotifying(false);
            toast.info(t("تم إبلاغ أولياء أمور الفصل بالتحديث"));
          }}
        />
      )}
    </>
  );
}

function SlotDialog({
  slot,
  isNew,
  onSave,
  onClose,
}: {
  slot: ScheduleSlot;
  isNew: boolean;
  onSave: (s: ScheduleSlot) => void;
  onClose: () => void;
}) {
  const [s, setS] = useState(slot);
  const set = (patch: Partial<ScheduleSlot>) => setS((x) => ({ ...x, ...patch }));
  const bad = s.end <= s.start;
  return (
    <FormDialog
      open
      wide
      title={isNew ? t("إضافة نشاط للجدول") : t("تعديل النشاط")}
      confirmLabel={t("حفظ")}
      tone="success"
      confirmDisabled={!s.activity.trim() || bad}
      onConfirm={() => onSave({ ...s, activity: s.activity.trim() })}
      onClose={onClose}
    >
      <TextField label={t("النشاط")} required value={s.activity} onChange={(e) => set({ activity: e.target.value })} />
      <FieldRow columns={2}>
        <Select
          label={t("اليوم")}
          required
          options={workDays.map((d) => ({ value: String(d), label: weekdayName(d) }))}
          value={String(s.weekday)}
          onChange={(v) => set({ weekday: Number(v) })}
        />
        <Select
          label={t("النوع")}
          required
          options={kindOptions()}
          value={s.kind}
          onChange={(v) => set({ kind: v as ActivityKind })}
        />
      </FieldRow>
      <FieldRow columns={2}>
        <Select
          label={t("من")}
          required
          options={timeOptions}
          value={s.start}
          onChange={(start) => set({ start })}
          error={bad ? t("وقت النهاية قبل البداية") : undefined}
        />
        <Select label={t("إلى")} required options={timeOptions} value={s.end} onChange={(end) => set({ end })} />
      </FieldRow>
      <TextArea
        label={t("ملاحظات لأولياء الأمور")}
        value={s.notes ?? ""}
        onChange={(e) => set({ notes: e.target.value })}
        maxLength={200}
        showCounter
      />
    </FormDialog>
  );
}

function NotifyDialog({
  roomName,
  onSend,
  onClose,
}: {
  roomName: string;
  onSend: (title: string, body: string) => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(t("تحديث جدول فصل {0}", roomName));
  const [body, setBody] = useState(
    t("تم تحديث الجدول الأسبوعي لفصل {0}. يمكنكم الاطلاع عليه من صفحة الجداول في تطبيق أولياء الأمور.", roomName),
  );
  return (
    <FormDialog
      open
      title={t("إبلاغ أولياء الأمور")}
      confirmLabel={t("إرسال الإعلان")}
      tone="confirm"
      confirmDisabled={!title.trim() || !body.trim()}
      onConfirm={() => onSend(title.trim(), body.trim())}
      onClose={onClose}
    >
      <TextField label={t("عنوان الإعلان")} required value={title} onChange={(e) => setTitle(e.target.value)} />
      <TextArea
        label={t("نص الإعلان")}
        required
        value={body}
        onChange={(e) => setBody(e.target.value)}
        maxLength={400}
        showCounter
      />
      <p className={l.metaText}>
        <TickCircle variant="Linear" color="currentColor" size={16} /> {t("يصل لأولياء أمور فصل {0} فقط", roomName)}
      </p>
    </FormDialog>
  );
}
