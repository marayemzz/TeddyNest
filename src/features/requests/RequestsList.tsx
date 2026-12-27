"use client";

import { t } from "@/lib/i18n";

import { Add, CloseCircle, Export, SearchNormal1, TickCircle } from "iconsax-react";
import { useState } from "react";
import { Button, ButtonLink } from "@/components/ds/Button";
import { DataTable } from "@/components/ds/DataTable";
import { Select } from "@/components/ds/Select";
import { Status } from "@/components/ds/Status";
import { TextField } from "@/components/ds/TextField";
import actionStyles from "@/components/ds/ItemActions.module.css";
import l from "@/components/ds/layout.module.css";
import { fmtDate, fmtTime, requestStatus, requestType } from "@/lib/format";
import { useStore } from "@/lib/store";
import { useAccess } from "@/lib/access";
import type { NurseryRequest, RequestType } from "@/lib/types";
import { downloadCsv } from "../common/csv";
import { useToast } from "@/components/ds/Toast";

export type RequestGroup = "absence" | "early-pickup" | "complaints";

const groupTypes: Record<RequestGroup, RequestType[]> = {
  absence: ["sick", "absence"],
  "early-pickup": ["early_pickup"],
  complaints: ["complaint"],
};

const columnTitle: Record<RequestGroup, string> = {
  get absence() {
    return t("نوع الطلب والفترة");
  },
  get "early-pickup"() {
    return t("موعد الاستلام");
  },
  get complaints() {
    return t("موضوع الشكوى");
  },
};

const statusOptions = [
  {
    value: "all",
    get label() {
      return t("كل الحالات");
    },
  },
  ...Object.entries(requestStatus).map(([value, s]) => ({
    value,
    get label() {
      return s.label;
    },
  })),
];

function detail(r: NurseryRequest) {
  if (r.type === "early_pickup") return `${fmtDate(r.from)} · ${fmtTime(r.time)}`;
  if (r.type === "complaint") return r.reason;
  const period =
    r.to && r.to !== r.from
      ? `${fmtDate(r.from).slice(0, 5)}–${fmtDate(r.to).slice(0, 5)}`
      : fmtDate(r.from).slice(0, 5);
  return `${requestType[r.type]} · ${period}`;
}

/** Figma: Requests – Absence & Sick Leave (7030:102194). The same list serves early pickup and complaints. */
export function RequestsList({ group }: { group: RequestGroup }) {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const { visibleChildren, can } = useAccess();
  const mine = new Set(visibleChildren().map((c) => c.id));
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const childName = (id: string) => state.children.find((c) => c.id === id)?.info.name ?? "—";

  const rows = state.requests.filter(
    (r) =>
      mine.has(r.childId) &&
      groupTypes[group].includes(r.type) &&
      (status === "all" || r.status === status) &&
      (!query.trim() ||
        childName(r.childId).includes(query.trim()) ||
        r.number.toLowerCase().includes(query.trim().toLowerCase())),
  );

  const exportCsv = () =>
    downloadCsv(
      `requests-${group}.csv`,
      [t("رقم الطلب"), t("اسم الطفل"), columnTitle[group], t("حالة الطلب")],
      rows.map((r) => [r.number, childName(r.childId), detail(r), requestStatus[r.status].label]),
    );

  return (
    <>
      <div className={l.toolbar}>
        <div className={l.filters}>
          <TextField
            frameClassName={l.w328}
            placeholder={t("ابحث باسم الطفل أو رقم الطلب")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            endIcon={<SearchNormal1 variant="Linear" color="currentColor" />}
            aria-label={t("بحث")}
          />
          <Select options={statusOptions} value={status} onChange={setStatus} className={l.w150} />
        </div>
        <div className={l.group}>
          <Button variant="secondary" icon={<Export variant="Linear" color="currentColor" />} onClick={exportCsv}>
            {t("تصدير")}
          </Button>
          {can("requests", "add") && (
            <ButtonLink
              href={`/requests/new?type=${groupTypes[group][0]}`}
              icon={<Add variant="Linear" color="currentColor" />}
            >
              {t("طلب جديد")}
            </ButtonLink>
          )}
        </div>
      </div>

      <DataTable<NurseryRequest>
        rows={rows}
        rowKey={(r) => r.id}
        empty={t("لا توجد طلبات")}
        columns={[
          { key: "num", header: t("رقم الطلب"), width: 122, render: (r) => r.number },
          { key: "child", header: t("اسم الطفل"), render: (r) => childName(r.childId) },
          { key: "detail", header: columnTitle[group], render: (r) => detail(r) },
          {
            key: "status",
            header: t("حالة الطلب"),
            align: "center",
            render: (r) => <Status tone={requestStatus[r.status].tone}>{requestStatus[r.status].label}</Status>,
          },
          {
            key: "actions",
            header: t("الاجراءات"),
            align: "center",
            render: (r) =>
              r.status === "review" && can("requests", "approve") ? (
                <div className={actionStyles.actions}>
                  <button
                    type="button"
                    className={actionStyles.btn}
                    title={t("قبول")}
                    aria-label={t("قبول")}
                    onClick={() => {
                      dispatch({ type: "setRequestStatus", id: r.id, status: "approved" });
                      toast.success(t("تم قبول الطلب"));
                    }}
                  >
                    <TickCircle variant="Linear" color="currentColor" />
                  </button>
                  <button
                    type="button"
                    className={actionStyles.btn}
                    title={t("رفض")}
                    aria-label={t("رفض")}
                    onClick={() => {
                      dispatch({ type: "setRequestStatus", id: r.id, status: "rejected" });
                      toast.warning(t("تم رفض الطلب"));
                    }}
                  >
                    <CloseCircle variant="Linear" color="currentColor" />
                  </button>
                </div>
              ) : (
                "—"
              ),
          },
        ]}
      />
    </>
  );
}
