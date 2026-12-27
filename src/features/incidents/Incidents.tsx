"use client";

import { t } from "@/lib/i18n";

import { Add, Printer, SearchNormal1, TickCircle } from "iconsax-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Breadcrumb } from "@/components/ds/Breadcrumb";
import { Button, ButtonLink } from "@/components/ds/Button";
import { DataTable } from "@/components/ds/DataTable";
import { DateField } from "@/components/ds/DateField";
import { EmptyState } from "@/components/ds/EmptyState";
import { InfoGrid, InfoItem } from "@/components/ds/InfoItem";
import { ItemActions } from "@/components/ds/ItemActions";
import { PageBar } from "@/components/ds/PageBar";
import { FieldRow, Section } from "@/components/ds/Section";
import { Select } from "@/components/ds/Select";
import { StatisticCard, StatisticRow } from "@/components/ds/StatisticCard";
import { Status } from "@/components/ds/Status";
import { TextArea, TextField } from "@/components/ds/TextField";
import { ToggleList } from "@/components/ds/Toggle";
import l from "@/components/ds/layout.module.css";
import { useAccess, useLookups } from "@/lib/access";
import { nextSeq } from "@/lib/billing";
import { ar, fmtDate, fmtDateTime, fmtTime } from "@/lib/format";
import { routes } from "@/lib/routes";
import { newId, nowIso, todayIso, useStore } from "@/lib/store";
import type { Incident } from "@/lib/types";
import { nowSlot, timeOptions } from "../common/options";
import formStyles from "../admissions/ApplicationForm.module.css";
import { incidentState, incidentStateChip, incidentTypes, severity, severityOptions, typeLabel } from "./labels";
import { useToast } from "@/components/ds/Toast";

/** Incident and injury log, with parent notification and acknowledgement. */
export function IncidentsList() {
  const { state } = useStore();
  const { visibleChildren, can } = useAccess();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const mine = new Map(visibleChildren().map((c) => [c.id, c]));
  const name = (id: string) => mine.get(id)?.info.name ?? "—";
  const all = state.incidents.filter((i) => mine.has(i.childId));
  const rows = all
    .filter(
      (i) =>
        (filter === "all" || incidentState(i) === filter) &&
        (!query.trim() || name(i.childId).includes(query.trim()) || i.number.includes(query.trim())),
    )
    .sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`));
  const today = todayIso();
  const month = today.slice(0, 7);

  return (
    <>
      <div className={l.toolbar}>
        <div className={l.filters}>
          <TextField
            frameClassName={l.w328}
            placeholder={t("ابحث باسم الطفل أو رقم البلاغ")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            endIcon={<SearchNormal1 variant="Linear" color="currentColor" />}
            aria-label={t("بحث")}
          />
          <Select
            options={[
              { value: "all", label: t("كل الحالات") },
              ...Object.entries(incidentStateChip).map(([value, s]) => ({ value, label: s.label })),
            ]}
            value={filter}
            onChange={setFilter}
            className={l.w328}
          />
        </div>
        {can("incidents", "add") && (
          <div className={l.group}>
            <ButtonLink href="/incidents/new" icon={<Add variant="Linear" color="currentColor" />}>
              {t("تسجيل حادثة")}
            </ButtonLink>
          </div>
        )}
      </div>

      <StatisticRow>
        <StatisticCard
          title={t("حوادث اليوم")}
          value={ar(all.filter((i) => i.date === today).length)}
          footer={fmtDate(today)}
        />
        <StatisticCard
          title={t("بانتظار ولي الأمر")}
          value={ar(all.filter((i) => ["not_notified", "awaiting_ack"].includes(incidentState(i))).length)}
          footer={t("إبلاغ أو توقيع")}
        />
        <StatisticCard
          title={t("خطيرة هذا الشهر")}
          value={ar(all.filter((i) => i.severity === "serious" && i.date.startsWith(month)).length)}
          footer={t("تحتاج متابعة الإدارة")}
        />
        <StatisticCard title={t("مغلقة")} value={ar(all.filter((i) => i.closed).length)} footer={t("من كل البلاغات")} />
      </StatisticRow>

      <DataTable<Incident>
        rows={rows}
        rowKey={(i) => i.id}
        empty={t("لا توجد بلاغات")}
        columns={[
          { key: "num", header: t("رقم البلاغ"), width: 120, render: (i) => i.number },
          { key: "child", header: t("الطفل"), render: (i) => name(i.childId) },
          { key: "at", header: t("التاريخ"), render: (i) => `${fmtDate(i.date)} – ${fmtTime(i.time)}` },
          { key: "type", header: t("النوع"), render: (i) => typeLabel(i.type) },
          {
            key: "sev",
            header: t("الدرجة"),
            align: "center",
            render: (i) => <Status tone={severity[i.severity].tone}>{severity[i.severity].label}</Status>,
          },
          {
            key: "state",
            header: t("ولي الأمر"),
            align: "center",
            render: (i) => {
              const s = incidentStateChip[incidentState(i)];
              return <Status tone={s.tone}>{s.label}</Status>;
            },
          },
          {
            key: "actions",
            header: t("الاجراءات"),
            align: "center",
            width: 110,
            render: (i) => <ItemActions viewHref={routes.incident(i.id)} />,
          },
        ]}
      />
    </>
  );
}

export function IncidentForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { state, dispatch } = useStore();
  const toast = useToast();
  const { visibleChildren, displayName } = useAccess();
  const { roomName } = useLookups();
  const kids = visibleChildren().filter((c) => c.status === "active");
  const [i, setI] = useState<Incident>(() => ({
    id: newId("inc"),
    number: nextSeq(
      "INC",
      state.incidents.map((x) => x.number),
    ),
    childId: params.get("child") ?? "",
    date: todayIso(),
    time: nowSlot(),
    type: "injury",
    severity: "minor",
    location: "",
    description: "",
    actionTaken: "",
    reportedBy: displayName,
    witnesses: "",
    closed: false,
  }));
  const [notify, setNotify] = useState(true);
  const [tried, setTried] = useState(false);
  const set = (patch: Partial<Incident>) => setI((x) => ({ ...x, ...patch }));
  const errors = {
    child: !i.childId ? t("اختر الطفل") : undefined,
    description: !i.description.trim() ? t("اكتب ما حدث") : undefined,
    action: !i.actionTaken.trim() ? t("اكتب الإجراء الذي تم") : undefined,
  };

  const save = () => {
    setTried(true);
    if (Object.values(errors).some(Boolean)) {
      toast.error(t("تعذّر الحفظ"), { message: t("راجع الحقول المطلوبة وحاول مرة أخرى.") });
      return;
    }
    toast.success(t("تم حفظ البلاغ"));
    dispatch({
      type: "upsert",
      collection: "incidents",
      item: { ...i, parentNotifiedAt: notify ? nowIso() : undefined },
    });
    router.push(routes.incident(i.id));
  };
  const err = (k: keyof typeof errors) => (tried ? errors[k] : undefined);

  return (
    <form
      className={formStyles.form}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <PageBar
        backHref="/incidents"
        start={
          <Breadcrumb items={[{ label: t("الحوادث والإصابات"), href: "/incidents" }, { label: t("تسجيل حادثة") }]} />
        }
        actions={
          <>
            <Button variant="tertiary" onClick={() => router.back()}>
              {t("الغاء")}
            </Button>
            <Button type="submit" icon={<TickCircle variant="Linear" color="currentColor" />}>
              {t("حفظ البلاغ")}
            </Button>
          </>
        }
      />
      <Section title={t("بيانات الحادثة")}>
        <FieldRow>
          <Select
            label={t("الطفل")}
            required
            options={kids.map((c) => ({ value: c.id, label: `${c.info.name} · ${roomName(c.info.classId)}` }))}
            value={i.childId}
            error={err("child")}
            onChange={(v) => set({ childId: v })}
          />
          <DateField label={t("التاريخ")} required value={i.date} onChange={(v) => set({ date: v })} />
          <Select label={t("الوقت")} required options={timeOptions} value={i.time} onChange={(v) => set({ time: v })} />
        </FieldRow>
        <FieldRow>
          <Select
            label={t("النوع")}
            required
            options={incidentTypes}
            value={i.type}
            onChange={(v) => set({ type: v as Incident["type"] })}
          />
          <Select
            label={t("الدرجة")}
            required
            options={severityOptions}
            value={i.severity}
            onChange={(v) => set({ severity: v as Incident["severity"] })}
          />
          <TextField
            label={t("المكان")}
            placeholder={t("الفصل، الحديقة، الحمام…")}
            value={i.location}
            onChange={(e) => set({ location: e.target.value })}
          />
        </FieldRow>
        <TextArea
          label={t("ماذا حدث")}
          required
          showCounter
          value={i.description}
          error={err("description")}
          onChange={(e) => set({ description: e.target.value })}
        />
        <TextArea
          label={t("الإجراء الذي تم")}
          required
          showCounter
          value={i.actionTaken}
          error={err("action")}
          onChange={(e) => set({ actionTaken: e.target.value })}
        />
        <FieldRow columns={2}>
          <TextField label={t("سجّله")} value={i.reportedBy} disabled />
          <TextField label={t("الشهود")} value={i.witnesses} onChange={(e) => set({ witnesses: e.target.value })} />
        </FieldRow>
        <ToggleList
          label={t("إبلاغ ولي الأمر الآن")}
          description={t("يظهر البلاغ في حساب ولي الأمر ليطلع عليه ويوقع")}
          checked={notify}
          onChange={setNotify}
        />
      </Section>
    </form>
  );
}

export function IncidentView() {
  const id = useSearchParams().get("id") ?? "";
  const { state, dispatch } = useStore();
  const toast = useToast();
  const { visibleChildren, can, session, displayName } = useAccess();
  const { roomName } = useLookups();
  const inc = state.incidents.find((x) => x.id === id);
  const child = inc ? visibleChildren().find((c) => c.id === inc.childId) : undefined;
  if (!inc || !child) {
    return (
      <EmptyState
        title={t("البلاغ غير موجود")}
        actions={<ButtonLink href="/incidents">{t("العودة للحوادث")}</ButtonLink>}
      />
    );
  }
  const st = incidentStateChip[incidentState(inc)];
  const isParent = session.role === "parent";

  return (
    <>
      <PageBar
        backHref="/incidents"
        start={
          <>
            <Breadcrumb items={[{ label: t("الحوادث والإصابات"), href: "/incidents" }, { label: inc.number }]} />
            <Status tone={st.tone}>{st.label}</Status>
          </>
        }
        actions={
          <>
            <Button
              variant="secondary"
              icon={<Printer variant="Linear" color="currentColor" />}
              onClick={() => window.print()}
            >
              {t("طباعة")}
            </Button>
            {!isParent && can("incidents", "edit") && !inc.parentNotifiedAt && !inc.closed && (
              <Button
                variant="secondary"
                onClick={() => {
                  dispatch({ type: "notifyIncident", id: inc.id, at: nowIso() });
                  toast.info(t("تم إبلاغ ولي الأمر"));
                }}
              >
                {t("إبلاغ ولي الأمر")}
              </Button>
            )}
            {!isParent && can("incidents", "edit") && !inc.closed && (
              <Button
                variant="secondary"
                onClick={() => {
                  dispatch({ type: "closeIncident", id: inc.id });
                  toast.success(t("تم إغلاق البلاغ"));
                }}
              >
                {t("إغلاق البلاغ")}
              </Button>
            )}
            {isParent && can("incidents", "approve") && inc.parentNotifiedAt && !inc.parentAckAt && (
              <Button
                icon={<TickCircle variant="Linear" color="currentColor" />}
                onClick={() => {
                  dispatch({ type: "ackIncident", id: inc.id, at: nowIso(), by: displayName });
                  toast.success(t("تم توقيع البلاغ"));
                }}
              >
                {t("اطلعت على البلاغ")}
              </Button>
            )}
          </>
        }
      />
      <Section title={t("بلاغ {0}", typeLabel(inc.type))}>
        <InfoGrid>
          <InfoItem label={t("الطفل")}>
            <Link href={routes.child(child.id)}>{child.info.name}</Link>
          </InfoItem>
          <InfoItem label={t("الفصل")}>{roomName(child.info.classId)}</InfoItem>
          <InfoItem label={t("التاريخ والوقت")}>
            {fmtDate(inc.date)} – {fmtTime(inc.time)}
          </InfoItem>
          <InfoItem label={t("الدرجة")}>
            <Status tone={severity[inc.severity].tone}>{severity[inc.severity].label}</Status>
          </InfoItem>
          <InfoItem label={t("المكان")}>{inc.location || "—"}</InfoItem>
          <InfoItem label={t("سجّله")}>{inc.reportedBy}</InfoItem>
          <InfoItem label={t("الشهود")}>{inc.witnesses || "—"}</InfoItem>
        </InfoGrid>
      </Section>
      <Section title={t("التفاصيل")}>
        <InfoGrid columns={1}>
          <InfoItem label={t("ماذا حدث")}>{inc.description}</InfoItem>
          <InfoItem label={t("الإجراء الذي تم")}>{inc.actionTaken}</InfoItem>
        </InfoGrid>
      </Section>
      <Section title={t("إبلاغ ولي الأمر")}>
        <InfoGrid>
          <InfoItem label={t("تم الإبلاغ")}>
            {inc.parentNotifiedAt ? fmtDateTime(inc.parentNotifiedAt) : t("لم يتم بعد")}
          </InfoItem>
          <InfoItem label={t("اطلع ووقّع")}>
            {inc.parentAckAt ? `${inc.parentAckBy} · ${fmtDateTime(inc.parentAckAt)}` : t("لم يوقع بعد")}
          </InfoItem>
        </InfoGrid>
      </Section>
    </>
  );
}
