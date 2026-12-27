"use client";

import { t } from "@/lib/i18n";

import { useState } from "react";
import { FormDialog } from "@/components/ds/ConfirmDialog";
import { Select } from "@/components/ds/Select";
import { TextField } from "@/components/ds/TextField";
import { useAccess } from "@/lib/access";
import { egp, invoiceBalance, nextReceiptNo, paymentMethods } from "@/lib/billing";
import { newId, nowIso, useStore } from "@/lib/store";
import type { Invoice, PaymentMethod } from "@/lib/types";
import { useToast } from "@/components/ds/Toast";

/** Record a payment against an invoice. A reference is required for anything but cash. */
export function PaymentDialog({ invoice, onClose }: { invoice: Invoice | null; onClose: () => void }) {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const { displayName } = useAccess();
  const balance = invoice ? invoiceBalance(invoice) : 0;
  const [amount, setAmount] = useState(String(balance || ""));
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [reference, setReference] = useState("");
  const [tried, setTried] = useState(false);
  const needsRef = paymentMethods.find((m) => m.value === method)?.needsRef ?? false;
  const value = Number(amount) || 0;

  const errors = {
    amount: value <= 0 ? t("اكتب المبلغ") : value > balance ? t("أكبر من المتبقي ({0})", egp(balance)) : undefined,
    reference: needsRef && !reference.trim() ? t("رقم العملية مطلوب") : undefined,
  };

  const save = () => {
    setTried(true);
    if (!invoice || errors.amount || errors.reference)
      return toast.error(t("تعذّر الحفظ"), { message: t("راجع الحقول المطلوبة وحاول مرة أخرى.") });
    const at = nowIso();
    toast.success(t("تم تسجيل الدفع وإصدار الإيصال"));
    dispatch({
      type: "addPayment",
      invoiceId: invoice.id,
      payment: {
        id: newId("pay"),
        receiptNo: nextReceiptNo(state, at.slice(0, 4)),
        at,
        amount: value,
        method,
        reference: reference.trim(),
        by: displayName,
      },
    });
    onClose();
  };

  return (
    <FormDialog
      open={!!invoice}
      title={invoice ? t("تحصيل الفاتورة {0}", invoice.number) : ""}
      confirmLabel={t("تسجيل الدفع وإصدار إيصال")}
      tone="success"
      onClose={onClose}
      onConfirm={save}
    >
      <TextField
        label={t("المبلغ (ج.م)")}
        required
        dir="ltr"
        inputMode="decimal"
        helper={t("المتبقي {0}", egp(balance))}
        value={amount}
        error={tried ? errors.amount : undefined}
        onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))}
      />
      <Select
        label={t("طريقة الدفع")}
        required
        options={paymentMethods.map((m) => ({ value: m.value, label: m.label }))}
        value={method}
        onChange={(v) => setMethod(v as PaymentMethod)}
      />
      {needsRef && (
        <TextField
          label={t("رقم العملية / المرجع")}
          required
          dir="ltr"
          value={reference}
          error={tried ? errors.reference : undefined}
          onChange={(e) => setReference(e.target.value)}
        />
      )}
    </FormDialog>
  );
}
