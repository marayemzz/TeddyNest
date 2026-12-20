"use client";

import { useSearchParams } from "next/navigation";
import { Breadcrumb } from "@/components/ds/Breadcrumb";
import { Button, ButtonLink } from "@/components/ds/Button";
import { EmptyState } from "@/components/ds/EmptyState";
import { InfoGrid, InfoItem } from "@/components/ds/InfoItem";
import { PageBar } from "@/components/ds/PageBar";
import { Section } from "@/components/ds/Section";
import { StatisticCard, StatisticRow } from "@/components/ds/StatisticCard";
import { Status } from "@/components/ds/Status";
import { ageLabel, ar, fmtDate, months } from "@/lib/format";
import { classes } from "@/lib/seed";
import { useStore } from "@/lib/store";
import { branchName, classLabel } from "../common/options";
import styles from "./ChildProfile.module.css";
import { routes } from "@/lib/routes";

/** Figma: Children – Child Profile (7029:101151). */
export function ChildProfile() {
  const id = useSearchParams().get("id") ?? "";
  const { state, hydrated } = useStore();
  const child = state.children.find((c) => c.id === id);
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

  const teacher = classes.find((k) => k.id === child.info.classId)?.teacher ?? "—";
  const [father, mother] = child.guardians;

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

  return (
    <>
      <PageBar
        backHref="/children"
        start={
          <>
            <Breadcrumb items={[{ label: "الأطفال", href: "/children" }, { label: child.info.name }]} />
            <Status tone="success">{child.info.gender === "female" ? "مسجّلة" : "مسجّل"}</Status>
          </>
        }
        actions={
          <>
            <ButtonLink variant="tertiary" href={`/requests/new?type=early_pickup&child=${child.id}`}>
              تسجيل استلام مبكر
            </ButtonLink>
            <Button variant="secondary" onClick={() => window.print()}>
              طباعة الملف
            </Button>
            <ButtonLink href={routes.editChild(child.id)}>تعديل الملف</ButtonLink>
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
          {father && (
            <>
              <InfoItem label={`ولي الأمر (${father.relation})`}>{father.name}</InfoItem>
              <InfoItem label="رقم الهاتف">{father.phone}</InfoItem>
              <InfoItem label="البريد الإلكتروني">{father.email || "—"}</InfoItem>
            </>
          )}
          {mother && (
            <>
              <InfoItem label={mother.relation}>{mother.name}</InfoItem>
              <InfoItem label="رقم الهاتف">{mother.phone}</InfoItem>
            </>
          )}
          <InfoItem label="رقم طوارئ إضافي">{child.emergencyPhone}</InfoItem>
        </InfoGrid>
      </Section>

      <Section title="الأشخاص المصرح لهم بالاستلام">
        <InfoGrid>
          {child.pickups.map((p) => (
            <InfoItem key={`${p.name}-${p.phone}`} label={p.name}>
              {p.relation} · {p.phone}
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
    </>
  );
}
