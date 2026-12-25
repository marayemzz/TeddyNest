"use client";

import { ArrowRotateLeft, LoginCurve, LogoutCurve, SearchNormal1 } from "iconsax-react";
import { useState } from "react";
import { AlertItem } from "@/components/ds/AlertItem";
import { Button } from "@/components/ds/Button";
import { FormDialog } from "@/components/ds/ConfirmDialog";
import { DataTable } from "@/components/ds/DataTable";
import { InfoGrid, InfoItem } from "@/components/ds/InfoItem";
import { Section } from "@/components/ds/Section";
import { Select } from "@/components/ds/Select";
import { StatisticCard, StatisticRow } from "@/components/ds/StatisticCard";
import { Status } from "@/components/ds/Status";
import { TextArea, TextField } from "@/components/ds/TextField";
import l from "@/components/ds/layout.module.css";
import { useAccess } from "@/lib/access";
import { computeAlerts, hasAbsenceRequest } from "@/lib/alerts";
import { ar, fmtDate, fmtTime } from "@/lib/format";
import { todayIso, useStore } from "@/lib/store";
import type { AttendanceRecord, Child } from "@/lib/types";
import { childPeople, nowSlot, personLabel, relationOptions, timeOptions } from "../common/options";
import styles from "./CheckIn.module.css";

type Phase = "waiting" | "in" | "out" | "excused";

const phaseChip: Record<Phase, { label: string; tone: "default" | "success" | "cancelled" | "info" }> = {
  waiting: { label: "لم يصل", tone: "default" },
  in: { label: "في الحضانة", tone: "success" },
  out: { label: "انصرف", tone: "cancelled" },
  excused: { label: "غائب بإذن", tone: "info" },
};

const OTHER = "__other";

/**
 * Check-in / check-out for today, by room. Built from the Attendance page pattern
 * (toolbar + statistic cards + table) and the Confirmation Message frame for the two forms.
 */
export function CheckInScreen() {
  const { state, dispatch } = useStore();
  const { visibleRooms, visibleChildren, can, displayName } = useAccess();
  const today = todayIso();
  // Start on the room with the most children.
  const [room, setRoom] = useState(
    () =>
      [...visibleRooms].sort(
        (a, b) =>
          state.children.filter((c) => c.info.classId === b.id).length -
          state.children.filter((c) => c.info.classId === a.id).length,
      )[0]?.id ?? "",
  );
  const [query, setQuery] = useState("");
  const [checkingIn, setCheckingIn] = useState<Child | null>(null);
  const [checkingOut, setCheckingOut] = useState<Child | null>(null);

  const day = state.attendance[today] ?? {};
  const kids = visibleChildren().filter(
    (c) => c.status === "active" && c.info.classId === room && (!query.trim() || c.info.name.includes(query.trim())),
  );
  const phase = (c: Child): Phase => {
    const r = day[c.id];
    if (r?.departure) return "out";
    if (r?.arrival) return "in";
    if (r?.status === "excused") return "excused";
    return "waiting";
  };
  const count = (p: Phase) => kids.filter((c) => phase(c) === p).length;
  const roomObj = visibleRooms.find((r) => r.id === room);
  const alerts = computeAlerts(
    state,
    today,
    new Date().toTimeString().slice(0, 5),
    kids,
    roomObj ? [roomObj] : [],
  ).filter((a) => /^(absent|pickup|cap|ratio|allergy)-/.test(a.id));

  const earlyPickup = (c: Child) =>
    state.requests.find(
      (r) => r.childId === c.id && r.type === "early_pickup" && r.status === "approved" && r.from === today,
    );

  const canMark = can("checkin", "add");

  if (!visibleRooms.length) {
    return (
      <Section title="الوصول والانصراف">
        <p className={l.metaText}>لا توجد فصول مرتبطة بحسابك. اطلب من مدير الفرع ربطك بفصل من صفحة الموظفين.</p>
      </Section>
    );
  }

  return (
    <>
      <div className={l.toolbar}>
        <div className={l.filters}>
          <Select
            options={visibleRooms.map((r) => ({ value: r.id, label: `فصل ${r.name}` }))}
            value={room}
            onChange={setRoom}
            className={styles.roomField}
          />
          <TextField
            frameClassName={l.w328}
            placeholder="ابحث باسم الطفل"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            endIcon={<SearchNormal1 variant="Linear" color="currentColor" />}
            aria-label="بحث"
          />
        </div>
        <p className={l.metaText}>
          اليوم {fmtDate(today)} · الوصول بعد {fmtTime(state.institution.lateAfter)} يُسجل تأخير · الانصراف حتى{" "}
          {fmtTime(state.institution.closeTime)}
        </p>
      </div>

      <StatisticRow>
        <StatisticCard title="في الحضانة الآن" value={ar(count("in"))} footer={`من ${ar(kids.length)} أطفال`} />
        <StatisticCard title="لم يصل بعد" value={ar(count("waiting"))} footer="بدون إذن غياب" />
        <StatisticCard title="انصرف" value={ar(count("out"))} footer="تم التحقق من المستلم" />
        <StatisticCard title="غائب بإذن" value={ar(count("excused"))} footer="إذن مرض أو غياب معتمد" />
      </StatisticRow>

      {alerts.length > 0 && (
        <Section title="تنبيهات السلامة">
          <div className={styles.alerts}>
            {alerts.map((a) => (
              <AlertItem key={a.id} title={a.title} href={a.href} time={fmtTime(a.at.slice(11, 16))} />
            ))}
          </div>
        </Section>
      )}

      <DataTable<Child>
        rows={kids}
        rowKey={(c) => c.id}
        empty="لا يوجد أطفال في هذا الفصل"
        columns={[
          {
            key: "name",
            header: "اسم الطفل",
            render: (c) => (
              <span className={styles.nameCell}>
                {c.info.name}
                {c.health.allergies && <Status tone="warning">حساسية: {c.health.allergies}</Status>}
                {earlyPickup(c) && <Status tone="info">استلام مبكر {fmtTime(earlyPickup(c)!.time)}</Status>}
              </span>
            ),
          },
          {
            key: "phase",
            header: "الحالة",
            align: "center",
            width: 130,
            render: (c) => {
              const p = phase(c);
              return <Status tone={phaseChip[p].tone}>{phaseChip[p].label}</Status>;
            },
          },
          {
            key: "in",
            header: "الوصول",
            render: (c) => {
              const r = day[c.id];
              if (!r?.arrival) return "—";
              return (
                <span className={styles.nameCell}>
                  {fmtTime(r.arrival)} · {r.arrivedBy ?? "—"}
                  {r.status === "late" && <Status tone="warning">متأخر</Status>}
                </span>
              );
            },
          },
          {
            key: "out",
            header: "الانصراف",
            render: (c) => {
              const r = day[c.id];
              if (!r?.departure) return "—";
              return (
                <span className={styles.nameCell}>
                  {fmtTime(r.departure)} · {r.pickedUpBy}
                  {r.override && <Status tone="danger">استثناء: {r.override.by}</Status>}
                </span>
              );
            },
          },
          {
            key: "actions",
            header: "الاجراءات",
            align: "center",
            width: 190,
            render: (c) => {
              if (!canMark) return "—";
              const p = phase(c);
              if (p === "in")
                return (
                  <Button
                    size="medium"
                    icon={<LogoutCurve variant="Linear" color="currentColor" />}
                    onClick={() => setCheckingOut(c)}
                  >
                    تسجيل انصراف
                  </Button>
                );
              if (p === "out")
                return (
                  <Button
                    size="medium"
                    variant="tertiary"
                    icon={<ArrowRotateLeft variant="Linear" color="currentColor" />}
                    onClick={() => dispatch({ type: "undoCheckOut", date: today, childId: c.id })}
                  >
                    تراجع عن الانصراف
                  </Button>
                );
              return (
                <Button
                  size="medium"
                  variant="secondary"
                  icon={<LoginCurve variant="Linear" color="currentColor" />}
                  onClick={() => setCheckingIn(c)}
                >
                  تسجيل وصول
                </Button>
              );
            },
          },
        ]}
      />

      <CheckInDialog
        key={`in-${checkingIn?.id}`}
        child={checkingIn}
        excused={checkingIn ? hasAbsenceRequest(state, checkingIn.id, today) : false}
        lateAfter={state.institution.lateAfter}
        onClose={() => setCheckingIn(null)}
        onSave={(time, arrivedBy) => {
          if (!checkingIn) return;
          dispatch({
            type: "checkIn",
            date: today,
            childId: checkingIn.id,
            time,
            arrivedBy,
            late: time > state.institution.lateAfter,
          });
          setCheckingIn(null);
        }}
      />

      <CheckOutDialog
        key={`out-${checkingOut?.id}`}
        child={checkingOut}
        record={checkingOut ? day[checkingOut.id] : undefined}
        canApprove={can("checkin", "approve")}
        me={displayName}
        managers={state.staff
          .filter((s) => s.active && (s.role === "owner" || s.role === "branch_manager"))
          .map((s) => s.name)}
        onClose={() => setCheckingOut(null)}
        onSave={(time, pickedUpBy, override) => {
          if (!checkingOut) return;
          dispatch({ type: "checkOut", date: today, childId: checkingOut.id, time, pickedUpBy, override });
          setCheckingOut(null);
        }}
      />
    </>
  );
}

function CheckInDialog({
  child,
  excused,
  lateAfter,
  onClose,
  onSave,
}: {
  child: Child | null;
  excused: boolean;
  lateAfter: string;
  onClose: () => void;
  onSave: (time: string, arrivedBy: string) => void;
}) {
  const [time, setTime] = useState(nowSlot);
  const [by, setBy] = useState("");
  const people = child ? childPeople(child) : [];
  const chosen = people.find((p) => p.id === by) ?? people[0];

  return (
    <FormDialog
      open={!!child}
      title={child ? `تسجيل وصول ${child.info.name}` : ""}
      confirmLabel="تسجيل الوصول"
      onClose={onClose}
      onConfirm={() => chosen && onSave(time, personLabel(chosen))}
      confirmDisabled={!chosen}
    >
      <Select label="وقت الوصول" required options={timeOptions} value={time} onChange={setTime} />
      <Select
        label="أحضره"
        required
        options={people.map((p) => ({ value: p.id, label: personLabel(p) }))}
        value={chosen?.id ?? ""}
        onChange={setBy}
      />
      {time > lateAfter && <Status tone="warning">سيُسجل وصول متأخر (بعد {fmtTime(lateAfter)})</Status>}
      {excused && <Status tone="info">يوجد إذن غياب لهذا اليوم، وسيُلغى بتسجيل الوصول</Status>}
    </FormDialog>
  );
}

function CheckOutDialog({
  child,
  record,
  canApprove,
  me,
  managers,
  onClose,
  onSave,
}: {
  child: Child | null;
  record?: AttendanceRecord;
  canApprove: boolean;
  me: string;
  managers: string[];
  onClose: () => void;
  onSave: (time: string, pickedUpBy: string, override?: AttendanceRecord["override"]) => void;
}) {
  const [time, setTime] = useState(nowSlot);
  const [who, setWho] = useState("");
  const [other, setOther] = useState({ name: "", relation: "", nationalId: "" });
  const [manager, setManager] = useState("");
  const [reason, setReason] = useState("");
  const [tried, setTried] = useState(false);

  const people = child ? childPeople(child, true) : [];
  const blocked = child?.guardians.filter((g) => g.noPickup) ?? [];
  const person = people.find((p) => p.id === who);
  const isOther = who === OTHER;
  const approver = canApprove ? me : manager;

  const errors = {
    who: !who ? "اختر الشخص الذي يستلم الطفل" : undefined,
    name: isOther && !other.name.trim() ? "هذا الحقل مطلوب" : undefined,
    nationalId: isOther && other.nationalId.trim().length !== 14 ? "الرقم القومي ١٤ رقمًا" : undefined,
    manager: isOther && !approver ? "يتطلب اعتماد مدير الفرع" : undefined,
    reason: isOther && !reason.trim() ? "اكتب سبب الاستثناء" : undefined,
    time: record?.arrival && time < record.arrival ? "وقت الانصراف قبل وقت الوصول" : undefined,
  };
  const valid = !Object.values(errors).some(Boolean);

  const confirm = () => {
    setTried(true);
    if (!valid) return;
    if (isOther) {
      onSave(time, `${other.relation || "شخص آخر"} – ${other.name}`, {
        by: approver,
        reason,
        personId: other.nationalId,
      });
    } else if (person) {
      onSave(time, personLabel(person));
    }
  };

  const err = (k: keyof typeof errors) => (tried ? errors[k] : undefined);

  return (
    <FormDialog
      open={!!child}
      wide
      title={child ? `تسجيل انصراف ${child.info.name}` : ""}
      confirmLabel={isOther ? "اعتماد الاستثناء والانصراف" : "تأكيد الاستلام"}
      onClose={onClose}
      onConfirm={confirm}
    >
      <Select label="وقت الانصراف" required options={timeOptions} value={time} onChange={setTime} error={err("time")} />
      <Select
        label="المستلِم"
        required
        placeholder="اختر من الأشخاص المصرح لهم"
        options={[
          ...people.map((p) => ({ value: p.id, label: personLabel(p) })),
          { value: OTHER, label: "شخص غير مدرج في القائمة (يتطلب اعتماد)" },
        ]}
        value={who}
        onChange={setWho}
        error={err("who")}
      />
      {blocked.length > 0 && (
        <Status tone="danger">
          غير مسموح بالاستلام: {blocked.map((g) => personLabel(g)).join("، ")}
          {child?.custodyNotes ? ` – ${child.custodyNotes}` : ""}
        </Status>
      )}
      {person && (
        <InfoGrid columns={2}>
          <InfoItem label="رقم الهاتف">{person.phone || "—"}</InfoItem>
          <InfoItem label="الرقم القومي (طابقه مع البطاقة)">
            {person.nationalId ? ar(person.nationalId) : "غير مسجل – اطلب البطاقة وسجلها في ملف الطفل"}
          </InfoItem>
        </InfoGrid>
      )}
      {isOther && (
        <>
          <Status tone="warning">هذا الشخص غير مسجل في ملف الطفل. اتصل بولي الأمر قبل التسليم.</Status>
          <div className={styles.twoCols}>
            <TextField
              label="اسم المستلِم"
              required
              value={other.name}
              error={err("name")}
              onChange={(e) => setOther((o) => ({ ...o, name: e.target.value }))}
            />
            <Select
              label="صلة القرابة"
              options={relationOptions}
              value={other.relation}
              onChange={(v) => setOther((o) => ({ ...o, relation: v }))}
            />
            <TextField
              label="الرقم القومي"
              required
              dir="ltr"
              maxLength={14}
              value={other.nationalId}
              error={err("nationalId")}
              onChange={(e) => setOther((o) => ({ ...o, nationalId: e.target.value.replace(/\D/g, "") }))}
            />
            {canApprove ? (
              <TextField label="يعتمده" value={me} disabled />
            ) : (
              <Select
                label="مدير الفرع المعتمد"
                required
                options={managers.map((m) => ({ value: m, label: m }))}
                value={manager}
                onChange={setManager}
                error={err("manager")}
              />
            )}
          </div>
          <TextArea
            label="سبب الاستثناء"
            required
            value={reason}
            error={err("reason")}
            onChange={(e) => setReason(e.target.value)}
          />
        </>
      )}
    </FormDialog>
  );
}
