"use client";

import { t } from "@/lib/i18n";

import { TickCircle } from "iconsax-react";
import { useState } from "react";
import { Breadcrumb } from "@/components/ds/Breadcrumb";
import { Button } from "@/components/ds/Button";
import { DataTable } from "@/components/ds/DataTable";
import { PageBar } from "@/components/ds/PageBar";
import { Section } from "@/components/ds/Section";
import { Select } from "@/components/ds/Select";
import { Toggle } from "@/components/ds/Toggle";
import l from "@/components/ds/layout.module.css";
import { areas, permissions, roleLabel, roles, useAccess } from "@/lib/access";
import { ar } from "@/lib/format";
import { defaultPermissions } from "@/lib/seed";
import { useStore } from "@/lib/store";
import type { Area, Permission, RoleKey } from "@/lib/types";
import formStyles from "../admissions/ApplicationForm.module.css";
import styles from "./Settings.module.css";
import { useToast } from "@/components/ds/Toast";

/** Permission matrix: one role at a time, areas × (view, add, edit, approve). */
export function RolesSettings() {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const { can } = useAccess();
  const [role, setRole] = useState<RoleKey>("teacher");
  const [draft, setDraft] = useState(state.permissions);
  const dirty = JSON.stringify(draft) !== JSON.stringify(state.permissions);
  const editable = can("settings", "edit") && role !== "owner";
  const staffCount = state.staff.filter((s) => s.active && s.role === role).length;

  const toggle = (area: Area, perm: Permission, on: boolean) =>
    setDraft((d) => {
      let list = d[role][area].filter((p) => p !== perm);
      if (on) list = [...list, perm];
      // Any action needs "view"; removing "view" removes the rest.
      if (on && perm !== "view" && !list.includes("view")) list.push("view");
      if (!on && perm === "view") list = [];
      return { ...d, [role]: { ...d[role], [area]: list } };
    });

  return (
    <div className={formStyles.form}>
      <PageBar
        start={
          <Breadcrumb items={[{ label: t("الإعدادات"), href: "/settings" }, { label: t("الأدوار والصلاحيات") }]} />
        }
        actions={
          can("settings", "edit") && (
            <>
              <Button
                variant="tertiary"
                onClick={() => setDraft((d) => ({ ...d, [role]: defaultPermissions[role] }))}
                disabled={role === "owner"}
              >
                {t("استعادة الافتراضي لهذا الدور")}
              </Button>
              <Button
                icon={<TickCircle variant="Linear" color="currentColor" />}
                disabled={!dirty}
                onClick={() => {
                  dispatch({ type: "setPermissions", permissions: draft });
                  toast.success(t("تم حفظ التعديلات"));
                }}
              >
                {t("حفظ التغييرات")}
              </Button>
            </>
          )
        }
      />
      <Section
        title={t("مصفوفة الصلاحيات")}
        subheading={t("اختر الدور ثم حدد ما يمكنه فعله في كل قسم. صلاحيات المالك ثابتة.")}
        actions={
          <Select
            options={roles.map((r) => ({ value: r.key, label: r.label }))}
            value={role}
            onChange={(v) => setRole(v as RoleKey)}
            className={l.w328}
          />
        }
      >
        <p className={styles.matrixHint}>
          {roleLabel(role)} · {role === "parent" ? t("كل أولياء الأمور") : t("{0} موظف بهذا الدور", ar(staffCount))}{" "}
          {t("· الاعتماد يعني قبول الطلبات واستثناءات الاستلام")}
        </p>
        <DataTable<(typeof areas)[number]>
          rows={areas}
          rowKey={(a) => a.key}
          columns={[
            { key: "area", header: t("القسم"), render: (a) => a.label },
            ...permissions.map((p) => ({
              key: p.key,
              header: p.label,
              align: "center" as const,
              width: 120,
              render: (a: (typeof areas)[number]) => (
                <span className={styles.matrixCell}>
                  <Toggle
                    label={`${p.label} – ${a.label}`}
                    checked={draft[role][a.key].includes(p.key)}
                    disabled={!editable}
                    onChange={(on) => toggle(a.key, p.key, on)}
                  />
                </span>
              ),
            })),
          ]}
        />
      </Section>
    </div>
  );
}
