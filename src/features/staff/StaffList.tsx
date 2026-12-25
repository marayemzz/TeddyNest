"use client";

import { t } from "@/lib/i18n";

import { Add, SearchNormal1 } from "iconsax-react";
import { useState } from "react";
import { ButtonLink } from "@/components/ds/Button";
import { DataTable } from "@/components/ds/DataTable";
import { ItemActions } from "@/components/ds/ItemActions";
import { Section } from "@/components/ds/Section";
import { Select } from "@/components/ds/Select";
import { StatisticCard, StatisticRow } from "@/components/ds/StatisticCard";
import { Status } from "@/components/ds/Status";
import { TextField } from "@/components/ds/TextField";
import l from "@/components/ds/layout.module.css";
import { roleLabel, staffRoleOptions, useAccess, useLookups } from "@/lib/access";
import { ar } from "@/lib/format";
import { routes } from "@/lib/routes";
import { todayIso, useStore } from "@/lib/store";
import type { ClassRoom, Staff } from "@/lib/types";

/** Staff list and the staff-to-child ratio per room, built from the list page pattern. */
export function StaffList() {
  const { state } = useStore();
  const { can } = useAccess();
  const { branchName, roomName, program, branchFilterOptions } = useLookups();
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("all");
  const [branch, setBranch] = useState("all");

  const rows = state.staff.filter(
    (s) =>
      (role === "all" || s.role === role) &&
      (branch === "all" || s.branchId === branch) &&
      (!query.trim() || s.name.includes(query.trim()) || s.phone.includes(query.trim())),
  );
  const active = state.staff.filter((s) => s.active);
  const classroomStaff = active.filter((s) => s.role === "teacher" || s.role === "assistant");
  const day = state.attendance[todayIso()] ?? {};

  const ratioRows = state.rooms.map((r) => {
    const staff = classroomStaff.filter((s) => s.roomIds.includes(r.id));
    const kids = state.children.filter((c) => c.status === "active" && c.info.classId === r.id);
    const present = kids.filter((c) => day[c.id]?.arrival && !day[c.id]?.departure).length;
    const ratio = program(r.programId)?.ratio ?? 0;
    const needed = ratio ? Math.ceil(present / ratio) : 0;
    return { r, staff, enrolled: kids.length, present, ratio, needed };
  });
  const short = ratioRows.filter((x) => x.staff.length < x.needed);

  return (
    <>
      <div className={l.toolbar}>
        <div className={l.filters}>
          <TextField
            frameClassName={l.w328}
            placeholder={t("ابحث بالاسم أو رقم الهاتف")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            endIcon={<SearchNormal1 variant="Linear" color="currentColor" />}
            aria-label={t("بحث")}
          />
          <Select
            options={[{ value: "all", label: t("كل الأدوار") }, ...staffRoleOptions]}
            value={role}
            onChange={setRole}
            className={l.w150}
          />
          <Select options={branchFilterOptions} value={branch} onChange={setBranch} className={l.w150} />
        </div>
        {can("staff", "add") && (
          <div className={l.group}>
            <ButtonLink href="/staff/new" icon={<Add variant="Linear" color="currentColor" />}>
              {t("إضافة موظف")}
            </ButtonLink>
          </div>
        )}
      </div>

      <StatisticRow>
        <StatisticCard
          title={t("الموظفين النشطين")}
          value={ar(active.length)}
          footer={t("في {0} فروع", ar(state.branches.length))}
        />
        <StatisticCard
          title={t("معلمات ومساعدات")}
          value={ar(classroomStaff.length)}
          footer={t("لـ {0} فصول", ar(state.rooms.length))}
        />
        <StatisticCard
          title={t("فصول بدون معلمة")}
          value={ar(ratioRows.filter((x) => x.staff.length === 0).length)}
          footer={t("اربط معلمة بكل فصل")}
        />
        <StatisticCard
          title={t("فصول تحت النسبة الآن")}
          value={ar(short.length)}
          footer={short.length ? short.map((x) => x.r.name).join(t("، ")) : t("كل الفصول ضمن النسبة")}
        />
      </StatisticRow>

      <DataTable<Staff>
        rows={rows}
        rowKey={(s) => s.id}
        empty={t("لا يوجد موظفين مطابقين")}
        columns={[
          { key: "name", header: t("الاسم"), render: (s) => s.name },
          { key: "role", header: t("الدور"), render: (s) => roleLabel(s.role) },
          { key: "branch", header: t("الفرع"), render: (s) => branchName(s.branchId) },
          {
            key: "rooms",
            header: t("الفصول"),
            render: (s) => (s.roomIds.length ? s.roomIds.map(roomName).join(t("، ")) : "—"),
          },
          { key: "phone", header: t("رقم الهاتف"), render: (s) => ar(s.phone) },
          {
            key: "status",
            header: t("الحالة"),
            align: "center",
            render: (s) => (
              <Status tone={s.active ? "success" : "cancelled"}>{s.active ? t("نشط") : t("غير نشط")}</Status>
            ),
          },
          {
            key: "actions",
            header: t("الاجراءات"),
            align: "center",
            width: 120,
            render: (s) => <ItemActions editHref={can("staff", "edit") ? routes.editStaff(s.id) : undefined} />,
          },
        ]}
      />

      <Section
        title={t("نسبة المعلمات للأطفال اليوم")}
        subheading={t("الحضور الحالي مقارنة بالنسبة المحددة لكل برنامج")}
      >
        <DataTable<(typeof ratioRows)[number]>
          rows={ratioRows}
          rowKey={(x) => x.r.id}
          columns={[
            { key: "room", header: t("الفصل"), render: (x) => roomLabelOf(x.r) },
            { key: "staff", header: t("المعلمات"), render: (x) => x.staff.map((s) => s.name).join(t("، ")) || "—" },
            { key: "enrolled", header: t("المسجلين"), align: "center", render: (x) => ar(x.enrolled) },
            { key: "present", header: t("في الحضانة الآن"), align: "center", render: (x) => ar(x.present) },
            { key: "ratio", header: t("النسبة المسموحة"), align: "center", render: (x) => t("١:{0}", ar(x.ratio)) },
            {
              key: "state",
              header: t("الحالة"),
              align: "center",
              render: (x) =>
                x.staff.length < x.needed ? (
                  <Status tone="danger">
                    {t("ناقص")} {ar(x.needed - x.staff.length)}
                  </Status>
                ) : (
                  <Status tone="success">{t("ضمن النسبة")}</Status>
                ),
            },
          ]}
        />
      </Section>
    </>
  );

  function roomLabelOf(r: ClassRoom) {
    return `${r.name} · ${branchName(r.branchId)}`;
  }
}
