"use client";

import { t } from "@/lib/i18n";

import { CloseCircle, MoneyAdd, Moneys, Printer } from "iconsax-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Breadcrumb } from "@/components/ds/Breadcrumb";
import { Button, ButtonLink } from "@/components/ds/Button";
import { ConfirmDialog } from "@/components/ds/ConfirmDialog";
import { DataTable } from "@/components/ds/DataTable";
import { EmptyState } from "@/components/ds/EmptyState";
import { InfoGrid, InfoItem } from "@/components/ds/InfoItem";
import { PageBar } from "@/components/ds/PageBar";
import { Section } from "@/components/ds/Section";
import { Status } from "@/components/ds/Status";
import { useAccess, useLookups } from "@/lib/access";
import {
  egp,
  invoiceBalance,
  invoicePaid,
  invoiceStatus,
  invoiceStatusChip,
  invoiceTotal,
  methodLabel,
} from "@/lib/billing";
import { fmtDate, fmtDateTime } from "@/lib/format";
import { routes } from "@/lib/routes";
import { todayIso, useStore } from "@/lib/store";
import type { InvoiceLine, Payment } from "@/lib/types";
import { PaymentDialog } from "./PaymentDialog";
import { useToast } from "@/components/ds/Toast";

/** One invoice: lines, payments with receipts, late fee and cancel. */
export function InvoiceView() {
  const id = useSearchParams().get("id") ?? "";
  const { state, dispatch } = useStore();
  const toast = useToast();
  const { visibleChildren, can } = useAccess();
  const { roomName } = useLookups();
  const [paying, setPaying] = useState(false);
  const [confirm, setConfirm] = useState<"cancel" | "late" | null>(null);
  const inv = state.invoices.find((i) => i.id === id);
  const child = inv ? visibleChildren().find((c) => c.id === inv.childId) : undefined;

  if (!inv || !child) {
    return (
      <EmptyState
        title={t("الفاتورة غير موجودة")}
        actions={<ButtonLink href="/billing">{t("العودة للفواتير")}</ButtonLink>}
      />
    );
  }

  const today = todayIso();
  const st = invoiceStatusChip[invoiceStatus(inv, today)];
  const guardian = child.guardians.find((g) => g.primary) ?? child.guardians[0];
  const hasLateFee = inv.lines.some((x) => x.label.startsWith(t("غرامة تأخير")));
  const canEdit = can("billing", "edit") && !inv.cancelled;
  const lines: (InvoiceLine & { key: string })[] = [
    ...inv.lines.map((x, i) => ({ ...x, key: String(i) })),
    { key: "total", label: t("الإجمالي"), amount: invoiceTotal(inv) },
  ];

  return (
    <>
      <PageBar
        backHref="/billing"
        start={
          <>
            <Breadcrumb items={[{ label: t("الفواتير"), href: "/billing" }, { label: inv.number }]} />
            <Status tone={st.tone}>{st.label}</Status>
          </>
        }
        actions={
          <>
            {canEdit && invoicePaid(inv) === 0 && (
              <Button
                variant="tertiary"
                icon={<CloseCircle variant="Linear" color="currentColor" />}
                onClick={() => setConfirm("cancel")}
              >
                {t("إلغاء الفاتورة")}
              </Button>
            )}
            {canEdit && invoiceStatus(inv, today) === "overdue" && !hasLateFee && state.billing.lateFee > 0 && (
              <Button
                variant="secondary"
                icon={<MoneyAdd variant="Linear" color="currentColor" />}
                onClick={() => setConfirm("late")}
              >
                {t("إضافة غرامة تأخير")}
              </Button>
            )}
            <Button
              variant="secondary"
              icon={<Printer variant="Linear" color="currentColor" />}
              onClick={() => window.print()}
            >
              {t("طباعة")}
            </Button>
            {can("billing", "add") && invoiceBalance(inv) > 0 && !inv.cancelled && (
              <Button icon={<Moneys variant="Linear" color="currentColor" />} onClick={() => setPaying(true)}>
                {t("تحصيل")}
              </Button>
            )}
          </>
        }
      />

      <Section title={t("فاتورة {0}", inv.periodLabel)} subheading={state.institution.name}>
        <InfoGrid>
          <InfoItem label={t("الطفل")}>
            <Link href={routes.child(child.id)}>{child.info.name}</Link>
          </InfoItem>
          <InfoItem label={t("الفصل")}>{roomName(child.info.classId)}</InfoItem>
          <InfoItem label={t("ولي الأمر")}>{guardian ? `${guardian.name} · ${guardian.phone}` : "—"}</InfoItem>
          <InfoItem label={t("تاريخ الإصدار")}>{fmtDate(inv.issuedAt)}</InfoItem>
          <InfoItem label={t("تاريخ الاستحقاق")}>{fmtDate(inv.dueDate)}</InfoItem>
          <InfoItem label={t("المتبقي")}>{egp(invoiceBalance(inv))}</InfoItem>
          {inv.note && <InfoItem label={t("ملاحظة")}>{inv.note}</InfoItem>}
        </InfoGrid>
      </Section>

      <Section title={t("البنود")}>
        <DataTable<(typeof lines)[number]>
          rows={lines}
          rowKey={(x) => x.key}
          columns={[
            {
              key: "label",
              header: t("البند"),
              render: (x) => (x.key === "total" ? <strong>{x.label}</strong> : x.label),
            },
            {
              key: "amount",
              header: t("المبلغ"),
              width: 200,
              render: (x) => (x.key === "total" ? <strong>{egp(x.amount)}</strong> : egp(x.amount)),
            },
          ]}
        />
      </Section>

      <Section title={t("المدفوعات والإيصالات")}>
        <DataTable<Payment>
          rows={inv.payments}
          rowKey={(p) => p.id}
          empty={t("لم يتم تسجيل أي دفعة بعد")}
          columns={[
            { key: "no", header: t("رقم الإيصال"), width: 150, render: (p) => p.receiptNo },
            { key: "at", header: t("التاريخ"), render: (p) => fmtDateTime(p.at) },
            { key: "amount", header: t("المبلغ"), render: (p) => egp(p.amount) },
            { key: "method", header: t("الطريقة"), render: (p) => methodLabel(p.method) },
            { key: "ref", header: t("المرجع"), render: (p) => p.reference || "—" },
            { key: "by", header: t("المستلم"), render: (p) => p.by },
            {
              key: "print",
              header: t("الإيصال"),
              align: "center",
              render: (p) => (
                <ButtonLink size="medium" variant="tertiary" href={routes.receipt(inv.id, p.id)}>
                  {t("عرض الإيصال")}
                </ButtonLink>
              ),
            },
          ]}
        />
      </Section>

      <PaymentDialog key={`p-${paying}`} invoice={paying ? inv : null} onClose={() => setPaying(false)} />
      <ConfirmDialog
        open={confirm !== null}
        title={confirm === "cancel" ? t("إلغاء الفاتورة؟") : t("إضافة غرامة تأخير؟")}
        message={
          confirm === "cancel"
            ? t("لن تظهر الفاتورة في المستحقات ويمكن إصدار فاتورة جديدة لنفس الشهر.")
            : t("سيتم إضافة {0} للفاتورة.", egp(state.billing.lateFee))
        }
        confirmLabel={confirm === "cancel" ? t("إلغاء الفاتورة") : t("إضافة الغرامة")}
        tone={confirm === "cancel" ? "danger" : "confirm"}
        cancelLabel={t("رجوع")}
        onClose={() => setConfirm(null)}
        onConfirm={() => {
          if (confirm === "cancel") toast.warning(t("تم إلغاء الفاتورة"));
          else toast.success(t("تمت إضافة غرامة التأخير"));
          if (confirm === "cancel") dispatch({ type: "cancelInvoice", id: inv.id, note: t("ألغيت يدويًا") });
          else
            dispatch({
              type: "addInvoiceLine",
              invoiceId: inv.id,
              label: t("غرامة تأخير – {0}", fmtDate(today)),
              amount: state.billing.lateFee,
            });
          setConfirm(null);
        }}
      />
    </>
  );
}

/** Printable receipt for one payment. */
export function ReceiptView() {
  const params = useSearchParams();
  const { state } = useStore();
  const { visibleChildren } = useAccess();
  const inv = state.invoices.find((i) => i.id === params.get("invoice"));
  const pay = inv?.payments.find((p) => p.id === params.get("payment"));
  const child = inv ? visibleChildren().find((c) => c.id === inv.childId) : undefined;
  if (!inv || !pay || !child) {
    return (
      <EmptyState
        title={t("الإيصال غير موجود")}
        actions={<ButtonLink href="/billing">{t("العودة للفواتير")}</ButtonLink>}
      />
    );
  }
  const guardian = child.guardians.find((g) => g.primary) ?? child.guardians[0];
  return (
    <>
      <PageBar
        backHref={routes.invoice(inv.id)}
        start={
          <Breadcrumb
            items={[
              { label: t("الفواتير"), href: "/billing" },
              { label: inv.number, href: routes.invoice(inv.id) },
              { label: pay.receiptNo },
            ]}
          />
        }
        actions={
          <Button icon={<Printer variant="Linear" color="currentColor" />} onClick={() => window.print()}>
            {t("طباعة الإيصال")}
          </Button>
        }
      />
      <Section
        title={
          pay.method === "cash"
            ? t("إيصال استلام نقدية رقم {0}", pay.receiptNo)
            : t("إيصال سداد رقم {0}", pay.receiptNo)
        }
        subheading={state.institution.name}
      >
        <InfoGrid>
          <InfoItem label={t("استلمنا من")}>{guardian?.name ?? "—"}</InfoItem>
          <InfoItem label={t("مبلغ وقدره")}>{egp(pay.amount)}</InfoItem>
          <InfoItem label={t("وذلك عن")}>
            {inv.periodLabel} {t("· الطفل")} {child.info.name}
          </InfoItem>
          <InfoItem label={t("طريقة الدفع")}>{methodLabel(pay.method)}</InfoItem>
          <InfoItem label={t("رقم العملية")}>{pay.reference || "—"}</InfoItem>
          <InfoItem label={t("التاريخ")}>{fmtDateTime(pay.at)}</InfoItem>
          <InfoItem label={t("رقم الفاتورة")}>{inv.number}</InfoItem>
          <InfoItem label={t("المتبقي على الفاتورة")}>{egp(invoiceBalance(inv))}</InfoItem>
          <InfoItem label={t("المستلم")}>{pay.by}</InfoItem>
        </InfoGrid>
      </Section>
    </>
  );
}
