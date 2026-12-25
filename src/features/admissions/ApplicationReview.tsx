"use client";

import { t } from "@/lib/i18n";

import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { Breadcrumb } from "@/components/ds/Breadcrumb";
import { Button, ButtonLink } from "@/components/ds/Button";
import { ConfirmDialog } from "@/components/ds/ConfirmDialog";
import { EmptyState } from "@/components/ds/EmptyState";
import { InfoGrid, InfoItem } from "@/components/ds/InfoItem";
import { PageBar } from "@/components/ds/PageBar";
import { Section } from "@/components/ds/Section";
import { Status } from "@/components/ds/Status";
import l from "@/components/ds/layout.module.css";
import { ageLabel, applicationStatus, fmtDate, fmtDateTime, fmtTime, genderLabel } from "@/lib/format";
import { childFromApplication, useStore } from "@/lib/store";
import type { Application } from "@/lib/types";
import { useAccess, useLookups } from "@/lib/access";
import { routes } from "@/lib/routes";

type Pending = "accept" | "reject" | null;

/** Figma: Admissions – Application Review (7029:100688) + Overlay / Confirm – Accept application. */
export function ApplicationReview() {
  const id = useSearchParams().get("id") ?? "";
  const router = useRouter();
  const { state, dispatch, hydrated } = useStore();
  const { roomLabel: classLabel, room } = useLookups();
  const { displayName } = useAccess();
  const [pending, setPending] = useState<Pending>(null);
  const app = state.applications.find((a) => a.id === id);
  if (!hydrated) return null;

  if (!app) {
    return (
      <EmptyState
        title={t("الطلب غير موجود")}
        description={t("ربما تم حذف هذا الطلب أو أن الرابط غير صحيح.")}
        actions={<ButtonLink href="/admissions/applications">{t("العودة لطلبات الالتحاق")}</ButtonLink>}
      />
    );
  }

  const s = applicationStatus[app.status];
  const missing = app.documents.filter((d) => !d.file);
  const closed = app.status === "accepted" || app.status === "rejected" || app.status === "cancelled";

  const accept = () => {
    const branchId = room(app.child.classId)?.branchId ?? state.branches[0]?.id ?? "";
    const base = childFromApplication(app, state.children, branchId);
    const child = { ...base, lifecycle: base.lifecycle.map((e) => ({ ...e, by: displayName })) };
    dispatch({ type: "acceptApplication", id: app.id, child });
    setPending(null);
    router.push(routes.child(child.id));
  };

  const reject = () => {
    dispatch({ type: "setApplicationStatus", id: app.id, status: "rejected", note: t("تم رفض الطلب") });
    setPending(null);
  };

  return (
    <>
      <PageBar
        backHref="/admissions/applications"
        start={
          <>
            <Breadcrumb
              items={[
                { label: t("القبول والتسجيل"), href: "/admissions/applications" },
                { label: t("طلبات الالتحاق"), href: "/admissions/applications" },
                { label: app.child.name },
              ]}
            />
            <Status tone={s.tone}>{s.label}</Status>
          </>
        }
        actions={
          closed ? (
            app.childId ? (
              <ButtonLink href={routes.child(app.childId)}>{t("عرض ملف الطفل")}</ButtonLink>
            ) : null
          ) : (
            <>
              <Button
                variant="tertiary"
                disabled={missing.length === 0}
                onClick={() =>
                  dispatch({
                    type: "setApplicationStatus",
                    id: app.id,
                    status: "missing_docs",
                    note: t("تم طلب مستند ناقص: {0}", missing.map((d) => d.label).join(t("، "))),
                  })
                }
              >
                {t("طلب مستندات")}
              </Button>
              <Button
                variant="secondary"
                disabled={app.status === "waitlist"}
                onClick={() =>
                  dispatch({
                    type: "setApplicationStatus",
                    id: app.id,
                    status: "waitlist",
                    note: t("تم نقل الطلب إلى قائمة الانتظار"),
                  })
                }
              >
                {t("قائمة الانتظار")}
              </Button>
              <Button onClick={() => setPending("accept")}>{t("قبول الطلب")}</Button>
              <Button variant="error" onClick={() => setPending("reject")}>
                {t("رفض الطلب")}
              </Button>
            </>
          )
        }
      />

      <Section title={t("بيانات الطفل")}>
        <InfoGrid>
          <InfoItem label={t("اسم الطفل")}>{app.child.name}</InfoItem>
          <InfoItem label={t("الاسم باللاتيني")}>{app.child.nameEn || "—"}</InfoItem>
          <InfoItem label={t("تاريخ الميلاد")}>
            {fmtDate(app.child.birthDate)} ({ageLabel(app.child.birthDate)})
          </InfoItem>
          <InfoItem label={t("النوع")}>{genderLabel[app.child.gender]}</InfoItem>
          <InfoItem label={t("الجنسية")}>{app.child.nationality || "—"}</InfoItem>
          <InfoItem label={t("الفصل المطلوب")}>{classLabel(app.child.classId)}</InfoItem>
        </InfoGrid>
      </Section>

      <Section title={t("بيانات ولي الأمر")}>
        <InfoGrid>
          <InfoItem label={t("اسم ولي الأمر")}>{app.guardian.name}</InfoItem>
          <InfoItem label={t("صلة القرابة")}>{app.guardian.relation}</InfoItem>
          <InfoItem label={t("رقم الهاتف")}>{app.guardian.phone}</InfoItem>
          <InfoItem label={t("البريد الإلكتروني")}>{app.guardian.email || "—"}</InfoItem>
          <InfoItem label={t("الرقم القومي")}>{app.guardian.nationalId || "—"}</InfoItem>
          <InfoItem label={t("العنوان")}>{app.guardian.address || "—"}</InfoItem>
        </InfoGrid>
      </Section>

      <Section title={t("الصحة والحساسية")}>
        <InfoGrid>
          <InfoItem label={t("فصيلة الدم")}>{app.health.bloodType || "—"}</InfoItem>
          <InfoItem label={t("الحساسية")}>{app.health.allergies || t("لا يوجد")}</InfoItem>
          <InfoItem label={t("الأدوية المنتظمة")}>{app.health.medications || t("لا يوجد")}</InfoItem>
        </InfoGrid>
      </Section>

      {app.visit.requested && (
        <Section title={t("زيارة الحضانة")}>
          <InfoGrid>
            <InfoItem label={t("تاريخ الزيارة")}>{fmtDate(app.visit.date)}</InfoItem>
            <InfoItem label={t("موعد الزيارة")}>{fmtTime(app.visit.time)}</InfoItem>
            <InfoItem label={t("ملاحظات للإدارة")}>{app.visit.notes || "—"}</InfoItem>
          </InfoGrid>
        </Section>
      )}

      <Section title={t("المستندات المرفقة")}>
        {app.documents.map((d) => (
          <DocumentRow key={d.key} app={app} docKey={d.key} />
        ))}
      </Section>

      <Section title={t("سجل الطلب")}>
        {app.history.map((h, i) => (
          <InfoItem key={i} label={fmtDateTime(h.at)}>
            {h.text}
          </InfoItem>
        ))}
      </Section>

      <ConfirmDialog
        open={pending === "accept"}
        title={t("قبول الطلب؟")}
        message={t("هل تريد قبول طلب التحاق {0}؟ سيتم إنشاء ملف الطفل وحساب ولي الأمر.", app.child.name)}
        confirmLabel={t("قبول الطلب")}
        onConfirm={accept}
        onClose={() => setPending(null)}
      />
      <ConfirmDialog
        open={pending === "reject"}
        title={t("رفض الطلب؟")}
        message={t("هل تريد رفض طلب التحاق {0}؟", app.child.name)}
        confirmLabel={t("رفض الطلب")}
        onConfirm={reject}
        onClose={() => setPending(null)}
      />
    </>
  );
}

function DocumentRow({ app, docKey }: { app: Application; docKey: string }) {
  const { dispatch } = useStore();
  const input = useRef<HTMLInputElement>(null);
  const doc = app.documents.find((d) => d.key === docKey)!;
  const upload = (file: File) =>
    dispatch({
      type: "updateApplication",
      application: { ...app, documents: app.documents.map((d) => (d.key === docKey ? { ...d, file: file.name } : d)) },
      note: t("تم رفع {0}", doc.label),
    });
  return (
    <div className={l.docRow}>
      <InfoItem label={doc.label}>{doc.file ?? t("لم يتم الرفع بعد")}</InfoItem>
      <div className={l.group}>
        {!doc.file && (
          <>
            <Button variant="tertiary" size="medium" onClick={() => input.current?.click()}>
              {t("رفع الملف")}
            </Button>
            <input
              ref={input}
              type="file"
              hidden
              accept="image/*,application/pdf"
              onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
            />
          </>
        )}
        <Status tone={doc.file ? "success" : "warning"}>{doc.file ? t("تم الرفع") : t("ناقص")}</Status>
      </div>
    </div>
  );
}
