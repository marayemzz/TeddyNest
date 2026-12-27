"use client";

import { t } from "@/lib/i18n";

import { ArrowSwapHorizontal, Clock, Edit2, Printer, Repeat } from "iconsax-react";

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
import { ageLabel, ar, fmtDate, fmtDateTime, fmtTime, monthName } from "@/lib/format";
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
import { useToast } from "@/components/ds/Toast";

/** Figma: Children – Child Profile (7029:101151). */
export function ChildProfile() {
  const id = useSearchParams().get("id") ?? "";
  const { state, hydrated, dispatch } = useStore();
  const toast = useToast();
  const { branchName, roomLabel: classLabel, teacherOf, roomName } = useLookups();
  const { can, visibleChildren, displayName } = useAccess();
  const [dialog, setDialog] = useState<"status" | "transfer" | null>(null);
  const child = visibleChildren().find((c) => c.id === id);
  if (!hydrated) return null;
  if (!child) {
    return (
      <EmptyState
        title={t("الطفل غير موجود")}
        description={t("ربما تم حذف هذا الملف أو أن الرابط غير صحيح.")}
        actions={<ButtonLink href="/children">{t("العودة لقائمة الأطفال")}</ButtonLink>}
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
      what: t("الحالة: {0}", childStatus[e.status].label),
      reason: e.reason,
      by: e.by,
    })),
    ...child.transfers.map((tr, i) => ({
      key: `t${i}`,
      at: tr.at,
      what: t("نقل من {0} إلى {1}", roomName(tr.from), roomName(tr.to)),
      reason: tr.reason,
      by: tr.by,
    })),
  ].sort((a, b) => b.at.localeCompare(a.at));

  return (
    <>
      <PageBar
        backHref="/children"
        start={
          <>
            <Breadcrumb items={[{ label: t("الأطفال"), href: "/children" }, { label: child.info.name }]} />
            <Status tone={childStatus[child.status].tone}>{childStatus[child.status].label}</Status>
          </>
        }
        actions={
          <>
            {can("requests", "add") && (
              <ButtonLink
                variant="tertiary"
                icon={<Clock variant="Linear" color="currentColor" />}
                href={`/requests/new?type=early_pickup&child=${child.id}`}
              >
                {t("تسجيل استلام مبكر")}
              </ButtonLink>
            )}
            <Button
              variant="secondary"
              icon={<Printer variant="Linear" color="currentColor" />}
              onClick={() => window.print()}
            >
              {t("طباعة الملف")}
            </Button>
            {can("children", "edit") && (
              <>
                <Button
                  variant="secondary"
                  icon={<ArrowSwapHorizontal variant="Linear" color="currentColor" />}
                  onClick={() => setDialog("transfer")}
                >
                  {t("نقل لفصل آخر")}
                </Button>
                <Button
                  variant="secondary"
                  icon={<Repeat variant="Linear" color="currentColor" />}
                  onClick={() => setDialog("status")}
                >
                  {t("تغيير الحالة")}
                </Button>
                <ButtonLink href={routes.editChild(child.id)} icon={<Edit2 variant="Linear" color="currentColor" />}>
                  {t("تعديل الملف")}
                </ButtonLink>
              </>
            )}
          </>
        }
      />

      <Section title={t("البيانات الأساسية")}>
        <InfoGrid>
          <InfoItem label={t("رقم الملف")}>{child.fileNo}</InfoItem>
          <InfoItem label={t("تاريخ الميلاد")}>
            {fmtDate(child.info.birthDate)} ({ageLabel(child.info.birthDate)})
          </InfoItem>
          <InfoItem label={t("تاريخ الالتحاق")}>{fmtDate(child.enrolledAt)}</InfoItem>
          <InfoItem label={t("الفصل")}>{classLabel(child.info.classId)}</InfoItem>
          <InfoItem label={t("المعلمة المسؤولة")}>{teacher}</InfoItem>
          <InfoItem label={t("الفرع")}>{branchName(child.branch)}</InfoItem>
        </InfoGrid>
      </Section>

      <Section title={t("الصحة والحساسية")}>
        <InfoGrid>
          <InfoItem label={t("الحساسية")}>
            {child.health.allergies ? <span className={styles.alert}>⚠️ {child.health.allergies}</span> : t("لا يوجد")}
          </InfoItem>
          <InfoItem label={t("فصيلة الدم")}>{child.health.bloodType || "—"}</InfoItem>
          <InfoItem label={t("الأدوية المنتظمة")}>{child.health.medications || t("لا يوجد")}</InfoItem>
          {child.health.notes && <InfoItem label={t("ملاحظات صحية")}>{child.health.notes}</InfoItem>}
        </InfoGrid>
      </Section>

      <Section title={t("أولياء الأمور وأرقام الطوارئ")}>
        <InfoGrid>
          {child.guardians.map((g) => (
            <InfoItem
              key={`${g.name}-${g.phone}`}
              label={g.primary ? t("ولي الأمر الأساسي ({0})", g.relation) : g.relation}
            >
              <span className={styles.inline}>
                {g.name} · {g.phone}
                {g.noPickup && <Status tone="danger">{t("غير مسموح بالاستلام")}</Status>}
              </span>
            </InfoItem>
          ))}
          <InfoItem label={t("رقم طوارئ إضافي")}>{child.emergencyPhone}</InfoItem>
          {child.custodyNotes && <InfoItem label={t("ملاحظات الحضانة والولاية")}>{child.custodyNotes}</InfoItem>}
        </InfoGrid>
      </Section>

      <Section title={t("الأشخاص المصرح لهم بالاستلام")}>
        <InfoGrid>
          {child.pickups.map((p) => (
            <InfoItem key={`${p.name}-${p.phone}`} label={p.name}>
              {p.relation} · {p.phone}
              {p.nationalId ? t(" · رقم قومي {0}", ar(p.nationalId)) : t(" · الرقم القومي غير مسجل")}
            </InfoItem>
          ))}
        </InfoGrid>
      </Section>

      <Section title={t("الحضور هذا الشهر")}>
        <StatisticRow>
          <StatisticCard title={t("أيام الحضور")} value={ar(present)} footer={t("من {0} يوم دراسي", ar(days.length))} />
          <StatisticCard title={t("أيام الغياب")} value={ar(absent)} footer={t("بإذن وبدون إذن")} />
          <StatisticCard title={t("أيام التأخير")} value={ar(late)} footer={t("وصول بعد ٨:٣٠ ص")} />
          <StatisticCard
            title={t("نسبة الحضور")}
            value={t("{0}٪", ar(rate))}
            footer={`${monthName(now.getMonth())} ${ar(now.getFullYear())}`}
          />
        </StatisticRow>
      </Section>

      {can("daily") && (
        <Section title={t("يوميات اليوم")} subheading={fmtDate(todayIso())}>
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
            <p className={styles.muted}>{t("لم تسجل يوميات اليوم بعد")}</p>
          )}
        </Section>
      )}

      {can("medication") && activeMeds.length > 0 && (
        <Section title={t("الأدوية السارية")}>
          <InfoGrid>
            {activeMeds.map((p) => (
              <InfoItem key={p.id} label={`${p.name} · ${p.dose}`}>
                {p.times.map(fmtTime).join(t("، "))} {t("· حتى")} {fmtDate(p.to)} {t("· موافقة")} {p.consentBy}
              </InfoItem>
            ))}
          </InfoGrid>
        </Section>
      )}

      {can("incidents") && incidents.length > 0 && (
        <Section title={t("الحوادث والإصابات")}>
          <DataTable<(typeof incidents)[number]>
            rows={incidents}
            rowKey={(i) => i.id}
            columns={[
              {
                key: "num",
                header: t("رقم البلاغ"),
                width: 130,
                render: (i) => <Link href={routes.incident(i.id)}>{i.number}</Link>,
              },
              { key: "at", header: t("التاريخ"), render: (i) => `${fmtDate(i.date)} – ${fmtTime(i.time)}` },
              { key: "type", header: t("النوع"), render: (i) => typeLabel(i.type) },
              {
                key: "st",
                header: t("ولي الأمر"),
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
        <Section title={t("الحساب المالي")} subheading={t("المتبقي {0}", egp(balance))}>
          <DataTable<(typeof invoices)[number]>
            rows={invoices}
            rowKey={(i) => i.id}
            empty={t("لا توجد فواتير")}
            columns={[
              {
                key: "num",
                header: t("رقم الفاتورة"),
                width: 160,
                render: (i) => <Link href={routes.invoice(i.id)}>{i.number}</Link>,
              },
              { key: "period", header: t("الفترة"), render: (i) => i.periodLabel },
              { key: "total", header: t("الإجمالي"), render: (i) => egp(invoiceTotal(i)) },
              { key: "bal", header: t("المتبقي"), render: (i) => egp(invoiceBalance(i)) },
              {
                key: "st",
                header: t("الحالة"),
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

      <Section title={t("سجل الحالة والنقل")}>
        <DataTable<HistoryRow>
          rows={history}
          rowKey={(h) => h.key}
          columns={[
            { key: "at", header: t("التاريخ"), width: 200, render: (h) => fmtDateTime(h.at) },
            { key: "what", header: t("الإجراء"), render: (h) => h.what },
            { key: "reason", header: t("السبب"), render: (h) => h.reason || "—" },
            { key: "by", header: t("بواسطة"), render: (h) => h.by },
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
          toast.success(t("تم تغيير حالة الطفل"));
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
          toast.success(t("تم نقل الطفل للفصل الجديد"));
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
  const toast = useToast();
  const [status, setStatus] = useState<ChildStatus>(current === "active" ? "on_hold" : "active");
  const [reason, setReason] = useState("");
  const [tried, setTried] = useState(false);
  return (
    <FormDialog
      open={open}
      title={t("تغيير حالة الطفل")}
      confirmLabel={t("حفظ الحالة")}
      onClose={onClose}
      onConfirm={() => {
        setTried(true);
        if (!reason.trim() || status === current)
          return toast.error(t("تعذّر الحفظ"), { message: t("راجع الحقول المطلوبة وحاول مرة أخرى.") });
        onSave(status, reason.trim());
      }}
    >
      <Select
        label={t("الحالة الجديدة")}
        required
        options={childStatusOptions.filter((o) => o.value !== current)}
        value={status}
        onChange={(v) => setStatus(v as ChildStatus)}
      />
      {status !== "active" && (
        <Status tone="warning">{t("الطفل غير النشط لا يظهر في الحضور ولا يُحسب في سعة الفصل")}</Status>
      )}
      <TextArea
        label={t("السبب")}
        required
        value={reason}
        error={tried && !reason.trim() ? t("اكتب سبب تغيير الحالة") : undefined}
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
  const toast = useToast();
  const [to, setTo] = useState("");
  const [reason, setReason] = useState("");
  const [tried, setTried] = useState(false);
  const target = options.find((o) => o.value === to);
  return (
    <FormDialog
      open={open}
      wide
      title={t("نقل الطفل لفصل آخر")}
      confirmLabel={t("تأكيد النقل")}
      onClose={onClose}
      onConfirm={() => {
        setTried(true);
        if (!to || !reason.trim() || target?.full || to === current)
          return toast.error(t("تعذّر الحفظ"), { message: t("راجع الحقول المطلوبة وحاول مرة أخرى.") });
        onSave(to, reason.trim());
      }}
    >
      <Select
        label={t("الفصل الجديد")}
        required
        options={options}
        value={to}
        error={tried && !to ? t("اختر الفصل") : target?.full ? t("هذا الفصل مكتمل العدد") : undefined}
        onChange={setTo}
      />
      <TextArea
        label={t("سبب النقل")}
        required
        value={reason}
        error={tried && !reason.trim() ? t("اكتب سبب النقل") : undefined}
        onChange={(e) => setReason(e.target.value)}
      />
    </FormDialog>
  );
}
