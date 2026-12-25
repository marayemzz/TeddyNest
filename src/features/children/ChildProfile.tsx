"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { FormDialog } from "@/components/ds/ConfirmDialog";
import { DataTable } from "@/components/ds/DataTable";
import { Select } from "@/components/ds/Select";
import { TextArea } from "@/components/ds/TextField";
import { Breadcrumb } from "@/components/ds/Breadcrumb";
import { Button, ButtonLink } from "@/components/ds/Button";
import { EmptyState } from "@/components/ds/EmptyState";
import { InfoGrid, InfoItem } from "@/components/ds/InfoItem";
import { PageBar } from "@/components/ds/PageBar";
import { Section } from "@/components/ds/Section";
import { StatisticCard, StatisticRow } from "@/components/ds/StatisticCard";
import { Status } from "@/components/ds/Status";
import { ageLabel, ar, fmtDate, fmtDateTime, fmtTime, months } from "@/lib/format";
import Link from "next/link";
import { useStore } from "@/lib/store";
import { useAccess, useLookups } from "@/lib/access";
import { egp, invoiceBalance, invoiceStatus, invoiceStatusChip, invoiceTotal } from "@/lib/billing";
import { todayIso } from "@/lib/store";
import { logText } from "../daily/labels";
import { incidentState, incidentStateChip, typeLabel } from "../incidents/labels";
import type { ChildStatus } from "@/lib/types";
import { childStatus, childStatusOptions } from "../common/options";
import styles from "./ChildProfile.module.css";
import { routes } from "@/lib/routes";

/** Figma: Children – Child Profile (7029:101151). */
export function ChildProfile() {
  const id = useSearchParams().get("id") ?? "";
  const { state, hydrated, dispatch } = useStore();
  const { branchName, roomLabel: classLabel, teacherOf, roomName } = useLookups();
  const { can, visibleChildren, displayName } = useAccess();
  const [dialog, setDialog] = useState<"status" | "transfer" | null>(null);
  const child = visibleChildren().find((c) => c.id === id);
  if (!hydrated) return null;
  if (!child) {
    return (
      <EmptyState
        title="الطفل غير موجود"
        description="ربما تم حذف هذا الملف أو أن الرابط غير صحيح."
        actions={<ButtonLink href="/children">العودة لقائمة الأطفال</ButtonLink>}
      />
    );
  }

  const teacher = teacherOf(child.info.classId);

  // Attendance this month from the attendance book.
  const now = new Date();
  const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const days = Object.entries(state.attendance)
    .filter(([d]) => d.startsWith(monthKey))
    .map(([, day]) => day[child.id])
    .filter(Boolean);
  const present = days.filter((d) => d.status === "present" || d.status === "late").length;
  const late = days.filter((d) => d.status === "late").length;
  const absent = days.filter((d) => d.status === "absent" || d.status === "excused").length;
  const rate = days.length ? Math.round((present / days.length) * 100) : 0;

  const today = todayIso();
  const todayLogs = state.logs
    .filter((x) => x.childId === child.id && x.date === today)
    .sort((a, b) => a.time.localeCompare(b.time));
  const activeMeds = state.medPlans.filter(
    (p) => p.childId === child.id && p.active && p.from <= today && today <= p.to,
  );
  const incidents = state.incidents.filter((i) => i.childId === child.id).sort((a, b) => b.date.localeCompare(a.date));
  const invoices = state.invoices
    .filter((i) => i.childId === child.id && !i.cancelled)
    .sort((a, b) => b.period.localeCompare(a.period));
  const balance = invoices.reduce((s, i) => s + invoiceBalance(i), 0);

  const history: HistoryRow[] = [
    ...child.lifecycle.map((e, i) => ({
      key: `l${i}`,
      at: e.at,
      what: `الحالة: ${childStatus[e.status].label}`,
      reason: e.reason,
      by: e.by,
    })),
    ...child.transfers.map((t, i) => ({
      key: `t${i}`,
      at: t.at,
      what: `نقل من ${roomName(t.from)} إلى ${roomName(t.to)}`,
      reason: t.reason,
      by: t.by,
    })),
  ].sort((a, b) => b.at.localeCompare(a.at));

  return (
    <>
      <PageBar
        backHref="/children"
        start={
          <>
            <Breadcrumb items={[{ label: "الأطفال", href: "/children" }, { label: child.info.name }]} />
            <Status tone={childStatus[child.status].tone}>{childStatus[child.status].label}</Status>
          </>
        }
        actions={
          <>
            {can("requests", "add") && (
              <ButtonLink variant="tertiary" href={`/requests/new?type=early_pickup&child=${child.id}`}>
                تسجيل استلام مبكر
              </ButtonLink>
            )}
            <Button variant="secondary" onClick={() => window.print()}>
              طباعة الملف
            </Button>
            {can("children", "edit") && (
              <>
                <Button variant="secondary" onClick={() => setDialog("transfer")}>
                  نقل لفصل آخر
                </Button>
                <Button variant="secondary" onClick={() => setDialog("status")}>
                  تغيير الحالة
                </Button>
                <ButtonLink href={routes.editChild(child.id)}>تعديل الملف</ButtonLink>
              </>
            )}
          </>
        }
      />

      <Section title="البيانات الأساسية">
        <InfoGrid>
          <InfoItem label="رقم الملف">{child.fileNo}</InfoItem>
          <InfoItem label="تاريخ الميلاد">
            {fmtDate(child.info.birthDate)} ({ageLabel(child.info.birthDate)})
          </InfoItem>
          <InfoItem label="تاريخ الالتحاق">{fmtDate(child.enrolledAt)}</InfoItem>
          <InfoItem label="الفصل">{classLabel(child.info.classId)}</InfoItem>
          <InfoItem label="المعلمة المسؤولة">{teacher}</InfoItem>
          <InfoItem label="الفرع">{branchName(child.branch)}</InfoItem>
        </InfoGrid>
      </Section>

      <Section title="الصحة والحساسية">
        <InfoGrid>
          <InfoItem label="الحساسية">
            {child.health.allergies ? <span className={styles.alert}>⚠️ {child.health.allergies}</span> : "لا يوجد"}
          </InfoItem>
          <InfoItem label="فصيلة الدم">{child.health.bloodType || "—"}</InfoItem>
          <InfoItem label="الأدوية المنتظمة">{child.health.medications || "لا يوجد"}</InfoItem>
          {child.health.notes && <InfoItem label="ملاحظات صحية">{child.health.notes}</InfoItem>}
        </InfoGrid>
      </Section>

      <Section title="أولياء الأمور وأرقام الطوارئ">
        <InfoGrid>
          {child.guardians.map((g) => (
            <InfoItem key={`${g.name}-${g.phone}`} label={g.primary ? `ولي الأمر الأساسي (${g.relation})` : g.relation}>
              <span className={styles.inline}>
                {g.name} · {g.phone}
                {g.noPickup && <Status tone="danger">غير مسموح بالاستلام</Status>}
              </span>
            </InfoItem>
          ))}
          <InfoItem label="رقم طوارئ إضافي">{child.emergencyPhone}</InfoItem>
          {child.custodyNotes && <InfoItem label="ملاحظات الحضانة والولاية">{child.custodyNotes}</InfoItem>}
        </InfoGrid>
      </Section>

      <Section title="الأشخاص المصرح لهم بالاستلام">
        <InfoGrid>
          {child.pickups.map((p) => (
            <InfoItem key={`${p.name}-${p.phone}`} label={p.name}>
              {p.relation} · {p.phone}
              {p.nationalId ? ` · رقم قومي ${ar(p.nationalId)}` : " · الرقم القومي غير مسجل"}
            </InfoItem>
          ))}
        </InfoGrid>
      </Section>

      <Section title="الحضور هذا الشهر">
        <StatisticRow>
          <StatisticCard title="أيام الحضور" value={ar(present)} footer={`من ${ar(days.length)} يوم دراسي`} />
          <StatisticCard title="أيام الغياب" value={ar(absent)} footer="بإذن وبدون إذن" />
          <StatisticCard title="أيام التأخير" value={ar(late)} footer="وصول بعد ٨:٣٠ ص" />
          <StatisticCard
            title="نسبة الحضور"
            value={`${ar(rate)}٪`}
            footer={`${months[now.getMonth()]} ${ar(now.getFullYear())}`}
          />
        </StatisticRow>
      </Section>

      {can("daily") && (
        <Section title="يوميات اليوم" subheading={fmtDate(todayIso())}>
          {todayLogs.length ? (
            <InfoGrid>
              {todayLogs.map((x) => (
                <InfoItem key={x.id} label={fmtTime(x.time)}>
                  {logText(x)}
                  {x.kind !== "note" && x.note ? ` · ${x.note}` : ""}
                </InfoItem>
              ))}
            </InfoGrid>
          ) : (
            <p className={styles.muted}>لم تسجل يوميات اليوم بعد</p>
          )}
        </Section>
      )}

      {can("medication") && activeMeds.length > 0 && (
        <Section title="الأدوية السارية">
          <InfoGrid>
            {activeMeds.map((p) => (
              <InfoItem key={p.id} label={`${p.name} · ${p.dose}`}>
                {p.times.map(fmtTime).join("، ")} · حتى {fmtDate(p.to)} · موافقة {p.consentBy}
              </InfoItem>
            ))}
          </InfoGrid>
        </Section>
      )}

      {can("incidents") && incidents.length > 0 && (
        <Section title="الحوادث والإصابات">
          <DataTable<(typeof incidents)[number]>
            rows={incidents}
            rowKey={(i) => i.id}
            columns={[
              {
                key: "num",
                header: "رقم البلاغ",
                width: 130,
                render: (i) => <Link href={routes.incident(i.id)}>{i.number}</Link>,
              },
              { key: "at", header: "التاريخ", render: (i) => `${fmtDate(i.date)} – ${fmtTime(i.time)}` },
              { key: "type", header: "النوع", render: (i) => typeLabel(i.type) },
              {
                key: "st",
                header: "ولي الأمر",
                align: "center",
                render: (i) => (
                  <Status tone={incidentStateChip[incidentState(i)].tone}>
                    {incidentStateChip[incidentState(i)].label}
                  </Status>
                ),
              },
            ]}
          />
        </Section>
      )}

      {can("billing") && (
        <Section title="الحساب المالي" subheading={`المتبقي ${egp(balance)}`}>
          <DataTable<(typeof invoices)[number]>
            rows={invoices}
            rowKey={(i) => i.id}
            empty="لا توجد فواتير"
            columns={[
              {
                key: "num",
                header: "رقم الفاتورة",
                width: 160,
                render: (i) => <Link href={routes.invoice(i.id)}>{i.number}</Link>,
              },
              { key: "period", header: "الفترة", render: (i) => i.periodLabel },
              { key: "total", header: "الإجمالي", render: (i) => egp(invoiceTotal(i)) },
              { key: "bal", header: "المتبقي", render: (i) => egp(invoiceBalance(i)) },
              {
                key: "st",
                header: "الحالة",
                align: "center",
                render: (i) => (
                  <Status tone={invoiceStatusChip[invoiceStatus(i, todayIso())].tone}>
                    {invoiceStatusChip[invoiceStatus(i, todayIso())].label}
                  </Status>
                ),
              },
            ]}
          />
        </Section>
      )}

      <Section title="سجل الحالة والنقل">
        <DataTable<HistoryRow>
          rows={history}
          rowKey={(h) => h.key}
          columns={[
            { key: "at", header: "التاريخ", width: 200, render: (h) => fmtDateTime(h.at) },
            { key: "what", header: "الإجراء", render: (h) => h.what },
            { key: "reason", header: "السبب", render: (h) => h.reason || "—" },
            { key: "by", header: "بواسطة", render: (h) => h.by },
          ]}
        />
      </Section>

      <StatusDialog
        key={`s-${dialog}`}
        open={dialog === "status"}
        current={child.status}
        onClose={() => setDialog(null)}
        onSave={(status, reason) => {
          dispatch({ type: "setChildStatus", id: child.id, status, reason, by: displayName });
          setDialog(null);
        }}
      />
      <TransferDialog
        key={`t-${dialog}`}
        open={dialog === "transfer"}
        current={child.info.classId}
        options={state.rooms
          .filter((r) => r.id !== child.info.classId)
          .map((r) => {
            const n = state.children.filter((c) => c.status === "active" && c.info.classId === r.id).length;
            return {
              value: r.id,
              label: `${classLabel(r.id)} · ${branchName(r.branchId)} · ${ar(n)}/${ar(r.capacity)}`,
              full: n >= r.capacity,
            };
          })}
        onClose={() => setDialog(null)}
        onSave={(to, reason) => {
          dispatch({ type: "transferChild", id: child.id, to, reason, by: displayName });
          setDialog(null);
        }}
      />
    </>
  );
}

type HistoryRow = { key: string; at: string; what: string; reason: string; by: string };

function StatusDialog({
  open,
  current,
  onClose,
  onSave,
}: {
  open: boolean;
  current: ChildStatus;
  onClose: () => void;
  onSave: (s: ChildStatus, reason: string) => void;
}) {
  const [status, setStatus] = useState<ChildStatus>(current === "active" ? "on_hold" : "active");
  const [reason, setReason] = useState("");
  const [tried, setTried] = useState(false);
  return (
    <FormDialog
      open={open}
      title="تغيير حالة الطفل"
      confirmLabel="حفظ الحالة"
      onClose={onClose}
      onConfirm={() => {
        setTried(true);
        if (!reason.trim() || status === current) return;
        onSave(status, reason.trim());
      }}
    >
      <Select
        label="الحالة الجديدة"
        required
        options={childStatusOptions.filter((o) => o.value !== current)}
        value={status}
        onChange={(v) => setStatus(v as ChildStatus)}
      />
      {status !== "active" && <Status tone="warning">الطفل غير النشط لا يظهر في الحضور ولا يُحسب في سعة الفصل</Status>}
      <TextArea
        label="السبب"
        required
        value={reason}
        error={tried && !reason.trim() ? "اكتب سبب تغيير الحالة" : undefined}
        onChange={(e) => setReason(e.target.value)}
      />
    </FormDialog>
  );
}

function TransferDialog({
  open,
  current,
  options,
  onClose,
  onSave,
}: {
  open: boolean;
  current: string;
  options: { value: string; label: string; full: boolean }[];
  onClose: () => void;
  onSave: (to: string, reason: string) => void;
}) {
  const [to, setTo] = useState("");
  const [reason, setReason] = useState("");
  const [tried, setTried] = useState(false);
  const target = options.find((o) => o.value === to);
  return (
    <FormDialog
      open={open}
      wide
      title="نقل الطفل لفصل آخر"
      confirmLabel="تأكيد النقل"
      onClose={onClose}
      onConfirm={() => {
        setTried(true);
        if (!to || !reason.trim() || target?.full || to === current) return;
        onSave(to, reason.trim());
      }}
    >
      <Select
        label="الفصل الجديد"
        required
        options={options}
        value={to}
        error={tried && !to ? "اختر الفصل" : target?.full ? "هذا الفصل مكتمل العدد" : undefined}
        onChange={setTo}
      />
      <TextArea
        label="سبب النقل"
        required
        value={reason}
        error={tried && !reason.trim() ? "اكتب سبب النقل" : undefined}
        onChange={(e) => setReason(e.target.value)}
      />
    </FormDialog>
  );
}
