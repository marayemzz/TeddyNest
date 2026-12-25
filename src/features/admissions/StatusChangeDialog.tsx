"use client";

import { t } from "@/lib/i18n";

import { useState } from "react";
import { FormDialog } from "@/components/ds/ConfirmDialog";
import { MessageBubble } from "@/components/ds/Conversation";
import { InfoItem } from "@/components/ds/InfoItem";
import { Select } from "@/components/ds/Select";
import { TextArea } from "@/components/ds/TextField";
import { ToggleList } from "@/components/ds/Toggle";
import { applicationStatus, rejectionReasons } from "@/lib/format";
import type { Application, RejectionReason } from "@/lib/types";

export type StatusAction = "missing_docs" | "waitlist" | "accept" | "reject";

export type StatusChange = {
  action: StatusAction;
  /** Text for the application history. */
  note: string;
  /** Message sent to the guardian, or empty when they are not notified. */
  parentMessage: string;
  requestedDocs: string[];
  rejection?: { reason: RejectionReason; note: string };
};

const reasonOptions = () =>
  (Object.keys(rejectionReasons) as RejectionReason[]).map((value) => ({
    value,
    label: rejectionReasons[value](),
  }));

/**
 * Figma: Confirmation Message (2072:10669) with fields in the body.
 * Every application status change goes through here, so staff see what the
 * guardian will receive (and which documents they will be asked for) before it happens.
 */
export function StatusChangeDialog({
  app,
  action,
  roomName,
  onConfirm,
  onClose,
}: {
  app: Application;
  action: StatusAction | null;
  roomName: string;
  onConfirm: (change: StatusChange) => void;
  onClose: () => void;
}) {
  const missing = app.documents.filter((d) => !d.file).map((d) => d.key);
  const [docs, setDocs] = useState<string[]>(missing);
  const [reason, setReason] = useState<RejectionReason | "">("");
  const [note, setNote] = useState("");
  const [notify, setNotify] = useState(true);

  const target =
    action === "accept"
      ? applicationStatus.accepted
      : action === "reject"
        ? applicationStatus.rejected
        : action
          ? applicationStatus[action]
          : null;
  const docLabels = app.documents.filter((d) => docs.includes(d.key)).map((d) => d.label);
  const guardian = app.guardian.name.split(" ")[0];
  const child = app.child.name.split(" ")[0];

  const message = (() => {
    switch (action) {
      case "missing_docs":
        return t(
          "مرحبًا {0}، نرجو استكمال المستندات التالية لطلب التحاق {1}: {2}. يمكنكم رفعها من رابط الطلب أو تسليمها في الحضانة.",
          guardian,
          child,
          docLabels.join(t("، ")) || "—",
        );
      case "waitlist":
        return t(
          "مرحبًا {0}، تم وضع طلب التحاق {1} في قائمة الانتظار لفصل {2}. سنتواصل معكم فور توفر مكان.",
          guardian,
          child,
          roomName,
        );
      case "accept":
        return t(
          "مرحبًا {0}، يسعدنا قبول {1} في فصل {2}. ستصلكم بيانات الدخول لتطبيق أولياء الأمور وفاتورة التسجيل.",
          guardian,
          child,
          roomName,
        );
      case "reject":
        return (
          t(
            "مرحبًا {0}، نعتذر عن عدم قبول طلب التحاق {1}. السبب: {2}.",
            guardian,
            child,
            reason ? rejectionReasons[reason]() : "—",
          ) + (note.trim() ? ` ${note.trim()}` : "")
        );
      default:
        return "";
    }
  })();

  const title =
    action === "missing_docs"
      ? t("طلب مستندات ناقصة")
      : action === "waitlist"
        ? t("نقل الطلب إلى قائمة الانتظار")
        : action === "accept"
          ? t("قبول الطلب")
          : t("رفض الطلب");

  const confirm = () => {
    const sent = notify ? t(" · تم إرسال رسالة لولي الأمر على {0}", app.guardian.phone) : "";
    const note0 =
      action === "missing_docs"
        ? t("تم طلب مستندات ناقصة: {0}", docLabels.join(t("، ")))
        : action === "waitlist"
          ? t("تم نقل الطلب إلى قائمة الانتظار")
          : action === "reject"
            ? t("تم رفض الطلب · السبب: {0}", reason ? rejectionReasons[reason]() : "")
            : t("تم قبول الطلب");
    onConfirm({
      action: action!,
      note: note0 + sent,
      parentMessage: notify ? message : "",
      requestedDocs: docs,
      rejection: action === "reject" && reason ? { reason, note: note.trim() } : undefined,
    });
  };

  return (
    <FormDialog
      open={action !== null}
      wide
      title={title}
      confirmLabel={title}
      tone={action === "accept" ? "success" : action === "reject" ? "danger" : "confirm"}
      confirmDisabled={(action === "missing_docs" && docs.length === 0) || (action === "reject" && !reason)}
      onConfirm={confirm}
      onClose={onClose}
    >
      <InfoItem label={t("الحالة الجديدة")}>
        {t("{0} ← {1}", applicationStatus[app.status].label, target?.label ?? "")}
      </InfoItem>

      {action === "missing_docs" &&
        app.documents.map((d) => (
          <ToggleList
            key={d.key}
            label={d.label}
            description={d.file ? t("مرفق: {0}", d.file) : t("غير مرفق")}
            checked={docs.includes(d.key)}
            onChange={(on) => setDocs((cur) => (on ? [...cur, d.key] : cur.filter((k) => k !== d.key)))}
          />
        ))}

      {action === "reject" && (
        <>
          <Select
            label={t("سبب الرفض")}
            required
            options={reasonOptions()}
            value={reason}
            onChange={(v) => setReason(v as RejectionReason)}
          />
          <TextArea
            label={t("ملاحظات إضافية لولي الأمر")}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={300}
            showCounter
          />
        </>
      )}

      <ToggleList
        label={t("إرسال رسالة لولي الأمر")}
        description={t("{0} · {1}", app.guardian.name, app.guardian.phone)}
        checked={notify}
        onChange={setNotify}
      />
      {notify && (
        <InfoItem label={t("الرسالة التي ستصل لولي الأمر")}>
          <MessageBubble mine author={t("حضانة تيدي نست")} time={t("الآن")}>
            {message}
          </MessageBubble>
        </InfoItem>
      )}
    </FormDialog>
  );
}
