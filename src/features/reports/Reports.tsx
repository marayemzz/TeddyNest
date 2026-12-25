"use client";

import { Export } from "iconsax-react";
import { useState } from "react";
import { Button } from "@/components/ds/Button";
import { DataTable } from "@/components/ds/DataTable";
import { LineChart } from "@/components/ds/LineChart";
import { Section } from "@/components/ds/Section";
import { Select } from "@/components/ds/Select";
import { StatisticCard, StatisticRow } from "@/components/ds/StatisticCard";
import { Status } from "@/components/ds/Status";
import l from "@/components/ds/layout.module.css";
import { useLookups } from "@/lib/access";
import { egp, invoicePaid, invoiceTotal, methodLabel, paymentMethods, periodLabel } from "@/lib/billing";
import { ar, months } from "@/lib/format";
import { todayIso, useStore } from "@/lib/store";
import type { ClassRoom, IncidentType } from "@/lib/types";
import { downloadCsv } from "../common/csv";
import { incidentTypes, severity } from "../incidents/labels";
import dash from "../dashboard/Dashboard.module.css";

const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

/** The last six months as "YYYY-MM", oldest first. */
function lastMonths(today: string, n = 6): string[] {
  const [y, m] = today.split("-").map(Number);
  return Array.from({ length: n }, (_, k) => {
    const d = new Date(y, m - 1 - (n - 1 - k), 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });
}

/** Management reports: attendance, fees collection, occupancy and incidents, each exportable as CSV. */
export function Reports() {
  const { state } = useStore();
  const { program, branchFilterOptions } = useLookups();
  const today = todayIso();
  const periods = lastMonths(today);
  const [month, setMonth] = useState(periods[periods.length - 1]);
  const [branch, setBranch] = useState("all");

  const rooms = state.rooms.filter((r) => branch === "all" || r.branchId === branch);
  const inBranch = (childId: string) => {
    const c = state.children.find((x) => x.id === childId);
    return !!c && (branch === "all" || c.branch === branch);
  };
  const monthDays = Object.entries(state.attendance).filter(([d]) => d.startsWith(month) && d <= today);

  /* Attendance per room */
  const attendance = rooms.map((r) => {
    const kids = state.children.filter((c) => c.info.classId === r.id && c.status === "active");
    let present = 0;
    let late = 0;
    let absent = 0;
    let excused = 0;
    for (const [, day] of monthDays) {
      for (const c of kids) {
        const s = day[c.id]?.status;
        if (s === "present") present++;
        else if (s === "late") {
          present++;
          late++;
        } else if (s === "absent") absent++;
        else if (s === "excused") excused++;
      }
    }
    const marked = present + absent + excused;
    return { r, kids: kids.length, present, late, absent, excused, rate: pct(present, marked) };
  });
  const attTotals = attendance.reduce(
    (t, a) => ({
      present: t.present + a.present,
      marked: t.marked + a.present + a.absent + a.excused,
      late: t.late + a.late,
    }),
    { present: 0, marked: 0, late: 0 },
  );

  /* Fees per month */
  const invoices = state.invoices.filter((i) => !i.cancelled && inBranch(i.childId));
  const revenue = periods.map((p) => {
    const list = invoices.filter((i) => i.period === p);
    const billed = list.reduce((s, i) => s + invoiceTotal(i), 0);
    const paid = list.reduce((s, i) => s + Math.min(invoicePaid(i), invoiceTotal(i)), 0);
    return { p, count: list.length, billed, paid, open: billed - paid, rate: pct(paid, billed) };
  });
  const thisRevenue = revenue.find((x) => x.p === month)!;
  // Months before the first invoice (e.g. before the school year) are left out of the trend.
  const firstBilled = revenue.findIndex((x) => x.count > 0);
  const billedMonths = firstBilled < 0 ? revenue.slice(-1) : revenue.slice(firstBilled);
  const payments = invoices.flatMap((i) => i.payments).filter((p) => p.at.startsWith(month));
  const byMethod = paymentMethods
    .map((m) => ({
      m: m.value,
      count: payments.filter((p) => p.method === m.value).length,
      amount: payments.filter((p) => p.method === m.value).reduce((s, p) => s + p.amount, 0),
    }))
    .filter((x) => x.count > 0);

  /* Occupancy */
  const waiting = state.applications.filter((a) => a.status === "waitlist");
  const occupancy = rooms.map((r: ClassRoom) => {
    const enrolled = state.children.filter(
      (c) => c.info.classId === r.id && (c.status === "active" || c.status === "on_hold"),
    ).length;
    return {
      r,
      program: program(r.programId)?.name ?? "—",
      enrolled,
      rate: pct(enrolled, r.capacity),
      waiting: waiting.filter((a) => a.child.classId === r.id).length,
    };
  });
  const seats = occupancy.reduce((s, o) => s + o.r.capacity, 0);
  const enrolled = occupancy.reduce((s, o) => s + o.enrolled, 0);

  /* Incidents */
  const incidents = state.incidents.filter((i) => i.date.startsWith(month) && inBranch(i.childId));
  const byType = incidentTypes.map((t) => {
    const list = incidents.filter((i) => i.type === (t.value as IncidentType));
    return {
      t: t.value,
      label: t.label,
      total: list.length,
      minor: list.filter((i) => i.severity === "minor").length,
      moderate: list.filter((i) => i.severity === "moderate").length,
      serious: list.filter((i) => i.severity === "serious").length,
    };
  });

  const monthName = periodLabel(month);
  const exportButton = (onClick: () => void) => (
    <Button variant="secondary" size="medium" icon={<Export variant="Linear" color="currentColor" />} onClick={onClick}>
      تصدير
    </Button>
  );

  return (
    <>
      <div className={l.toolbar}>
        <div className={l.filters}>
          <Select
            label="الشهر"
            options={[...periods].reverse().map((p) => ({ value: p, label: periodLabel(p) }))}
            value={month}
            onChange={setMonth}
            className={l.w150}
          />
          <Select label="الفرع" options={branchFilterOptions} value={branch} onChange={setBranch} className={l.w150} />
        </div>
      </div>

      <StatisticRow>
        <StatisticCard
          title="معدل الحضور"
          value={`${ar(pct(attTotals.present, attTotals.marked))}٪`}
          footer={`${ar(monthDays.length)} يوم دراسي في ${monthName}`}
        />
        <StatisticCard
          title="نسبة التحصيل"
          value={`${ar(thisRevenue.rate)}٪`}
          footer={`${egp(thisRevenue.paid)} من ${egp(thisRevenue.billed)}`}
        />
        <StatisticCard
          title="نسبة الإشغال"
          value={`${ar(pct(enrolled, seats))}٪`}
          footer={`${ar(enrolled)} طفل في ${ar(seats)} مقعد`}
        />
        <StatisticCard title="الحوادث" value={ar(incidents.length)} footer={monthName} />
      </StatisticRow>

      <Section
        title="الحضور حسب الفصل"
        subheading={monthName}
        actions={exportButton(() =>
          downloadCsv(
            `attendance-${month}.csv`,
            ["الفصل", "الأطفال", "أيام حضور", "تأخير", "غياب بدون إذن", "غياب بإذن", "معدل الحضور"],
            attendance.map((a) => [a.r.name, a.kids, a.present, a.late, a.absent, a.excused, `${a.rate}%`]),
          ),
        )}
      >
        <DataTable<(typeof attendance)[number]>
          rows={attendance}
          rowKey={(a) => a.r.id}
          columns={[
            { key: "room", header: "الفصل", render: (a) => a.r.name },
            { key: "kids", header: "الأطفال", render: (a) => ar(a.kids) },
            { key: "present", header: "أيام حضور", render: (a) => ar(a.present) },
            { key: "late", header: "تأخير", render: (a) => ar(a.late) },
            { key: "absent", header: "غياب بدون إذن", render: (a) => ar(a.absent) },
            { key: "excused", header: "غياب بإذن", render: (a) => ar(a.excused) },
            {
              key: "rate",
              header: "معدل الحضور",
              align: "center",
              render: (a) =>
                a.kids ? (
                  <Status
                    tone={a.rate >= 90 ? "success" : a.rate >= 80 ? "warning" : "danger"}
                  >{`${ar(a.rate)}٪`}</Status>
                ) : (
                  "—"
                ),
            },
          ]}
        />
      </Section>

      <div className={l.row}>
        <Section className={dash.card} title="نسبة التحصيل الشهرية" subheading="المحصل من فواتير كل شهر">
          <LineChart
            points={billedMonths.map((x) => x.rate)}
            labels={billedMonths.map((x) => months[Number(x.p.slice(5)) - 1])}
            ariaLabel="نسبة التحصيل الشهرية"
          />
        </Section>
        <Section className={dash.card} title="المدفوعات حسب طريقة الدفع" subheading={monthName}>
          <DataTable<(typeof byMethod)[number]>
            rows={byMethod}
            rowKey={(x) => x.m}
            empty="لا توجد مدفوعات هذا الشهر"
            columns={[
              { key: "m", header: "الطريقة", render: (x) => methodLabel(x.m) },
              { key: "c", header: "عدد الإيصالات", render: (x) => ar(x.count) },
              { key: "a", header: "المبلغ", render: (x) => egp(x.amount) },
            ]}
          />
        </Section>
      </div>

      <Section
        title="الفواتير والتحصيل"
        subheading="منذ أول فاتورة في آخر ستة أشهر"
        actions={exportButton(() =>
          downloadCsv(
            "fees-collection.csv",
            ["الشهر", "عدد الفواتير", "المطلوب", "المحصل", "المتبقي", "نسبة التحصيل"],
            billedMonths.map((x) => [periodLabel(x.p), x.count, x.billed, x.paid, x.open, `${x.rate}%`]),
          ),
        )}
      >
        <DataTable<(typeof revenue)[number]>
          rows={[...billedMonths].reverse()}
          rowKey={(x) => x.p}
          columns={[
            { key: "p", header: "الشهر", render: (x) => periodLabel(x.p) },
            { key: "n", header: "عدد الفواتير", render: (x) => ar(x.count) },
            { key: "b", header: "المطلوب", render: (x) => egp(x.billed) },
            { key: "paid", header: "المحصل", render: (x) => egp(x.paid) },
            { key: "o", header: "المتبقي", render: (x) => egp(x.open) },
            {
              key: "r",
              header: "نسبة التحصيل",
              align: "center",
              render: (x) =>
                x.count ? (
                  <Status
                    tone={x.rate === 100 ? "success" : x.rate >= 70 ? "warning" : "danger"}
                  >{`${ar(x.rate)}٪`}</Status>
                ) : (
                  "—"
                ),
            },
          ]}
        />
      </Section>

      <Section
        title="الإشغال وقائمة الانتظار"
        subheading="اليوم"
        actions={exportButton(() =>
          downloadCsv(
            "occupancy.csv",
            ["الفصل", "البرنامج", "السعة", "المسجلين", "نسبة الإشغال", "قائمة الانتظار"],
            occupancy.map((o) => [o.r.name, o.program, o.r.capacity, o.enrolled, `${o.rate}%`, o.waiting]),
          ),
        )}
      >
        <DataTable<(typeof occupancy)[number]>
          rows={occupancy}
          rowKey={(o) => o.r.id}
          columns={[
            { key: "room", header: "الفصل", render: (o) => o.r.name },
            { key: "prog", header: "البرنامج", render: (o) => o.program },
            { key: "cap", header: "السعة", render: (o) => ar(o.r.capacity) },
            { key: "enr", header: "المسجلين", render: (o) => ar(o.enrolled) },
            {
              key: "rate",
              header: "نسبة الإشغال",
              align: "center",
              render: (o) => (
                <Status
                  tone={o.rate > 100 ? "danger" : o.rate >= 80 ? "success" : "pending"}
                >{`${ar(o.rate)}٪`}</Status>
              ),
            },
            { key: "wait", header: "قائمة الانتظار", render: (o) => ar(o.waiting) },
          ]}
        />
      </Section>

      <Section
        title="الحوادث حسب النوع"
        subheading={monthName}
        actions={exportButton(() =>
          downloadCsv(
            `incidents-${month}.csv`,
            ["النوع", "الإجمالي", severity.minor.label, severity.moderate.label, severity.serious.label],
            byType.map((x) => [x.label, x.total, x.minor, x.moderate, x.serious]),
          ),
        )}
      >
        <DataTable<(typeof byType)[number]>
          rows={byType}
          rowKey={(x) => x.t}
          columns={[
            { key: "t", header: "النوع", render: (x) => x.label },
            { key: "n", header: "الإجمالي", render: (x) => ar(x.total) },
            { key: "minor", header: severity.minor.label, render: (x) => ar(x.minor) },
            { key: "mod", header: severity.moderate.label, render: (x) => ar(x.moderate) },
            {
              key: "ser",
              header: severity.serious.label,
              align: "center",
              render: (x) => (x.serious ? <Status tone="danger">{ar(x.serious)}</Status> : ar(0)),
            },
          ]}
        />
      </Section>
    </>
  );
}
