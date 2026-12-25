"use client";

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
            placeholder="ابحث بالاسم أو رقم الهاتف"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            endIcon={<SearchNormal1 variant="Linear" color="currentColor" />}
            aria-label="بحث"
          />
          <Select
            options={[{ value: "all", label: "كل الأدوار" }, ...staffRoleOptions]}
            value={role}
            onChange={setRole}
            className={l.w150}
          />
          <Select options={branchFilterOptions} value={branch} onChange={setBranch} className={l.w150} />
        </div>
        {can("staff", "add") && (
          <div className={l.group}>
            <ButtonLink href="/staff/new" icon={<Add variant="Linear" color="currentColor" />}>
              إضافة موظف
            </ButtonLink>
          </div>
        )}
      </div>

      <StatisticRow>
        <StatisticCard
          title="الموظفين النشطين"
          value={ar(active.length)}
          footer={`في ${ar(state.branches.length)} فروع`}
        />
        <StatisticCard
          title="معلمات ومساعدات"
          value={ar(classroomStaff.length)}
          footer={`لـ ${ar(state.rooms.length)} فصول`}
        />
        <StatisticCard
          title="فصول بدون معلمة"
          value={ar(ratioRows.filter((x) => x.staff.length === 0).length)}
          footer="اربط معلمة بكل فصل"
        />
        <StatisticCard
          title="فصول تحت النسبة الآن"
          value={ar(short.length)}
          footer={short.length ? short.map((x) => x.r.name).join("، ") : "كل الفصول ضمن النسبة"}
        />
      </StatisticRow>

      <DataTable<Staff>
        rows={rows}
        rowKey={(s) => s.id}
        empty="لا يوجد موظفين مطابقين"
        columns={[
          { key: "name", header: "الاسم", render: (s) => s.name },
          { key: "role", header: "الدور", render: (s) => roleLabel(s.role) },
          { key: "branch", header: "الفرع", render: (s) => branchName(s.branchId) },
          {
            key: "rooms",
            header: "الفصول",
            render: (s) => (s.roomIds.length ? s.roomIds.map(roomName).join("، ") : "—"),
          },
          { key: "phone", header: "رقم الهاتف", render: (s) => ar(s.phone) },
          {
            key: "status",
            header: "الحالة",
            align: "center",
            render: (s) => <Status tone={s.active ? "success" : "cancelled"}>{s.active ? "نشط" : "غير نشط"}</Status>,
          },
          {
            key: "actions",
            header: "الاجراءات",
            align: "center",
            width: 120,
            render: (s) => <ItemActions editHref={can("staff", "edit") ? routes.editStaff(s.id) : undefined} />,
          },
        ]}
      />

      <Section title="نسبة المعلمات للأطفال اليوم" subheading="الحضور الحالي مقارنة بالنسبة المحددة لكل برنامج">
        <DataTable<(typeof ratioRows)[number]>
          rows={ratioRows}
          rowKey={(x) => x.r.id}
          columns={[
            { key: "room", header: "الفصل", render: (x) => roomLabelOf(x.r) },
            { key: "staff", header: "المعلمات", render: (x) => x.staff.map((s) => s.name).join("، ") || "—" },
            { key: "enrolled", header: "المسجلين", align: "center", render: (x) => ar(x.enrolled) },
            { key: "present", header: "في الحضانة الآن", align: "center", render: (x) => ar(x.present) },
            { key: "ratio", header: "النسبة المسموحة", align: "center", render: (x) => `١:${ar(x.ratio)}` },
            {
              key: "state",
              header: "الحالة",
              align: "center",
              render: (x) =>
                x.staff.length < x.needed ? (
                  <Status tone="danger">ناقص {ar(x.needed - x.staff.length)}</Status>
                ) : (
                  <Status tone="success">ضمن النسبة</Status>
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
