"use client";

import { Add, Export, Import, SearchNormal1 } from "iconsax-react";
import { useMemo, useState } from "react";
import { Button, ButtonLink } from "@/components/ds/Button";
import { DataTable } from "@/components/ds/DataTable";
import { EmptyState } from "@/components/ds/EmptyState";
import { ItemActions } from "@/components/ds/ItemActions";
import { Select } from "@/components/ds/Select";
import { Status } from "@/components/ds/Status";
import { TextField } from "@/components/ds/TextField";
import l from "@/components/ds/layout.module.css";
import { applicationStatus, fmtDate, fmtTime } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { Application, ApplicationStatus } from "@/lib/types";
import { classLabel } from "../common/options";
import { downloadCsv } from "../common/csv";

const statusOptions = [
  { value: "all", label: "كل الحالات" },
  ...Object.entries(applicationStatus).map(([value, s]) => ({ value, label: s.label })),
];

type Mode = "applications" | "visits" | "interviews" | "waitlist";

/**
 * Figma: Admissions – Applications List (7019:98296) and Admissions – Empty (7019:100375).
 * The same list drives the visits, interviews and waiting-list sub pages.
 */
export function ApplicationsList({ mode = "applications" }: { mode?: Mode }) {
  const { state } = useStore();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<string>(mode === "waitlist" ? "waitlist" : "all");

  const base = useMemo(() => {
    const apps = state.applications;
    if (mode === "visits") return apps.filter((a) => a.visit.requested);
    if (mode === "interviews") return apps.filter((a) => a.status === "review" || a.status === "missing_docs");
    if (mode === "waitlist") return apps.filter((a) => a.status === "waitlist");
    return apps;
  }, [state.applications, mode]);

  const rows = base.filter((a) => {
    const q = query.trim();
    const matchesQ =
      !q || a.child.name.includes(q) || a.guardian.name.includes(q) || a.number.toLowerCase().includes(q.toLowerCase());
    const matchesS = status === "all" || a.status === (status as ApplicationStatus);
    return matchesQ && matchesS;
  });

  const exportCsv = () =>
    downloadCsv(
      "applications.csv",
      ["رقم الطلب", "اسم الطفل", "الفصل المطلوب", "حالة الطلب", "ولي الأمر", "الهاتف"],
      rows.map((a) => [
        a.number,
        a.child.name,
        classLabel(a.child.classId),
        applicationStatus[a.status].label,
        a.guardian.name,
        a.guardian.phone,
      ]),
    );

  if (state.applications.length === 0) {
    return (
      <EmptyState
        title="لا توجد طلبات التحاق بعد"
        description="تظهر هنا طلبات الالتحاق المقدمة من أولياء الأمور أو المضافة من الإدارة."
        actions={
          <>
            <ButtonLink href="/admissions/applications/new" icon={<Add variant="Linear" color="currentColor" />}>
              طلب التحاق جديد
            </ButtonLink>
            <Button variant="secondary" icon={<Import variant="Linear" color="currentColor" />}>
              استيراد الطلبات
            </Button>
            <Button variant="secondary" icon={<Export variant="Linear" color="currentColor" />}>
              تحميل نموذج الطلبات
            </Button>
          </>
        }
      />
    );
  }

  const extra =
    mode === "visits"
      ? [
          {
            key: "visit",
            header: "موعد الزيارة",
            render: (a: Application) => `${fmtDate(a.visit.date)} – ${fmtTime(a.visit.time)}`,
          },
        ]
      : [];

  return (
    <>
      <div className={l.toolbar}>
        <div className={l.filters}>
          <TextField
            frameClassName={l.w328}
            placeholder="ابحث باسم الطفل أو ولي الأمر أو رقم الطلب"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            endIcon={<SearchNormal1 variant="Linear" color="currentColor" />}
            aria-label="بحث"
          />
          {mode !== "waitlist" && (
            <Select
              options={statusOptions}
              value={status}
              onChange={setStatus}
              placeholder="الحالة"
              className={l.w150}
            />
          )}
        </div>
        <div className={l.group}>
          <Button variant="secondary" icon={<Import variant="Linear" color="currentColor" />}>
            استيراد الطلبات
          </Button>
          <Button variant="secondary" icon={<Export variant="Linear" color="currentColor" />} onClick={exportCsv}>
            تحميل نموذج الطلبات
          </Button>
          <ButtonLink href="/admissions/applications/new" icon={<Add variant="Linear" color="currentColor" />}>
            طلب التحاق جديد
          </ButtonLink>
        </div>
      </div>

      <DataTable<Application>
        rows={rows}
        rowKey={(a) => a.id}
        empty="لا توجد نتائج مطابقة للبحث"
        columns={[
          { key: "num", header: "رقم الطلب", width: 122, render: (a) => a.number },
          { key: "name", header: "اسم الطفل", render: (a) => a.child.name },
          { key: "class", header: "الفصل المطلوب", render: (a) => classLabel(a.child.classId) },
          ...extra,
          {
            key: "status",
            header: "حالة الطلب",
            align: "center",
            render: (a) => <Status tone={applicationStatus[a.status].tone}>{applicationStatus[a.status].label}</Status>,
          },
          {
            key: "actions",
            header: "الاجراءات",
            align: "center",
            render: (a) => (
              <ItemActions
                viewHref={`/admissions/applications/${a.id}`}
                editHref={`/admissions/applications/${a.id}/edit`}
              />
            ),
          },
        ]}
      />
    </>
  );
}
