"use client";

import { Add, TickCircle, Trash } from "iconsax-react";
import { useState } from "react";
import { Breadcrumb } from "@/components/ds/Breadcrumb";
import { Button } from "@/components/ds/Button";
import { PageBar } from "@/components/ds/PageBar";
import { FieldRow, Section } from "@/components/ds/Section";
import { Select } from "@/components/ds/Select";
import { TextField } from "@/components/ds/TextField";
import { ToggleList } from "@/components/ds/Toggle";
import { ageRangeLabel, useAccess } from "@/lib/access";
import { frequencyLabel } from "@/lib/billing";
import { ar } from "@/lib/format";
import { newId, useStore } from "@/lib/store";
import type { BillingSettings, FeeFrequency, FeeItem } from "@/lib/types";
import formStyles from "../admissions/ApplicationForm.module.css";
import styles from "../settings/Settings.module.css";

const frequencyOptions = (Object.keys(frequencyLabel) as FeeFrequency[]).map((k) => ({
  value: k,
  label: frequencyLabel[k],
}));

/** Fee items in EGP per program, plus sibling discount, due day and late fee. */
export function FeeSettings() {
  const { state, dispatch } = useStore();
  const { can } = useAccess();
  const [items, setItems] = useState<FeeItem[]>(state.feeItems);
  const [billing, setBilling] = useState<BillingSettings>(state.billing);
  const [tried, setTried] = useState(false);
  const dirty =
    JSON.stringify(items) !== JSON.stringify(state.feeItems) ||
    JSON.stringify(billing) !== JSON.stringify(state.billing);
  const editable = can("billing", "edit");
  const set = (id: string, patch: Partial<FeeItem>) =>
    setItems((list) => list.map((f) => (f.id === id ? { ...f, ...patch } : f)));
  const invalid = items.some((f) => !f.name.trim() || !(f.amount > 0));

  const programOptions = [
    { value: "all", label: "كل البرامج" },
    ...state.programs.map((p) => ({ value: p.id, label: `${p.name} (${ageRangeLabel(p)})` })),
  ];

  return (
    <div className={formStyles.form}>
      <PageBar
        start={<Breadcrumb items={[{ label: "الرسوم والفواتير", href: "/billing" }, { label: "بنود الرسوم" }]} />}
        actions={
          editable && (
            <Button
              icon={<TickCircle variant="Linear" color="currentColor" />}
              disabled={!dirty}
              onClick={() => {
                setTried(true);
                if (invalid) return;
                dispatch({ type: "setBilling", billing, feeItems: items });
              }}
            >
              حفظ التغييرات
            </Button>
          )
        }
      />

      <Section
        title="بنود الرسوم"
        subheading="المبالغ بالجنيه المصري. البند الاختياري يُضاف فقط للأطفال المشتركين فيه من ملف الطفل"
        actions={
          editable && (
            <Button
              variant="secondary"
              size="medium"
              icon={<Add variant="Linear" color="currentColor" />}
              onClick={() =>
                setItems((l) => [
                  ...l,
                  { id: newId("fee"), name: "", amount: 0, frequency: "monthly", programIds: [], optional: false },
                ])
              }
            >
              إضافة بند
            </Button>
          )
        }
      >
        {tried && invalid && <p className={styles.error}>اكتب اسم ومبلغ كل بند</p>}
        {items.map((f) => (
          <div key={f.id} className={styles.line}>
            <div className={formStyles.form}>
              <FieldRow columns={4}>
                <TextField
                  label="البند"
                  required
                  disabled={!editable}
                  value={f.name}
                  onChange={(e) => set(f.id, { name: e.target.value })}
                />
                <TextField
                  label="المبلغ (ج.م)"
                  required
                  dir="ltr"
                  inputMode="numeric"
                  disabled={!editable}
                  value={f.amount ? String(f.amount) : ""}
                  onChange={(e) => set(f.id, { amount: Number(e.target.value.replace(/\D/g, "")) || 0 })}
                />
                <Select
                  label="التكرار"
                  options={frequencyOptions}
                  disabled={!editable}
                  value={f.frequency}
                  onChange={(v) => set(f.id, { frequency: v as FeeFrequency })}
                />
                <Select
                  label="البرنامج"
                  options={programOptions}
                  disabled={!editable}
                  value={f.programIds[0] ?? "all"}
                  onChange={(v) => set(f.id, { programIds: v === "all" ? [] : [v] })}
                />
              </FieldRow>
              <ToggleList
                label="بند اختياري"
                description="مثل الباص: يدفعه المشتركون فقط"
                disabled={!editable}
                checked={f.optional}
                onChange={(v) => set(f.id, { optional: v })}
              />
            </div>
            {editable && (
              <span className={styles.remove}>
                <Button
                  variant="error"
                  iconOnly
                  aria-label="حذف"
                  icon={<Trash variant="Linear" color="currentColor" />}
                  onClick={() => setItems((l) => l.filter((x) => x.id !== f.id))}
                />
              </span>
            )}
          </div>
        ))}
      </Section>

      <Section title="قواعد الفوترة">
        <FieldRow>
          <Select
            label="خصم الأخ الثاني وما بعده"
            disabled={!editable}
            options={[0, 5, 10, 15, 20, 25, 50].map((n) => ({ value: String(n), label: n ? `${ar(n)}٪` : "بدون خصم" }))}
            value={String(billing.siblingDiscountPct)}
            onChange={(v) => setBilling((b) => ({ ...b, siblingDiscountPct: Number(v) }))}
          />
          <Select
            label="يوم الاستحقاق من كل شهر"
            disabled={!editable}
            options={Array.from({ length: 28 }, (_, i) => ({ value: String(i + 1), label: `يوم ${ar(i + 1)}` }))}
            value={String(billing.dueDay)}
            onChange={(v) => setBilling((b) => ({ ...b, dueDay: Number(v) }))}
          />
          <TextField
            label="غرامة التأخير (ج.م)"
            dir="ltr"
            inputMode="numeric"
            disabled={!editable}
            value={String(billing.lateFee)}
            onChange={(e) => setBilling((b) => ({ ...b, lateFee: Number(e.target.value.replace(/\D/g, "")) || 0 }))}
          />
        </FieldRow>
      </Section>
    </div>
  );
}
