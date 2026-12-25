"use client";

import { t } from "@/lib/i18n";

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
      <EmptyState
        title={t("لا يوجد أطفال مرتبطين بحسابك")}
        description={t("تواصل مع إدارة الحضانة لربط رقم هاتفك بملف طفلك.")}
      />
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
          {kids.length === 1
            ? t("أهلًا {0}، هذا يوم {1} في الحضانة", displayName, kids[0].info.name.split(" ")[0])
            : t("أهلًا {0}، هذا يوم أطفالك في الحضانة", displayName)}
        </p>
      </div>

      <StatisticRow>
        <StatisticCard
          title={t("رسائل جديدة")}
          value={ar(unreadFor(state.messages, ids, "parent"))}
          footer={t("من المعلمات والإدارة")}
        />
        <StatisticCard title={t("إعلانات جديدة")} value={ar(unreadNews)} footer={t("من الحضانة")} />
        <StatisticCard title={t("بلاغات بانتظار توقيعك")} value={ar(toSign.length)} footer={t("حوادث وإصابات")} />
        <StatisticCard title={t("المبلغ المستحق")} value={egp(due)} footer={t("كل الفواتير المفتوحة")} />
      </StatisticRow>

      {toSign.length > 0 && (
        <Section title={t("بانتظار توقيعك")}>
          <InfoGrid>
            {toSign.map((i) => (
              <InfoItem key={i.id} label={`${fmtDate(i.date)} – ${fmtTime(i.time)}`}>
                <span className={l.group}>
                  {typeLabel(i.type)}: {i.description.slice(0, 60)}
                  <ButtonLink href={routes.incident(i.id)} variant="tertiary" size="medium">
                    {t("عرض وتوقيع")}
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
        title={t("آخر الإعلانات")}
        actions={
          <ButtonLink
            href="/messages/announcements"
            variant="tertiary"
            icon={<ArrowLeft2 variant="Linear" color="currentColor" className="dirIcon" />}
            iconPosition="end"
          >
            {t("كل الإعلانات")}
          </ButtonLink>
        }
      >
        {news.length === 0 ? (
          <p className={l.metaText}>{t("لا توجد إعلانات")}</p>
        ) : (
          <InfoGrid columns={1}>
            {news.slice(0, 3).map((a) => (
              <InfoItem key={a.id} label={t("{0}{1}", fmtDateTime(a.at), a.readBy.includes(phone) ? "" : t(" · جديد"))}>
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
    ? { label: t("انصرف"), tone: "cancelled" as const }
    : rec?.arrival
      ? { label: t("في الحضانة الآن"), tone: "success" as const }
      : rec
        ? attendanceStatus[rec.status]
        : { label: t("لم يصل بعد"), tone: "default" as const };

  return (
    <Section
      title={child.info.name}
      subheading={t(
        "فصل {0} · {1} · المعلمة: {2}",
        roomName(child.info.classId),
        ageLabel(child.info.birthDate),
        teacherOf(child.info.classId),
      )}
      actions={
        <>
          <ButtonLink
            href="/messages"
            variant="secondary"
            size="medium"
            icon={<Messages2 variant="Linear" color="currentColor" />}
          >
            {t("مراسلة المعلمة")}
          </ButtonLink>
          <ButtonLink href={`/requests/new?type=absence&child=${child.id}`} variant="tertiary" size="medium">
            {t("طلب إذن غياب")}
          </ButtonLink>
        </>
      }
    >
      <InfoGrid columns={4}>
        <InfoItem label={t("الحالة اليوم")}>
          <Status tone={status.tone}>{status.label}</Status>
        </InfoItem>
        <InfoItem label={t("الوصول")}>
          {rec?.arrival ? t("{0}{1}", fmtTime(rec.arrival), rec.arrivedBy ? t(" مع {0}", rec.arrivedBy) : "") : "—"}
        </InfoItem>
        <InfoItem label={t("الانصراف")}>
          {rec?.departure ? t("{0} مع {1}", fmtTime(rec.departure), rec.pickedUpBy ?? "—") : "—"}
        </InfoItem>
        <InfoItem label={t("الأدوية اليوم")}>
          {plans.length === 0
            ? t("لا يوجد")
            : plans
                .map((p) => {
                  const given = doses.filter((d) => d.planId === p.id && d.status === "given").length;
                  return t("{0}: {1} من {2}", p.name, ar(given), ar(p.times.length));
                })
                .join(t("، "))}
        </InfoItem>
      </InfoGrid>

      <InfoGrid>
        {logs.length === 0 ? (
          <InfoItem label={t("اليوميات")}>{t("لم تسجل المعلمة يوميات اليوم بعد")}</InfoItem>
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
              <InfoItem key={i.id} label={t("فاتورة {0}", periodLabel(i.period))}>
                <span className={l.group}>
                  {egp(invoiceBalance(i))} {t("مستحق حتى")} {fmtDate(i.dueDate)}
                  <Status tone={s.tone}>{s.label}</Status>
                  <ButtonLink
                    href={routes.invoice(i.id)}
                    variant="tertiary"
                    size="medium"
                    icon={<Wallet2 variant="Linear" color="currentColor" />}
                  >
                    {t("عرض")}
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
