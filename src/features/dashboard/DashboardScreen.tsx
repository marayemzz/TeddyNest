"use client";

import { ArrowDown2, ArrowLeft2 } from "iconsax-react";
import { useMemo, useState } from "react";
import { AlertItem } from "@/components/ds/AlertItem";
import { Breadcrumb } from "@/components/ds/Breadcrumb";
import { Button, ButtonLink } from "@/components/ds/Button";
import { DataTable } from "@/components/ds/DataTable";
import { LineChart } from "@/components/ds/LineChart";
import { Section } from "@/components/ds/Section";
import { Select } from "@/components/ds/Select";
import { StatisticCard, StatisticRow } from "@/components/ds/StatisticCard";
import { Status } from "@/components/ds/Status";
import { DateField } from "@/components/ds/DateField";
import l from "@/components/ds/layout.module.css";
import { ageLabel, applicationStatus, ar, fmtDate, fmtTime, months } from "@/lib/format";
import { monthlyAttendance } from "@/lib/seed";
import { useAccess, useLookups } from "@/lib/access";
import { computeAlerts } from "@/lib/alerts";
import { todayIso, useStore } from "@/lib/store";
import type { Application } from "@/lib/types";
import { yearOptions } from "../common/options";
import styles from "./Dashboard.module.css";

/** Figma: Dashboard – Home (7019:99239). */
export function DashboardScreen() {
  const { state } = useStore();
  const { roomFilterOptions, branchFilterOptions, roomName } = useLookups();
  const { visibleChildren, visibleRooms, can } = useAccess();
  const [date, setDate] = useState(todayIso());
  const [klass, setKlass] = useState("all");
  const [branch, setBranch] = useState("all");
  const [year, setYear] = useState("2026");
  const [applied, setApplied] = useState({ date, klass, branch });
  const [updatedAt, setUpdatedAt] = useState(() => new Date().toTimeString().slice(0, 5));

  const stats = useMemo(() => {
    const kids = visibleChildren().filter(
      (c) =>
        c.status === "active" &&
        (applied.klass === "all" || c.info.classId === applied.klass) &&
        (applied.branch === "all" || c.branch === applied.branch),
    );
    const day = state.attendance[applied.date] ?? {};
    const present = kids.filter((c) => ["present", "late"].includes(day[c.id]?.status ?? "")).length;
    const classCount = new Set(kids.map((c) => c.info.classId)).size;
    const newApps = state.applications.filter((a) => a.status === "review" || a.status === "missing_docs");
    const waitingVisit = newApps.filter((a) => a.visit.requested).length;
    const pending = state.requests.filter((r) => r.status === "review");
    return {
      enrolled: kids.length,
      classCount,
      present,
      rate: kids.length ? Math.round((present / kids.length) * 100) : 0,
      newApps: newApps.length,
      waitingVisit,
      pending: pending.length,
    };
  }, [state, applied, visibleChildren]);

  const alerts = computeAlerts(state, todayIso(), updatedAt, visibleChildren(), visibleRooms, (a) => can(a));

  const latest = state.applications.slice(0, 3);

  return (
    <>
      <Breadcrumb items={[{ label: "الرئيسية", href: "/" }, { label: "لوحة التحكم" }]} />

      <div className={l.toolbar}>
        <div className={l.filters}>
          <DateField label="التاريخ" required value={date} onChange={setDate} className={l.w150} />
          <Select label="الفصل" options={roomFilterOptions} value={klass} onChange={setKlass} className={l.w150} />
          <Select label="الفرع" options={branchFilterOptions} value={branch} onChange={setBranch} className={l.w150} />
          <Select label="العام الدراسي" options={yearOptions} value={year} onChange={setYear} className={l.w150} />
        </div>
        <div className={l.group}>
          <Button variant="secondary" onClick={() => setApplied({ date, klass, branch })} className={styles.apply}>
            تطبيق
          </Button>
          <Button
            variant="tertiary"
            onClick={() => {
              const t = todayIso();
              setDate(t);
              setKlass("all");
              setBranch("all");
              setApplied({ date: t, klass: "all", branch: "all" });
            }}
          >
            إعادة تعيين
          </Button>
        </div>
      </div>

      <div className={l.meta}>
        <p className={l.metaText}>
          آخر تحديث: اليوم الساعة {fmtTime(updatedAt)}
          <button
            type="button"
            className={l.metaLink}
            onClick={() => setUpdatedAt(new Date().toTimeString().slice(0, 5))}
          >
            إعادة تحديث
          </button>
        </p>
        <Button variant="elevated" icon={<ArrowDown2 variant="Linear" color="currentColor" />} iconPosition="end">
          تصدير
        </Button>
      </div>

      <StatisticRow>
        <StatisticCard
          title="الأطفال المسجلين"
          value={ar(stats.enrolled)}
          footer={stats.classCount === 1 ? "في فصل واحد" : `في ${ar(stats.classCount)} فصول`}
        />
        <StatisticCard title="الحضور اليوم" value={ar(stats.present)} footer={`${ar(stats.rate)}٪ من الأطفال`} />
        <StatisticCard
          title="طلبات التحاق جديدة"
          value={ar(stats.newApps)}
          footer={`${ar(stats.waitingVisit)} بانتظار الزيارة`}
        />
        <StatisticCard title="طلبات معلقة" value={ar(stats.pending)} footer="غياب واستلام مبكر" />
      </StatisticRow>

      <div className={l.row}>
        <Section
          className={styles.card}
          title="معدل الحضور الشهري"
          actions={
            <Select
              options={[{ value: "monthly", label: "شهري" }]}
              value="monthly"
              onChange={() => {}}
              className={l.w150}
            />
          }
        >
          <LineChart points={monthlyAttendance} labels={months} ariaLabel="معدل الحضور الشهري" />
        </Section>
        <Section
          className={styles.card}
          title="تنبيهات اليوم"
          actions={
            <ButtonLink
              href="/checkin"
              variant="tertiary"
              icon={<ArrowLeft2 variant="Linear" color="currentColor" />}
              iconPosition="end"
            >
              الوصول والانصراف
            </ButtonLink>
          }
        >
          <div className={styles.alerts}>
            {alerts.length === 0 && <p className={l.metaText}>لا توجد تنبيهات اليوم</p>}
            {alerts.map((a) => (
              <AlertItem
                key={a.id}
                title={a.title}
                href={a.href}
                time={`${fmtDate(a.at)} – ${fmtTime(a.at.slice(11, 16))}`}
              />
            ))}
          </div>
        </Section>
      </div>

      {can("admissions") && (
        <Section
          title="أحدث طلبات الالتحاق"
          actions={
            <ButtonLink
              href="/admissions/applications"
              variant="tertiary"
              icon={<ArrowLeft2 variant="Linear" color="currentColor" />}
              iconPosition="end"
            >
              عرض الكل
            </ButtonLink>
          }
        >
          <DataTable<Application>
            rows={latest}
            rowKey={(a) => a.id}
            columns={[
              { key: "num", header: "رقم الطلب", render: (a) => a.number },
              { key: "name", header: "اسم الطفل", render: (a) => a.child.name },
              { key: "age", header: "العمر", render: (a) => ageLabel(a.child.birthDate) },
              { key: "class", header: "الفصل المطلوب", render: (a) => roomName(a.child.classId) },
              { key: "guardian", header: "ولي الأمر", render: (a) => a.guardian.name.split(" ").slice(0, 2).join(" ") },
              {
                key: "visit",
                header: "موعد الزيارة",
                render: (a) => (a.visit.requested ? fmtDate(a.visit.date) : "—"),
              },
              {
                key: "status",
                header: "حالة الطلب",
                align: "center",
                render: (a) => (
                  <Status tone={applicationStatus[a.status].tone}>{applicationStatus[a.status].label}</Status>
                ),
              },
              { key: "date", header: "تاريخ التقديم", render: (a) => fmtDate(a.submittedAt) },
            ]}
          />
        </Section>
      )}
    </>
  );
}
