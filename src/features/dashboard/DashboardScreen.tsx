"use client";

import { t } from "@/lib/i18n";

import { ArrowDown2, ArrowLeft2, Refresh2, TickCircle } from "iconsax-react";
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
import { ageLabel, applicationStatus, ar, fmtDate, fmtTime, monthNames } from "@/lib/format";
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
  const [period, setPeriod] = useState<"monthly" | "weekly">("monthly");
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

  // Weekly attendance rate for the last 8 weeks, from the attendance book.
  const weekly = useMemo(() => {
    const ids = new Set(visibleChildren().map((c) => c.id));
    const end = new Date(`${applied.date}T12:00:00`);
    const points: number[] = [];
    const labels: string[] = [];
    for (let w = 7; w >= 0; w--) {
      let present = 0;
      let total = 0;
      const first = new Date(end);
      first.setDate(end.getDate() - w * 7 - 6);
      for (let d = 0; d < 7; d++) {
        const day = new Date(first);
        day.setDate(first.getDate() + d);
        const iso = day.toISOString().slice(0, 10);
        for (const [id, rec] of Object.entries(state.attendance[iso] ?? {})) {
          if (!ids.has(id)) continue;
          total++;
          if (rec.status === "present" || rec.status === "late") present++;
        }
      }
      points.push(total ? Math.round((present / total) * 100) : 0);
      labels.push(fmtDate(first.toISOString().slice(0, 10)).slice(0, 5));
    }
    return { points, labels };
  }, [state.attendance, applied.date, visibleChildren]);

  const alerts = computeAlerts(state, todayIso(), updatedAt, visibleChildren(), visibleRooms, (a) => can(a));

  const latest = state.applications.slice(0, 3);

  return (
    <>
      <Breadcrumb items={[{ label: t("الرئيسية"), href: "/" }, { label: t("لوحة التحكم") }]} />

      <div className={l.toolbar}>
        <div className={l.filters}>
          <DateField label={t("التاريخ")} required value={date} onChange={setDate} className={l.w200} />
          <Select label={t("الفصل")} options={roomFilterOptions} value={klass} onChange={setKlass} className={l.w150} />
          <Select
            label={t("الفرع")}
            options={branchFilterOptions}
            value={branch}
            onChange={setBranch}
            className={l.w150}
          />
          <Select label={t("العام الدراسي")} options={yearOptions} value={year} onChange={setYear} className={l.w150} />
        </div>
        <div className={l.group} data-inline>
          <Button
            variant="success"
            icon={<TickCircle variant="Linear" color="currentColor" />}
            onClick={() => setApplied({ date, klass, branch })}
            className={styles.apply}
          >
            {t("تطبيق")}
          </Button>
          <Button
            variant="tertiary"
            icon={<Refresh2 variant="Linear" color="currentColor" />}
            onClick={() => {
              const t = todayIso();
              setDate(t);
              setKlass("all");
              setBranch("all");
              setApplied({ date: t, klass: "all", branch: "all" });
            }}
          >
            {t("إعادة تعيين")}
          </Button>
          <Button variant="elevated" icon={<ArrowDown2 variant="Linear" color="currentColor" />} iconPosition="end">
            {t("تصدير")}
          </Button>
        </div>
      </div>

      <div className={l.meta}>
        <p className={l.metaText}>
          {t("آخر تحديث: اليوم الساعة")} {fmtTime(updatedAt)}
          <button
            type="button"
            className={l.metaLink}
            onClick={() => setUpdatedAt(new Date().toTimeString().slice(0, 5))}
          >
            {t("إعادة تحديث")}
          </button>
        </p>
      </div>

      <StatisticRow>
        <StatisticCard
          title={t("الأطفال المسجلين")}
          value={ar(stats.enrolled)}
          footer={stats.classCount === 1 ? t("في فصل واحد") : t("في {0} فصول", ar(stats.classCount))}
        />
        <StatisticCard
          title={t("الحضور اليوم")}
          value={ar(stats.present)}
          footer={t("{0}٪ من الأطفال", ar(stats.rate))}
        />
        <StatisticCard
          title={t("طلبات التحاق جديدة")}
          value={ar(stats.newApps)}
          footer={t("{0} بانتظار الزيارة", ar(stats.waitingVisit))}
        />
        <StatisticCard title={t("طلبات معلقة")} value={ar(stats.pending)} footer={t("غياب واستلام مبكر")} />
      </StatisticRow>

      <div className={l.row}>
        <Section
          className={styles.card}
          title={period === "weekly" ? t("معدل الحضور الأسبوعي") : t("معدل الحضور الشهري")}
          actions={
            <Select
              options={[
                { value: "monthly", label: t("شهري") },
                { value: "weekly", label: t("أسبوعي") },
              ]}
              value={period}
              onChange={(v) => setPeriod(v as "monthly" | "weekly")}
              className={l.w150}
            />
          }
        >
          {period === "weekly" ? (
            <LineChart points={weekly.points} labels={weekly.labels} ariaLabel={t("معدل الحضور الأسبوعي")} />
          ) : (
            <LineChart points={monthlyAttendance} labels={monthNames()} ariaLabel={t("معدل الحضور الشهري")} />
          )}
        </Section>
        <Section
          className={styles.card}
          title={t("تنبيهات اليوم")}
          actions={
            <ButtonLink
              href="/checkin"
              variant="tertiary"
              icon={<ArrowLeft2 variant="Linear" color="currentColor" className="dirIcon" />}
              iconPosition="end"
            >
              {t("الوصول والانصراف")}
            </ButtonLink>
          }
        >
          <div className={styles.alerts}>
            {alerts.length === 0 && <p className={l.metaText}>{t("لا توجد تنبيهات اليوم")}</p>}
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
          title={t("أحدث طلبات الالتحاق")}
          actions={
            <ButtonLink
              href="/admissions/applications"
              variant="tertiary"
              icon={<ArrowLeft2 variant="Linear" color="currentColor" className="dirIcon" />}
              iconPosition="end"
            >
              {t("عرض الكل")}
            </ButtonLink>
          }
        >
          <DataTable<Application>
            rows={latest}
            rowKey={(a) => a.id}
            columns={[
              { key: "num", header: t("رقم الطلب"), render: (a) => a.number },
              { key: "name", header: t("اسم الطفل"), render: (a) => a.child.name },
              { key: "age", header: t("العمر"), render: (a) => ageLabel(a.child.birthDate) },
              { key: "class", header: t("الفصل المطلوب"), render: (a) => roomName(a.child.classId) },
              {
                key: "guardian",
                header: t("ولي الأمر"),
                render: (a) => a.guardian.name.split(" ").slice(0, 2).join(" "),
              },
              {
                key: "visit",
                header: t("موعد الزيارة"),
                render: (a) => (a.visit.requested ? fmtDate(a.visit.date) : "—"),
              },
              {
                key: "status",
                header: t("حالة الطلب"),
                align: "center",
                render: (a) => (
                  <Status tone={applicationStatus[a.status].tone}>{applicationStatus[a.status].label}</Status>
                ),
              },
              { key: "date", header: t("تاريخ التقديم"), render: (a) => fmtDate(a.submittedAt) },
            ]}
          />
        </Section>
      )}
    </>
  );
}
