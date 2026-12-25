"use client";

import { Add, SearchNormal1 } from "iconsax-react";
import { useState } from "react";
import { ButtonLink } from "@/components/ds/Button";
import { DataTable } from "@/components/ds/DataTable";
import { ItemActions } from "@/components/ds/ItemActions";
import { Select } from "@/components/ds/Select";
import { StatisticCard, StatisticRow } from "@/components/ds/StatisticCard";
import { Status } from "@/components/ds/Status";
import { TextField } from "@/components/ds/TextField";
import l from "@/components/ds/layout.module.css";
import { ageLabel, ar } from "@/lib/format";
import { useStore } from "@/lib/store";
import { childStatus, childStatusOptions } from "../common/options";
import type { Child } from "@/lib/types";
import { useAccess, useLookups } from "@/lib/access";
import { routes } from "@/lib/routes";

/** Children list, built from the Applications List pattern (toolbar + table). */
export function ChildrenList() {
  const { state } = useStore();
  const { roomFilterOptions: classFilterOptions, roomName: className } = useLookups();
  const { visibleChildren, visibleRooms: classes, can, session } = useAccess();
  const [query, setQuery] = useState("");
  const [klass, setKlass] = useState("all");
  const isParent = session.role === "parent";
  const [status, setStatus] = useState(isParent ? "all" : "active");
  const mine = visibleChildren();
  const enrolled = mine.filter((c) => c.status === "active");

  const rows = mine.filter(
    (c) =>
      (klass === "all" || c.info.classId === klass) &&
      (status === "all" || c.status === status) &&
      (!query.trim() ||
        c.info.name.includes(query.trim()) ||
        c.fileNo.toLowerCase().includes(query.trim().toLowerCase())),
  );

  const counts = classes.map((k) => ({
    k,
    n: state.children.filter((c) => c.status === "active" && c.info.classId === k.id).length,
  }));
  const full = counts.filter(({ k, n }) => n >= k.capacity);
  const capacity = classes.reduce((s, k) => s + k.capacity, 0);

  return (
    <>
      <div className={l.toolbar}>
        <div className={l.filters}>
          <TextField
            frameClassName={l.w328}
            placeholder="ابحث باسم الطفل أو رقم الملف"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            endIcon={<SearchNormal1 variant="Linear" color="currentColor" />}
            aria-label="بحث"
          />
          <Select options={classFilterOptions} value={klass} onChange={setKlass} className={l.w150} />
          <Select
            options={[{ value: "all", label: "كل الحالات" }, ...childStatusOptions]}
            value={status}
            onChange={setStatus}
            className={l.w150}
          />
        </div>
        <div className={l.group}>
          {can("admissions", "add") && (
            <ButtonLink href="/admissions/applications/new" icon={<Add variant="Linear" color="currentColor" />}>
              طلب التحاق جديد
            </ButtonLink>
          )}
        </div>
      </div>

      {!isParent && (
        <StatisticRow>
          <StatisticCard
            title="الأطفال المسجلين"
            value={ar(enrolled.length)}
            footer={`في ${ar(classes.length)} فصول`}
          />
          <StatisticCard
            title="المقاعد المتاحة"
            value={ar(Math.max(0, capacity - counts.reduce((n, x) => n + x.n, 0)))}
            footer={`من ${ar(capacity)} مقعد`}
          />
          <StatisticCard
            title="فصول مكتملة"
            value={ar(full.length)}
            footer={full.length ? full.map(({ k }) => k.name).join("، ") : "لا يوجد"}
          />
          <StatisticCard
            title="أطفال لديهم حساسية"
            value={ar(enrolled.filter((c) => c.health.allergies).length)}
            footer="راجع الملف قبل الوجبات"
          />
        </StatisticRow>
      )}

      <DataTable<Child>
        rows={rows}
        rowKey={(c) => c.id}
        empty="لا توجد نتائج مطابقة للبحث"
        columns={[
          { key: "file", header: "رقم الملف", width: 140, render: (c) => c.fileNo },
          { key: "name", header: "اسم الطفل", render: (c) => c.info.name },
          { key: "age", header: "العمر", width: 110, render: (c) => ageLabel(c.info.birthDate) },
          { key: "class", header: "الفصل", width: 120, render: (c) => className(c.info.classId) },
          {
            key: "guardian",
            header: "ولي الأمر",
            render: (c) => (c.guardians.find((g) => g.primary) ?? c.guardians[0])?.name ?? "—",
          },
          {
            key: "status",
            header: "الحالة",
            align: "center",
            width: 130,
            render: (c) => <Status tone={childStatus[c.status].tone}>{childStatus[c.status].label}</Status>,
          },
          {
            key: "allergy",
            header: "الحساسية",
            align: "center",
            render: (c) =>
              c.health.allergies ? (
                <Status tone="warning">{c.health.allergies}</Status>
              ) : (
                <Status tone="cancelled">لا يوجد</Status>
              ),
          },
          {
            key: "actions",
            header: "الاجراءات",
            align: "center",
            width: 140,
            render: (c) => <ItemActions viewHref={routes.child(c.id)} />,
          },
        ]}
      />
    </>
  );
}
