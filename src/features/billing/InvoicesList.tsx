"use client";

import { t } from "@/lib/i18n";

import { DocumentText, Export, Moneys, SearchNormal1 } from "iconsax-react";
import { useState } from "react";
import { Button } from "@/components/ds/Button";
import { FormDialog } from "@/components/ds/ConfirmDialog";
import { DataTable } from "@/components/ds/DataTable";
import { InfoGrid, InfoItem } from "@/components/ds/InfoItem";
import { ItemActions } from "@/components/ds/ItemActions";
import { Select } from "@/components/ds/Select";
import { StatisticCard, StatisticRow } from "@/components/ds/StatisticCard";
import { Status } from "@/components/ds/Status";
import { TextField } from "@/components/ds/TextField";
import l from "@/components/ds/layout.module.css";
import { useAccess } from "@/lib/access";
import {
  buildInvoices,
  egp,
  invoiceBalance,
  invoicePaid,
  invoiceStatus,
  invoiceStatusChip,
  invoiceTotal,
  periodLabel,
  upcomingPeriods,
} from "@/lib/billing";
import { ar, fmtDate } from "@/lib/format";
import { routes } from "@/lib/routes";
import { todayIso, useStore } from "@/lib/store";
import type { Invoice } from "@/lib/types";
import { downloadCsv } from "../common/csv";
import { PaymentDialog } from "./PaymentDialog";
import { useToast } from "@/components/ds/Toast";

/** Invoices list (and the overdue list), built from the list page pattern. */
export function InvoicesList({ mode = "all" }: { mode?: "all" | "overdue" }) {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const { visibleChildren, can } = useAccess();
  const today = todayIso();
  const mine = new Map(visibleChildren().map((c) => [c.id, c]));
  const periods = [...new Set(state.invoices.map((i) => i.period))].sort().reverse();
  const [period, setPeriod] = useState(mode === "overdue" ? "all" : (periods[0] ?? "all"));
  const [status, setStatus] = useState(mode === "overdue" ? "overdue" : "all");
  const [query, setQuery] = useState("");
  const [paying, setPaying] = useState<Invoice | null>(null);
  const [issuing, setIssuing] = useState(false);

  const childName = (id: string) =>
    mine.get(id)?.info.name ?? state.children.find((c) => c.id === id)?.info.name ?? "—";
  const scoped = state.invoices.filter((i) => mine.has(i.childId));
  const rows = scoped
    .filter(
      (i) =>
        (period === "all" || i.period === period) &&
        (status === "all" || invoiceStatus(i, today) === status) &&
        (!query.trim() ||
          childName(i.childId).includes(query.trim()) ||
          i.number.toLowerCase().includes(query.trim().toLowerCase())),
    )
    .sort((a, b) => b.number.localeCompare(a.number));

  const inPeriod = scoped.filter((i) => !i.cancelled && (period === "all" || i.period === period));
  const billed = inPeriod.reduce((s, i) => s + invoiceTotal(i), 0);
  const collected = inPeriod.reduce((s, i) => s + invoicePaid(i), 0);
  const overdue = scoped.filter((i) => invoiceStatus(i, today) === "overdue");

  const exportCsv = () =>
    downloadCsv(
      `invoices-${period}.csv`,
      [
        t("رقم الفاتورة"),
        t("الطفل"),
        t("الفترة"),
        t("الإجمالي"),
        t("المدفوع"),
        t("المتبقي"),
        t("الحالة"),
        t("تاريخ الاستحقاق"),
      ],
      rows.map((i) => [
        i.number,
        childName(i.childId),
        i.periodLabel,
        String(invoiceTotal(i)),
        String(invoicePaid(i)),
        String(invoiceBalance(i)),
        invoiceStatusChip[invoiceStatus(i, today)].label,
        i.dueDate,
      ]),
    );

  return (
    <>
      <div className={l.toolbar}>
        <div className={l.filters}>
          <TextField
            frameClassName={l.w328}
            placeholder={t("ابحث باسم الطفل أو رقم الفاتورة")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            endIcon={<SearchNormal1 variant="Linear" color="currentColor" />}
            aria-label={t("بحث")}
          />
          <Select
            options={[
              { value: "all", label: t("كل الفترات") },
              ...periods.map((p) => ({ value: p, label: periodLabel(p) })),
            ]}
            value={period}
            onChange={setPeriod}
            className={l.w150}
          />
          <Select
            options={[
              { value: "all", label: t("كل الحالات") },
              ...Object.entries(invoiceStatusChip).map(([value, s]) => ({ value, label: s.label })),
            ]}
            value={status}
            onChange={setStatus}
            className={l.w150}
          />
        </div>
        <div className={l.group}>
          <Button variant="secondary" icon={<Export variant="Linear" color="currentColor" />} onClick={exportCsv}>
            {t("تصدير")}
          </Button>
          {can("billing", "add") && (
            <Button icon={<DocumentText variant="Linear" color="currentColor" />} onClick={() => setIssuing(true)}>
              {t("إصدار فواتير الشهر")}
            </Button>
          )}
        </div>
      </div>

      <StatisticRow>
        <StatisticCard
          title={t("إجمالي الفواتير")}
          value={egp(billed)}
          footer={t("{0} فاتورة{1}", ar(inPeriod.length), period === "all" ? "" : ` · ${periodLabel(period)}`)}
        />
        <StatisticCard
          title={t("المحصّل")}
          value={egp(collected)}
          footer={billed ? t("{0}٪ من الإجمالي", ar(Math.round((collected / billed) * 100))) : "—"}
        />
        <StatisticCard
          title={t("المتبقي")}
          value={egp(Math.max(0, billed - collected))}
          footer={t("غير مدفوع أو جزئي")}
        />
        <StatisticCard
          title={t("فواتير متأخرة")}
          value={ar(overdue.length)}
          footer={egp(overdue.reduce((s, i) => s + invoiceBalance(i), 0))}
        />
      </StatisticRow>

      <DataTable<Invoice>
        rows={rows}
        rowKey={(i) => i.id}
        empty={mode === "overdue" ? t("لا توجد فواتير متأخرة") : t("لا توجد فواتير مطابقة")}
        columns={[
          { key: "num", header: t("رقم الفاتورة"), width: 170, render: (i) => i.number },
          { key: "child", header: t("الطفل"), render: (i) => childName(i.childId) },
          { key: "period", header: t("الفترة"), width: 130, render: (i) => i.periodLabel },
          { key: "total", header: t("الإجمالي"), render: (i) => egp(invoiceTotal(i)) },
          { key: "balance", header: t("المتبقي"), render: (i) => egp(invoiceBalance(i)) },
          { key: "due", header: t("الاستحقاق"), width: 120, render: (i) => fmtDate(i.dueDate) },
          {
            key: "status",
            header: t("الحالة"),
            align: "center",
            render: (i) => {
              const s = invoiceStatusChip[invoiceStatus(i, today)];
              return <Status tone={s.tone}>{s.label}</Status>;
            },
          },
          {
            key: "actions",
            header: t("الاجراءات"),
            align: "center",
            width: 200,
            render: (i) => (
              <span className={l.group}>
                <ItemActions viewHref={routes.invoice(i.id)} />
                {can("billing", "add") && invoiceBalance(i) > 0 && !i.cancelled && (
                  <Button
                    size="medium"
                    variant="secondary"
                    icon={<Moneys variant="Linear" color="currentColor" />}
                    onClick={() => setPaying(i)}
                  >
                    {t("تحصيل")}
                  </Button>
                )}
              </span>
            ),
          },
        ]}
      />

      <PaymentDialog key={`pay-${paying?.id}`} invoice={paying} onClose={() => setPaying(null)} />
      <IssueDialog
        key={`issue-${issuing}`}
        open={issuing}
        onClose={() => setIssuing(false)}
        onIssue={(invoices, p) => {
          dispatch({ type: "addInvoices", invoices });
          toast.success(t("تم إصدار {0} فاتورة", ar(invoices.length)));
          setPeriod(p);
          setStatus("all");
          setIssuing(false);
        }}
      />
    </>
  );
}

function IssueDialog({
  open,
  onClose,
  onIssue,
}: {
  open: boolean;
  onClose: () => void;
  onIssue: (invoices: Invoice[], period: string) => void;
}) {
  const { state } = useStore();
  const today = todayIso();
  const options = upcomingPeriods(today);
  const [period, setPeriod] = useState(options[0]);
  const draft = open ? buildInvoices(state, period, today) : [];
  const total = draft.reduce((s, i) => s + invoiceTotal(i), 0);
  const discounts = draft.reduce((s, i) => s + i.lines.filter((x) => x.amount < 0).length, 0);
  return (
    <FormDialog
      open={open}
      title={t("إصدار فواتير الشهر")}
      confirmLabel={draft.length ? t("إصدار {0} فاتورة", ar(draft.length)) : t("لا توجد فواتير جديدة")}
      confirmDisabled={!draft.length}
      onClose={onClose}
      onConfirm={() => onIssue(draft, period)}
    >
      <Select
        label={t("الشهر")}
        required
        options={options.map((p) => ({ value: p, label: periodLabel(p) }))}
        value={period}
        onChange={setPeriod}
      />
      <InfoGrid columns={2}>
        <InfoItem label={t("عدد الفواتير")}>
          {ar(draft.length)} {t("طفل نشط")}
        </InfoItem>
        <InfoItem label={t("الإجمالي")}>{egp(total)}</InfoItem>
        <InfoItem label={t("خصم الأخوة")}>
          {ar(discounts)} {t("فاتورة")}
        </InfoItem>
        <InfoItem label={t("تاريخ الاستحقاق")}>{draft[0] ? fmtDate(draft[0].dueDate) : "—"}</InfoItem>
      </InfoGrid>
      <Status tone="info">{t("الأطفال الذين لهم فاتورة لنفس الشهر لا تصدر لهم فاتورة جديدة")}</Status>
    </FormDialog>
  );
}
