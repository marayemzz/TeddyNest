"use client";

import { t } from "@/lib/i18n";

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
import { applicationSourceLabel, applicationStatus, fmtDate, fmtTime } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { Application, ApplicationStatus } from "@/lib/types";
import { useLookups } from "@/lib/access";
import { downloadCsv } from "../common/csv";
import { routes } from "@/lib/routes";

const statusOptions = [
  {
    value: "all",
    get label() {
      return t("كل الحالات");
    },
  },
  ...Object.entries(applicationStatus).map(([value, s]) => ({
    value,
    get label() {
      return s.label;
    },
  })),
];

type Mode = "applications" | "visits" | "interviews" | "waitlist";

/**
 * Figma: Admissions – Applications List (7019:98296) and Admissions – Empty (7019:100375).
 * The same list drives the visits, interviews and waiting-list sub pages.
 */
export function ApplicationsList({ mode = "applications" }: { mode?: Mode }) {
  const { state } = useStore();
  const { roomLabel: classLabel } = useLookups();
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
      [t("رقم الطلب"), t("اسم الطفل"), t("الفصل المطلوب"), t("حالة الطلب"), t("ولي الأمر"), t("الهاتف")],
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
        title={t("لا توجد طلبات التحاق بعد")}
        description={t("تظهر هنا طلبات الالتحاق المقدمة من أولياء الأمور أو المضافة من الإدارة.")}
        actions={
          <>
            <ButtonLink href="/admissions/applications/new" icon={<Add variant="Linear" color="currentColor" />}>
              {t("طلب التحاق جديد")}
            </ButtonLink>
            <Button variant="secondary" icon={<Import variant="Linear" color="currentColor" />}>
              {t("استيراد الطلبات")}
            </Button>
            <Button variant="secondary" icon={<Export variant="Linear" color="currentColor" />}>
              {t("تحميل نموذج الطلبات")}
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
            header: t("موعد الزيارة"),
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
            placeholder={t("ابحث باسم الطفل أو ولي الأمر أو رقم الطلب")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            endIcon={<SearchNormal1 variant="Linear" color="currentColor" />}
            aria-label={t("بحث")}
          />
          {mode !== "waitlist" && (
            <Select
              options={statusOptions}
              value={status}
              onChange={setStatus}
              placeholder={t("الحالة")}
              className={l.w150}
            />
          )}
        </div>
        <div className={l.group}>
          <Button variant="secondary" icon={<Import variant="Linear" color="currentColor" />}>
            {t("استيراد الطلبات")}
          </Button>
          <Button variant="secondary" icon={<Export variant="Linear" color="currentColor" />} onClick={exportCsv}>
            {t("تحميل نموذج الطلبات")}
          </Button>
          <ButtonLink href="/admissions/applications/new" icon={<Add variant="Linear" color="currentColor" />}>
            {t("طلب التحاق جديد")}
          </ButtonLink>
        </div>
      </div>

      <DataTable<Application>
        rows={rows}
        rowKey={(a) => a.id}
        empty={t("لا توجد نتائج مطابقة للبحث")}
        columns={[
          { key: "num", header: t("رقم الطلب"), width: 122, render: (a) => a.number },
          { key: "name", header: t("اسم الطفل"), render: (a) => a.child.name },
          { key: "class", header: t("الفصل المطلوب"), render: (a) => classLabel(a.child.classId) },
          {
            key: "source",
            header: t("مصدر الطلب"),
            render: (a) => (a.source === "clerk" && a.createdBy ? a.createdBy : applicationSourceLabel(a.source)),
          },
          ...extra,
          {
            key: "status",
            header: t("حالة الطلب"),
            align: "center",
            render: (a) => <Status tone={applicationStatus[a.status].tone}>{applicationStatus[a.status].label}</Status>,
          },
          {
            key: "actions",
            header: t("الاجراءات"),
            align: "center",
            render: (a) => <ItemActions viewHref={routes.application(a.id)} editHref={routes.editApplication(a.id)} />,
          },
        ]}
      />
    </>
  );
}
