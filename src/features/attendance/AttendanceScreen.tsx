"use client";

import { t } from "@/lib/i18n";

import { Export, TickCircle, TickSquare } from "iconsax-react";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ds/Button";
import { DataTable } from "@/components/ds/DataTable";
import { DateField } from "@/components/ds/DateField";
import { Select } from "@/components/ds/Select";
import { StatisticCard, StatisticRow } from "@/components/ds/StatisticCard";
import { Status } from "@/components/ds/Status";
import l from "@/components/ds/layout.module.css";
import { ar, attendanceStatus, fmtDate, fmtTime } from "@/lib/format";
import { useAccess } from "@/lib/access";
import { todayIso, useStore } from "@/lib/store";
import type { AttendanceRecord, AttendanceStatus, Child } from "@/lib/types";
import { downloadCsv } from "../common/csv";
import styles from "./Attendance.module.css";
import { PermissionDialog } from "./PermissionDialog";
import { useToast } from "@/components/ds/Toast";

const statusOptions = (Object.keys(attendanceStatus) as AttendanceStatus[]).map((k) => ({
  value: k,
  get label() {
    return attendanceStatus[k].label;
  },
}));

const nowHHMM = () => new Date().toTimeString().slice(0, 5);

/** Figma: Attendance – Daily Class Attendance (7030:101304). Bulk marking by class. */
export function AttendanceScreen() {
  const { state, dispatch, hydrated } = useStore();
  const toast = useToast();
  const { visibleRooms: classes, visibleChildren, can } = useAccess();
  const classOptions = classes.map((c) => ({ value: c.id, label: t("فصل {0}", c.name) }));
  const [date, setDate] = useState(todayIso());
  const [klass, setKlass] = useState(() => classes.find((c) => c.id === "butterflies")?.id ?? classes[0]?.id ?? "");
  const saved = state.attendance[date];
  const [draft, setDraft] = useState<Record<string, AttendanceRecord>>({});
  const [dirty, setDirty] = useState(false);
  const [permissionFor, setPermissionFor] = useState<Child | null>(null);

  // Load the saved day when the date changes or the store finishes loading.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset the draft from saved data
    setDraft(saved ?? {});
    setDirty(false);
  }, [saved, date, hydrated]);

  const kids = useMemo(
    () => visibleChildren().filter((c) => c.status === "active" && c.info.classId === klass),
    [visibleChildren, klass],
  );
  const editable = can("attendance", "add") || can("attendance", "edit");
  const rec = (c: Child): AttendanceRecord | undefined => draft[c.id];

  const setStatus = (c: Child, status: AttendanceStatus) => {
    // Absent with permission needs the permission itself: open its dialog first.
    if (status === "excused" && !draft[c.id]?.requestId) {
      setPermissionFor(c);
      return;
    }
    setDraft((d) => {
      const prev = d[c.id];
      const arrival = status === "present" || status === "late" ? (prev?.arrival ?? nowHHMM()) : undefined;
      return { ...d, [c.id]: { ...prev, status, arrival } };
    });
    setDirty(true);
  };

  const allPresent = () => {
    setDraft((d) => {
      const next = { ...d };
      for (const c of kids) if (!next[c.id]) next[c.id] = { status: "present", arrival: nowHHMM() };
      return next;
    });
    setDirty(true);
  };

  const save = () => {
    dispatch({ type: "replaceAttendanceDay", date, day: draft });
    toast.success(t("تم حفظ الحضور"));
    setDirty(false);
  };

  const count = (s: AttendanceStatus) => kids.filter((c) => rec(c)?.status === s).length;
  const klassName = classes.find((k) => k.id === klass)?.name ?? "";

  const exportCsv = () =>
    downloadCsv(
      `attendance-${date}.csv`,
      [t("اسم الطفل"), t("حالة الحضور"), t("وقت الوصول"), t("أحضره"), t("وقت الانصراف"), t("استلمه"), t("ملاحظات")],
      kids.map((c) => {
        const r = rec(c);
        return [
          c.info.name,
          r ? attendanceStatus[r.status].label : t("لم يسجل"),
          r?.arrival ?? "",
          r?.arrivedBy ?? "",
          r?.departure ?? "",
          r?.pickedUpBy ?? "",
          r?.note ?? "",
        ];
      }),
    );

  return (
    <>
      <div className={l.toolbar}>
        <div className={l.filters}>
          <Select options={classOptions} value={klass} onChange={setKlass} className={styles.classField} />
          <DateField value={date} onChange={setDate} className={l.w200} />
        </div>
        <div className={l.group}>
          <Button variant="secondary" icon={<Export variant="Linear" color="currentColor" />} onClick={exportCsv}>
            {t("تصدير")}
          </Button>
          {editable && (
            <>
              <Button
                variant="secondary"
                icon={<TickSquare variant="Linear" color="currentColor" />}
                onClick={allPresent}
              >
                {t("تسجيل الكل حاضر")}
              </Button>
              <Button icon={<TickCircle variant="Linear" color="currentColor" />} onClick={save} disabled={!dirty}>
                {dirty ? t("حفظ الحضور") : t("تم الحفظ")}
              </Button>
            </>
          )}
        </div>
      </div>

      <StatisticRow>
        <StatisticCard
          title={t("حاضر")}
          value={ar(count("present") + count("late"))}
          footer={t("من {0} أطفال · فصل {1}", ar(kids.length), klassName)}
        />
        <StatisticCard title={t("غائب")} value={ar(count("absent"))} footer={t("بدون إذن")} />
        <StatisticCard title={t("غائب بإذن")} value={ar(count("excused"))} footer={t("إذن مرض أو غياب")} />
        <StatisticCard
          title={t("متأخر")}
          value={ar(count("late"))}
          footer={t("وصول بعد {0}", fmtTime(state.institution.lateAfter))}
        />
      </StatisticRow>

      <DataTable<Child>
        rows={kids}
        rowKey={(c) => c.id}
        empty={t("لا يوجد أطفال في فصل {0} يوم {1}", klassName, fmtDate(date))}
        columns={[
          { key: "arrival", header: t("وقت الوصول"), width: 122, render: (c) => fmtTime(rec(c)?.arrival) },
          { key: "name", header: t("اسم الطفل"), render: (c) => c.info.name },
          {
            key: "note",
            header: t("أحضره / ملاحظات"),
            render: (c) => rec(c)?.arrivedBy ?? rec(c)?.note ?? "—",
          },
          { key: "departure", header: t("وقت الانصراف"), width: 122, render: (c) => fmtTime(rec(c)?.departure) },
          { key: "pickup", header: t("استلمه"), render: (c) => rec(c)?.pickedUpBy ?? "—" },
          {
            key: "status",
            header: t("حالة الحضور"),
            align: "center",
            render: (c) => {
              const r = rec(c);
              return r ? (
                <Status tone={attendanceStatus[r.status].tone}>{attendanceStatus[r.status].label}</Status>
              ) : (
                <Status tone="default">{t("لم يسجل")}</Status>
              );
            },
          },
          {
            key: "actions",
            header: t("الاجراءات"),
            align: "center",
            render: (c) => (
              <Select
                disabled={!editable}
                options={statusOptions}
                value={rec(c)?.status ?? ""}
                placeholder={t("تسجيل")}
                onChange={(v) => setStatus(c, v as AttendanceStatus)}
                className={styles.rowSelect}
              />
            ),
          },
        ]}
      />

      <PermissionDialog
        key={permissionFor?.id ?? "none"}
        child={permissionFor}
        date={date}
        onClose={() => setPermissionFor(null)}
        onSaved={(req) => {
          const c = permissionFor;
          setPermissionFor(null);
          if (!c) return;
          setDraft((d) => ({
            ...d,
            [c.id]: {
              status: "excused",
              note: t("{0}: {1}", req.type === "sick" ? t("إذن مرض") : t("إذن غياب"), req.reason),
              requestId: req.id,
            },
          }));
          setDirty(true);
          toast.info(t("تم حفظ إذن الغياب"), { message: t("اضغط حفظ الحضور لتسجيل اليوم.") });
        }}
      />
    </>
  );
}
