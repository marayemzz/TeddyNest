"use client";

import { ArrowLeft2, Messages2, Wallet2 } from "iconsax-react";
import { ButtonLink } from "@/components/ds/Button";
import { EmptyState } from "@/components/ds/EmptyState";
import { InfoGrid, InfoItem } from "@/components/ds/InfoItem";
import { Section } from "@/components/ds/Section";
import { StatisticCard, StatisticRow } from "@/components/ds/StatisticCard";
import { Status } from "@/components/ds/Status";
import l from "@/components/ds/layout.module.css";
import { useAccess, useLookups } from "@/lib/access";
import { egp, invoiceBalance, invoiceStatus, invoiceStatusChip, periodLabel } from "@/lib/billing";
import { reachesChild, unreadFor } from "@/lib/comms";
import { ageLabel, ar, attendanceStatus, fmtDate, fmtDateTime, fmtTime } from "@/lib/format";
import { routes } from "@/lib/routes";
import { todayIso, useStore } from "@/lib/store";
import type { Child } from "@/lib/types";
import { logText } from "../daily/labels";
import { incidentState, typeLabel } from "../incidents/labels";

/** Parent portal home: each child's day, things waiting for the parent, and nursery news. */
export function ParentHome() {
  const { state } = useStore();
  const { visibleChildren, displayName, session } = useAccess();
  const kids = visibleChildren().filter((c) => c.status === "active" || c.status === "on_hold");
  const ids = kids.map((c) => c.id);
  const today = todayIso();
  const phone = session.guardianPhone ?? "";

  if (kids.length === 0) {
    return (
      <EmptyState title="لا يوجد أطفال مرتبطين بحسابك" description="تواصل مع إدارة الحضانة لربط رقم هاتفك بملف طفلك." />
    );
  }

  const news = state.announcements
    .filter((a) => kids.some((c) => reachesChild(a, c)))
    .sort((a, b) => b.at.localeCompare(a.at));
  const unreadNews = news.filter((a) => !a.readBy.includes(phone)).length;
  const toSign = state.incidents.filter((i) => ids.includes(i.childId) && incidentState(i) === "awaiting_ack");
  const due = state.invoices
    .filter((i) => ids.includes(i.childId) && !i.cancelled)
    .reduce((s, i) => s + invoiceBalance(i), 0);

  return (
    <>
      <div className={l.meta}>
        <p className={l.metaText}>
          أهلًا {displayName}، هذا يوم {kids.length === 1 ? kids[0].info.name.split(" ")[0] : "أطفالك"} في الحضانة
        </p>
      </div>

      <StatisticRow>
        <StatisticCard
          title="رسائل جديدة"
          value={ar(unreadFor(state.messages, ids, "parent"))}
          footer="من المعلمات والإدارة"
        />
        <StatisticCard title="إعلانات جديدة" value={ar(unreadNews)} footer="من الحضانة" />
        <StatisticCard title="بلاغات بانتظار توقيعك" value={ar(toSign.length)} footer="حوادث وإصابات" />
        <StatisticCard title="المبلغ المستحق" value={egp(due)} footer="كل الفواتير المفتوحة" />
      </StatisticRow>

      {toSign.length > 0 && (
        <Section title="بانتظار توقيعك">
          <InfoGrid>
            {toSign.map((i) => (
              <InfoItem key={i.id} label={`${fmtDate(i.date)} – ${fmtTime(i.time)}`}>
                <span className={l.group}>
                  {typeLabel(i.type)}: {i.description.slice(0, 60)}
                  <ButtonLink href={routes.incident(i.id)} variant="tertiary" size="medium">
                    عرض وتوقيع
                  </ButtonLink>
                </span>
              </InfoItem>
            ))}
          </InfoGrid>
        </Section>
      )}

      {kids.map((c) => (
        <ChildDay key={c.id} child={c} today={today} />
      ))}

      <Section
        title="آخر الإعلانات"
        actions={
          <ButtonLink
            href="/messages/announcements"
            variant="tertiary"
            icon={<ArrowLeft2 variant="Linear" color="currentColor" />}
            iconPosition="end"
          >
            كل الإعلانات
          </ButtonLink>
        }
      >
        {news.length === 0 ? (
          <p className={l.metaText}>لا توجد إعلانات</p>
        ) : (
          <InfoGrid columns={1}>
            {news.slice(0, 3).map((a) => (
              <InfoItem key={a.id} label={`${fmtDateTime(a.at)}${a.readBy.includes(phone) ? "" : " · جديد"}`}>
                <strong>{a.title}</strong> · {a.body}
              </InfoItem>
            ))}
          </InfoGrid>
        )}
      </Section>
    </>
  );
}

function ChildDay({ child, today }: { child: Child; today: string }) {
  const { state } = useStore();
  const { roomName, teacherOf } = useLookups();
  const rec = state.attendance[today]?.[child.id];
  const logs = state.logs
    .filter((x) => x.childId === child.id && x.date === today)
    .sort((a, b) => a.time.localeCompare(b.time));
  const plans = state.medPlans.filter((p) => p.childId === child.id && p.active && p.from <= today && today <= p.to);
  const doses = state.medDoses.filter((d) => d.date === today && plans.some((p) => p.id === d.planId));
  const invoices = state.invoices
    .filter((i) => i.childId === child.id && !i.cancelled && invoiceBalance(i) > 0)
    .sort((a, b) => a.period.localeCompare(b.period));

  const status = rec?.departure
    ? { label: "انصرف", tone: "cancelled" as const }
    : rec?.arrival
      ? { label: "في الحضانة الآن", tone: "success" as const }
      : rec
        ? attendanceStatus[rec.status]
        : { label: "لم يصل بعد", tone: "default" as const };

  return (
    <Section
      title={child.info.name}
      subheading={`فصل ${roomName(child.info.classId)} · ${ageLabel(child.info.birthDate)} · المعلمة: ${teacherOf(child.info.classId)}`}
      actions={
        <>
          <ButtonLink
            href="/messages"
            variant="secondary"
            size="medium"
            icon={<Messages2 variant="Linear" color="currentColor" />}
          >
            مراسلة المعلمة
          </ButtonLink>
          <ButtonLink href={`/requests/new?type=absence&child=${child.id}`} variant="tertiary" size="medium">
            طلب إذن غياب
          </ButtonLink>
        </>
      }
    >
      <InfoGrid columns={4}>
        <InfoItem label="الحالة اليوم">
          <Status tone={status.tone}>{status.label}</Status>
        </InfoItem>
        <InfoItem label="الوصول">
          {rec?.arrival ? `${fmtTime(rec.arrival)}${rec.arrivedBy ? ` مع ${rec.arrivedBy}` : ""}` : "—"}
        </InfoItem>
        <InfoItem label="الانصراف">
          {rec?.departure ? `${fmtTime(rec.departure)} مع ${rec.pickedUpBy ?? "—"}` : "—"}
        </InfoItem>
        <InfoItem label="الأدوية اليوم">
          {plans.length === 0
            ? "لا يوجد"
            : plans
                .map((p) => {
                  const given = doses.filter((d) => d.planId === p.id && d.status === "given").length;
                  return `${p.name}: ${ar(given)} من ${ar(p.times.length)}`;
                })
                .join("، ")}
        </InfoItem>
      </InfoGrid>

      <InfoGrid>
        {logs.length === 0 ? (
          <InfoItem label="اليوميات">لم تسجل المعلمة يوميات اليوم بعد</InfoItem>
        ) : (
          logs.map((x) => (
            <InfoItem key={x.id} label={fmtTime(x.time)}>
              {logText(x)}
              {x.kind !== "note" && x.note ? ` · ${x.note}` : ""}
            </InfoItem>
          ))
        )}
      </InfoGrid>

      {invoices.length > 0 && (
        <InfoGrid>
          {invoices.map((i) => {
            const s = invoiceStatusChip[invoiceStatus(i, today)];
            return (
              <InfoItem key={i.id} label={`فاتورة ${periodLabel(i.period)}`}>
                <span className={l.group}>
                  {egp(invoiceBalance(i))} مستحق حتى {fmtDate(i.dueDate)}
                  <Status tone={s.tone}>{s.label}</Status>
                  <ButtonLink
                    href={routes.invoice(i.id)}
                    variant="tertiary"
                    size="medium"
                    icon={<Wallet2 variant="Linear" color="currentColor" />}
                  >
                    عرض
                  </ButtonLink>
                </span>
              </InfoItem>
            );
          })}
        </InfoGrid>
      )}
    </Section>
  );
}
