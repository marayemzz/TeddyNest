"use client";

import { useState } from "react";
import { FormDialog } from "@/components/ds/ConfirmDialog";
import { Select } from "@/components/ds/Select";
import { TextField } from "@/components/ds/TextField";
import { useAccess } from "@/lib/access";
import { egp, invoiceBalance, nextReceiptNo, paymentMethods } from "@/lib/billing";
import { newId, nowIso, useStore } from "@/lib/store";
import type { Invoice, PaymentMethod } from "@/lib/types";

/** Record a payment against an invoice. A reference is required for anything but cash. */
export function PaymentDialog({ invoice, onClose }: { invoice: Invoice | null; onClose: () => void }) {
  const { state, dispatch } = useStore();
  const { displayName } = useAccess();
  const balance = invoice ? invoiceBalance(invoice) : 0;
  const [amount, setAmount] = useState(String(balance || ""));
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [reference, setReference] = useState("");
  const [tried, setTried] = useState(false);
  const needsRef = paymentMethods.find((m) => m.value === method)?.needsRef ?? false;
  const value = Number(amount) || 0;

  const errors = {
    amount: value <= 0 ? "اكتب المبلغ" : value > balance ? `أكبر من المتبقي (${egp(balance)})` : undefined,
    reference: needsRef && !reference.trim() ? "رقم العملية مطلوب" : undefined,
  };

  const save = () => {
    setTried(true);
    if (!invoice || errors.amount || errors.reference) return;
    const at = nowIso();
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
      title={invoice ? `تحصيل الفاتورة ${invoice.number}` : ""}
      confirmLabel="تسجيل الدفع وإصدار إيصال"
      onClose={onClose}
      onConfirm={save}
    >
      <TextField
        label="المبلغ (ج.م)"
        required
        dir="ltr"
        inputMode="decimal"
        helper={`المتبقي ${egp(balance)}`}
        value={amount}
        error={tried ? errors.amount : undefined}
        onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))}
      />
      <Select
        label="طريقة الدفع"
        required
        options={paymentMethods.map((m) => ({ value: m.value, label: m.label }))}
        value={method}
        onChange={(v) => setMethod(v as PaymentMethod)}
      />
      {needsRef && (
        <TextField
          label="رقم العملية / المرجع"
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
