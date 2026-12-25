import { isEn, t } from "@/lib/i18n";
import { ar, monthName } from "./format";
import { lookupsFor } from "./access";
import type { State } from "./store";
import type { Child, FeeItem, Invoice, InvoiceStatus, PaymentMethod } from "./types";
import type { StatusTone } from "@/components/ds/Status";

const egpAr = new Intl.NumberFormat("ar-EG", { maximumFractionDigits: 2 });
const egpEn = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

/** 3800 -> ٣٬٨٠٠ ج.م */
export const egp = (n: number) => (isEn() ? `EGP ${egpEn.format(n)}` : `${egpAr.format(n)} ج.م`);

export const invoiceTotal = (i: Invoice) => i.lines.reduce((s, l) => s + l.amount, 0);
export const invoicePaid = (i: Invoice) => i.payments.reduce((s, p) => s + p.amount, 0);
export const invoiceBalance = (i: Invoice) => Math.max(0, invoiceTotal(i) - invoicePaid(i));

export function invoiceStatus(i: Invoice, today: string): InvoiceStatus {
  if (i.cancelled) return "cancelled";
  const paid = invoicePaid(i);
  if (paid >= invoiceTotal(i)) return "paid";
  if (today > i.dueDate) return "overdue";
  return paid > 0 ? "partial" : "unpaid";
}

export const invoiceStatusChip: Record<InvoiceStatus, { label: string; tone: StatusTone }> = {
  paid: {
    get label() {
      return t("مدفوعة");
    },
    tone: "success",
  },
  partial: {
    get label() {
      return t("مدفوعة جزئيًا");
    },
    tone: "warning",
  },
  unpaid: {
    get label() {
      return t("غير مدفوعة");
    },
    tone: "pending",
  },
  overdue: {
    get label() {
      return t("متأخرة");
    },
    tone: "danger",
  },
  cancelled: {
    get label() {
      return t("ملغاة");
    },
    tone: "cancelled",
  },
};

export const paymentMethods: { value: PaymentMethod; label: string; needsRef: boolean }[] = [
  {
    value: "cash",
    get label() {
      return t("نقدي");
    },
    needsRef: false,
  },
  { value: "instapay", label: "InstaPay", needsRef: true },
  {
    value: "fawry",
    get label() {
      return t("فوري");
    },
    needsRef: true,
  },
  {
    value: "paymob",
    get label() {
      return t("Paymob (بطاقة أو محفظة)");
    },
    needsRef: true,
  },
  {
    value: "transfer",
    get label() {
      return t("تحويل بنكي");
    },
    needsRef: true,
  },
  {
    value: "card",
    get label() {
      return t("بطاقة في الحضانة (POS)");
    },
    needsRef: true,
  },
];

export const methodLabel = (m: PaymentMethod) => paymentMethods.find((x) => x.value === m)?.label ?? m;

export const frequencyLabel: Record<FeeItem["frequency"], string> = {
  get monthly() {
    return t("شهري");
  },
  get term() {
    return t("كل فصل دراسي");
  },
  get once() {
    return t("مرة واحدة عند الالتحاق");
  },
};

export const periodLabel = (period: string) => {
  const [y, m] = period.split("-").map(Number);
  return `${monthName(m - 1)} ${ar(y)}`;
};

/** This month and the next two, as "YYYY-MM". */
export function upcomingPeriods(today: string): string[] {
  const [y, m] = today.split("-").map(Number);
  return [0, 1, 2].map((k) => {
    const d = new Date(y, m - 1 + k, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });
}

const applies = (f: FeeItem, programId: string) => f.programIds.length === 0 || f.programIds.includes(programId);

/** Families are grouped by the primary guardian's phone. */
const familyKey = (c: Child) => (c.guardians.find((g) => g.primary) ?? c.guardians[0])?.phone ?? c.id;

/**
 * Draft invoices for one month: monthly fees, term fees in the month a term starts,
 * one-time fees for a child's first invoice, optional services the family chose,
 * and the sibling discount on monthly tuition for the second child and after.
 */
export function buildInvoices(state: State, period: string, issuedAt: string): Invoice[] {
  const { room } = lookupsFor(state);
  const active = state.children.filter((c) => c.status === "active");
  const already = new Set(state.invoices.filter((i) => i.period === period && !i.cancelled).map((i) => i.childId));
  const termStarts = state.calendar.terms.filter((t) => t.start.slice(0, 7) === period);
  const label = periodLabel(period);
  const monthName = label.split(" ")[0];

  // Order each family's children by enrolment date; the first pays full tuition.
  const families = new Map<string, Child[]>();
  for (const c of [...active].sort((a, b) => a.enrolledAt.localeCompare(b.enrolledAt))) {
    const k = familyKey(c);
    families.set(k, [...(families.get(k) ?? []), c]);
  }

  const numbers = state.invoices.map((i) => i.number);
  const out: Invoice[] = [];
  for (const c of active) {
    if (already.has(c.id)) continue;
    const programId = room(c.info.classId)?.programId ?? "";
    const items = state.feeItems.filter((f) => applies(f, programId) && (!f.optional || c.services?.includes(f.id)));
    const lines = [
      ...items
        .filter((f) => f.frequency === "monthly")
        .map((f) => ({ label: `${f.name} – ${monthName}`, amount: f.amount })),
      ...(termStarts.length
        ? items
            .filter((f) => f.frequency === "term")
            .map((f) => ({ label: `${f.name} – ${termStarts[0].name}`, amount: f.amount }))
        : []),
      ...(state.invoices.some((i) => i.childId === c.id)
        ? []
        : items.filter((f) => f.frequency === "once").map((f) => ({ label: f.name, amount: f.amount }))),
    ];
    const siblingIndex = families.get(familyKey(c))?.indexOf(c) ?? 0;
    const pct = state.billing.siblingDiscountPct;
    if (siblingIndex > 0 && pct > 0) {
      const tuition = items.filter((f) => f.frequency === "monthly" && !f.optional).reduce((s, f) => s + f.amount, 0);
      const discount = Math.round((tuition * pct) / 100);
      if (discount) lines.push({ label: t("خصم الأخوة {0}٪", ar(pct)), amount: -discount });
    }
    if (!lines.length) continue;
    const number = nextSeq(`INV-${period.slice(0, 4)}`, numbers);
    numbers.push(number);
    out.push({
      id: `inv-${number}`,
      number,
      childId: c.id,
      period,
      periodLabel: label,
      issuedAt,
      dueDate: `${period}-${String(Math.min(28, Math.max(1, state.billing.dueDay))).padStart(2, "0")}`,
      lines,
      payments: [],
      cancelled: false,
      note: "",
    });
  }
  return out;
}

/** INV-2026-0507 -> INV-2026-0508: the sequence after the year. */
export function nextSeq(prefix: string, existing: string[]): string {
  const max = existing
    .filter((n) => n.startsWith(`${prefix}-`))
    .reduce((m, n) => Math.max(m, Number(n.slice(prefix.length + 1)) || 0), 0);
  return `${prefix}-${String(max + 1).padStart(4, "0")}`;
}

export function nextReceiptNo(state: State, year: string) {
  return nextSeq(
    `RC-${year}`,
    state.invoices.flatMap((i) => i.payments.map((p) => p.receiptNo)),
  );
}
