"use client";

import { Moneys, Printer } from "iconsax-react";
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

/** One invoice: lines, payments with receipts, late fee and cancel. */
export function InvoiceView() {
  const id = useSearchParams().get("id") ?? "";
  const { state, dispatch } = useStore();
  const { visibleChildren, can } = useAccess();
  const { roomName } = useLookups();
  const [paying, setPaying] = useState(false);
  const [confirm, setConfirm] = useState<"cancel" | "late" | null>(null);
  const inv = state.invoices.find((i) => i.id === id);
  const child = inv ? visibleChildren().find((c) => c.id === inv.childId) : undefined;

  if (!inv || !child) {
    return (
      <EmptyState title="الفاتورة غير موجودة" actions={<ButtonLink href="/billing">العودة للفواتير</ButtonLink>} />
    );
  }

  const today = todayIso();
  const st = invoiceStatusChip[invoiceStatus(inv, today)];
  const guardian = child.guardians.find((g) => g.primary) ?? child.guardians[0];
  const hasLateFee = inv.lines.some((x) => x.label.startsWith("غرامة تأخير"));
  const canEdit = can("billing", "edit") && !inv.cancelled;
  const lines: (InvoiceLine & { key: string })[] = [
    ...inv.lines.map((x, i) => ({ ...x, key: String(i) })),
    { key: "total", label: "الإجمالي", amount: invoiceTotal(inv) },
  ];

  return (
    <>
      <PageBar
        backHref="/billing"
        start={
          <>
            <Breadcrumb items={[{ label: "الفواتير", href: "/billing" }, { label: inv.number }]} />
            <Status tone={st.tone}>{st.label}</Status>
          </>
        }
        actions={
          <>
            {canEdit && invoicePaid(inv) === 0 && (
              <Button variant="tertiary" onClick={() => setConfirm("cancel")}>
                إلغاء الفاتورة
              </Button>
            )}
            {canEdit && invoiceStatus(inv, today) === "overdue" && !hasLateFee && state.billing.lateFee > 0 && (
              <Button variant="secondary" onClick={() => setConfirm("late")}>
                إضافة غرامة تأخير
              </Button>
            )}
            <Button
              variant="secondary"
              icon={<Printer variant="Linear" color="currentColor" />}
              onClick={() => window.print()}
            >
              طباعة
            </Button>
            {can("billing", "add") && invoiceBalance(inv) > 0 && !inv.cancelled && (
              <Button icon={<Moneys variant="Linear" color="currentColor" />} onClick={() => setPaying(true)}>
                تحصيل
              </Button>
            )}
          </>
        }
      />

      <Section title={`فاتورة ${inv.periodLabel}`} subheading={state.institution.name}>
        <InfoGrid>
          <InfoItem label="الطفل">
            <Link href={routes.child(child.id)}>{child.info.name}</Link>
          </InfoItem>
          <InfoItem label="الفصل">{roomName(child.info.classId)}</InfoItem>
          <InfoItem label="ولي الأمر">{guardian ? `${guardian.name} · ${guardian.phone}` : "—"}</InfoItem>
          <InfoItem label="تاريخ الإصدار">{fmtDate(inv.issuedAt)}</InfoItem>
          <InfoItem label="تاريخ الاستحقاق">{fmtDate(inv.dueDate)}</InfoItem>
          <InfoItem label="المتبقي">{egp(invoiceBalance(inv))}</InfoItem>
          {inv.note && <InfoItem label="ملاحظة">{inv.note}</InfoItem>}
        </InfoGrid>
      </Section>

      <Section title="البنود">
        <DataTable<(typeof lines)[number]>
          rows={lines}
          rowKey={(x) => x.key}
          columns={[
            {
              key: "label",
              header: "البند",
              render: (x) => (x.key === "total" ? <strong>{x.label}</strong> : x.label),
            },
            {
              key: "amount",
              header: "المبلغ",
              width: 200,
              render: (x) => (x.key === "total" ? <strong>{egp(x.amount)}</strong> : egp(x.amount)),
            },
          ]}
        />
      </Section>

      <Section title="المدفوعات والإيصالات">
        <DataTable<Payment>
          rows={inv.payments}
          rowKey={(p) => p.id}
          empty="لم يتم تسجيل أي دفعة بعد"
          columns={[
            { key: "no", header: "رقم الإيصال", width: 150, render: (p) => p.receiptNo },
            { key: "at", header: "التاريخ", render: (p) => fmtDateTime(p.at) },
            { key: "amount", header: "المبلغ", render: (p) => egp(p.amount) },
            { key: "method", header: "الطريقة", render: (p) => methodLabel(p.method) },
            { key: "ref", header: "المرجع", render: (p) => p.reference || "—" },
            { key: "by", header: "استلمه", render: (p) => p.by },
            {
              key: "print",
              header: "الإيصال",
              align: "center",
              render: (p) => (
                <ButtonLink size="medium" variant="tertiary" href={routes.receipt(inv.id, p.id)}>
                  عرض الإيصال
                </ButtonLink>
              ),
            },
          ]}
        />
      </Section>

      <PaymentDialog key={`p-${paying}`} invoice={paying ? inv : null} onClose={() => setPaying(false)} />
      <ConfirmDialog
        open={confirm !== null}
        title={confirm === "cancel" ? "إلغاء الفاتورة؟" : "إضافة غرامة تأخير؟"}
        message={
          confirm === "cancel"
            ? "لن تظهر الفاتورة في المستحقات ويمكن إصدار فاتورة جديدة لنفس الشهر."
            : `سيتم إضافة ${egp(state.billing.lateFee)} للفاتورة.`
        }
        confirmLabel={confirm === "cancel" ? "إلغاء الفاتورة" : "إضافة الغرامة"}
        cancelLabel="رجوع"
        onClose={() => setConfirm(null)}
        onConfirm={() => {
          if (confirm === "cancel") dispatch({ type: "cancelInvoice", id: inv.id, note: "ألغيت يدويًا" });
          else
            dispatch({
              type: "addInvoiceLine",
              invoiceId: inv.id,
              label: `غرامة تأخير – ${fmtDate(today)}`,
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
    return <EmptyState title="الإيصال غير موجود" actions={<ButtonLink href="/billing">العودة للفواتير</ButtonLink>} />;
  }
  const guardian = child.guardians.find((g) => g.primary) ?? child.guardians[0];
  return (
    <>
      <PageBar
        backHref={routes.invoice(inv.id)}
        start={
          <Breadcrumb
            items={[
              { label: "الفواتير", href: "/billing" },
              { label: inv.number, href: routes.invoice(inv.id) },
              { label: pay.receiptNo },
            ]}
          />
        }
        actions={
          <Button icon={<Printer variant="Linear" color="currentColor" />} onClick={() => window.print()}>
            طباعة الإيصال
          </Button>
        }
      />
      <Section title={`إيصال استلام نقدية رقم ${pay.receiptNo}`} subheading={state.institution.name}>
        <InfoGrid>
          <InfoItem label="استلمنا من">{guardian?.name ?? "—"}</InfoItem>
          <InfoItem label="مبلغ وقدره">{egp(pay.amount)}</InfoItem>
          <InfoItem label="وذلك عن">
            {inv.periodLabel} · الطفل {child.info.name}
          </InfoItem>
          <InfoItem label="طريقة الدفع">{methodLabel(pay.method)}</InfoItem>
          <InfoItem label="رقم العملية">{pay.reference || "—"}</InfoItem>
          <InfoItem label="التاريخ">{fmtDateTime(pay.at)}</InfoItem>
          <InfoItem label="رقم الفاتورة">{inv.number}</InfoItem>
          <InfoItem label="المتبقي على الفاتورة">{egp(invoiceBalance(inv))}</InfoItem>
          <InfoItem label="المستلم">{pay.by}</InfoItem>
        </InfoGrid>
      </Section>
    </>
  );
}
