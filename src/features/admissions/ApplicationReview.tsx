"use client";

import { t } from "@/lib/i18n";

import { CloseCircle, DocumentText, TickCircle, Timer1 } from "iconsax-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { Breadcrumb } from "@/components/ds/Breadcrumb";
import { Button, ButtonLink } from "@/components/ds/Button";
import { EmptyState } from "@/components/ds/EmptyState";
import { InfoGrid, InfoItem } from "@/components/ds/InfoItem";
import { PageBar } from "@/components/ds/PageBar";
import { Section } from "@/components/ds/Section";
import { Status } from "@/components/ds/Status";
import l from "@/components/ds/layout.module.css";
import {
  ageLabel,
  applicationSourceLabel,
  applicationStatus,
  fmtDate,
  fmtDateTime,
  fmtTime,
  genderLabel,
  rejectionReasons,
} from "@/lib/format";
import { newId, nowIso } from "@/lib/store";
import { StatusChangeDialog, type StatusAction, type StatusChange } from "./StatusChangeDialog";
import { childFromApplication, useStore } from "@/lib/store";
import type { Application } from "@/lib/types";
import { useAccess, useLookups } from "@/lib/access";
import { routes } from "@/lib/routes";
import { useToast } from "@/components/ds/Toast";

/** Figma: Admissions – Application Review (7029:100688) + Overlay / Confirm – Accept application. */
export function ApplicationReview() {
  const id = useSearchParams().get("id") ?? "";
  const router = useRouter();
  const { state, dispatch, hydrated } = useStore();
  const toast = useToast();
  const { roomLabel: classLabel, room } = useLookups();
  const { displayName } = useAccess();
  const [pending, setPending] = useState<StatusAction | null>(null);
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

  const apply = (c: StatusChange) => {
    setPending(null);
    if (c.action === "accept") {
      const branchId = room(app.child.classId)?.branchId ?? state.branches[0]?.id ?? "";
      const base = childFromApplication(app, state.children, branchId);
      const child = { ...base, lifecycle: base.lifecycle.map((e) => ({ ...e, by: displayName })) };
      dispatch({ type: "acceptApplication", id: app.id, child });
      if (c.parentMessage) {
        dispatch({
          type: "sendMessage",
          message: {
            id: newId("msg"),
            childId: child.id,
            from: "staff",
            author: displayName,
            text: c.parentMessage,
            at: nowIso(),
            read: false,
          },
        });
      }
      toast.success(t("تم قبول الطلب وإنشاء ملف الطفل"));
      router.push(routes.child(child.id));
      return;
    }
    const status = c.action === "reject" ? "rejected" : c.action;
    dispatch({
      type: "setApplicationStatus",
      id: app.id,
      status,
      note: c.note,
      patch: c.rejection ? { rejection: c.rejection } : undefined,
    });
    if (status === "rejected") toast.warning(t("تم تحديث حالة الطلب"));
    else toast.success(t("تم تحديث حالة الطلب"));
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
                icon={<DocumentText variant="Linear" color="currentColor" />}
                onClick={() => setPending("missing_docs")}
              >
                {t("طلب مستندات")}
              </Button>
              <Button
                variant="secondary"
                icon={<Timer1 variant="Linear" color="currentColor" />}
                disabled={app.status === "waitlist"}
                onClick={() => setPending("waitlist")}
              >
                {t("قائمة الانتظار")}
              </Button>
              <Button
                variant="success"
                icon={<TickCircle variant="Linear" color="currentColor" />}
                onClick={() => setPending("accept")}
              >
                {t("قبول الطلب")}
              </Button>
              <Button
                variant="error"
                icon={<CloseCircle variant="Linear" color="currentColor" />}
                onClick={() => setPending("reject")}
              >
                {t("رفض الطلب")}
              </Button>
            </>
          )
        }
      />

      <Section title={t("بيانات الطلب")}>
        <InfoGrid>
          <InfoItem label={t("رقم الطلب")}>{app.number}</InfoItem>
          <InfoItem label={t("تاريخ التقديم")}>{fmtDateTime(app.submittedAt)}</InfoItem>
          <InfoItem label={t("مصدر الطلب")}>
            {applicationSourceLabel(app.source)}
            {app.source === "clerk" && app.createdBy ? t(" · بواسطة {0}", app.createdBy) : ""}
          </InfoItem>
          {app.status === "rejected" && app.rejection && (
            <InfoItem label={t("سبب الرفض")}>
              {rejectionReasons[app.rejection.reason]()}
              {app.rejection.note ? ` · ${app.rejection.note}` : ""}
            </InfoItem>
          )}
          {app.status === "missing_docs" && missing.length > 0 && (
            <InfoItem label={t("المستندات الناقصة")}>{missing.map((d) => d.label).join(t("، "))}</InfoItem>
          )}
        </InfoGrid>
      </Section>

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

      <StatusChangeDialog
        key={pending ?? "closed"}
        app={app}
        action={pending}
        roomName={classLabel(app.child.classId)}
        onConfirm={apply}
        onClose={() => setPending(null)}
      />
    </>
  );
}

function DocumentRow({ app, docKey }: { app: Application; docKey: string }) {
  const toast = useToast();
  const { dispatch } = useStore();
  const input = useRef<HTMLInputElement>(null);
  const doc = app.documents.find((d) => d.key === docKey)!;
  const upload = (file: File) => {
    dispatch({
      type: "updateApplication",
      application: { ...app, documents: app.documents.map((d) => (d.key === docKey ? { ...d, file: file.name } : d)) },
      note: t("تم رفع {0}", doc.label),
    });
    toast.success(t("تم رفع {0}", doc.label));
  };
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
