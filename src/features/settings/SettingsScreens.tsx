"use client";

import { t } from "@/lib/i18n";

import { Refresh2, TickCircle, Trash } from "iconsax-react";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Breadcrumb } from "@/components/ds/Breadcrumb";
import { Button, ButtonLink } from "@/components/ds/Button";
import { ConfirmDialog } from "@/components/ds/ConfirmDialog";
import { PageBar } from "@/components/ds/PageBar";
import { Section } from "@/components/ds/Section";
import { useAccess } from "@/lib/access";
import { resetStore, startBlank, useStore, type State } from "@/lib/store";
import {
  BranchesEditor,
  CalendarEditor,
  InstitutionEditor,
  ProgramsEditor,
  RoomsEditor,
  branchErrors,
  calendarErrors,
  institutionErrors,
  programErrors,
  roomErrors,
} from "./editors";
import formStyles from "../admissions/ApplicationForm.module.css";
import l from "@/components/ds/layout.module.css";
import { useToast } from "@/components/ds/Toast";

function SettingsFrame({
  title,
  dirty,
  onSave,
  children,
}: {
  title: string;
  dirty: boolean;
  onSave: () => void;
  children: ReactNode;
}) {
  const { can } = useAccess();
  const [saved, setSaved] = useState(false);
  return (
    <div className={formStyles.form}>
      <PageBar
        start={<Breadcrumb items={[{ label: t("الإعدادات"), href: "/settings" }, { label: title }]} />}
        actions={
          can("settings", "edit") ? (
            <Button
              icon={<TickCircle variant="Linear" color="currentColor" />}
              disabled={!dirty}
              onClick={() => {
                onSave();
                setSaved(true);
              }}
            >
              {dirty ? t("حفظ التغييرات") : saved ? t("تم الحفظ") : t("حفظ التغييرات")}
            </Button>
          ) : undefined
        }
      />
      {children}
    </div>
  );
}

/** Local draft of part of the store, saved with one button. */
function useDraft<K extends keyof State>(key: K) {
  const { state } = useStore();
  const [draft, setDraft] = useState<State[K]>(state[key]);
  const [tried, setTried] = useState(false);
  return { draft, setDraft, dirty: JSON.stringify(draft) !== JSON.stringify(state[key]), tried, setTried };
}

export function InstitutionSettings() {
  const { dispatch } = useStore();
  const toast = useToast();
  const router = useRouter();
  const d = useDraft("institution");
  const [confirm, setConfirm] = useState<"demo" | "blank" | null>(null);
  return (
    <SettingsFrame
      title={t("بيانات الحضانة")}
      dirty={d.dirty}
      onSave={() => {
        d.setTried(true);
        if (Object.values(institutionErrors(d.draft)).some(Boolean))
          return toast.error(t("تعذّر الحفظ"), { message: t("راجع الحقول المطلوبة وحاول مرة أخرى.") });
        dispatch({ type: "setInstitution", institution: d.draft });
        toast.success(t("تم حفظ التعديلات"));
      }}
    >
      <InstitutionEditor value={d.draft} onChange={d.setDraft} showErrors={d.tried} />
      <Section title={t("البيانات التجريبية")} subheading={t("البيانات محفوظة في هذا المتصفح فقط حتى يتم ربط الخادم")}>
        <div className={l.group}>
          <ButtonLink variant="secondary" href="/setup">
            {t("تشغيل معالج الإعداد")}
          </ButtonLink>
          <Button
            variant="secondary"
            icon={<Refresh2 variant="Linear" color="currentColor" />}
            onClick={() => setConfirm("demo")}
          >
            {t("استعادة البيانات التجريبية")}
          </Button>
          <Button
            variant="error"
            icon={<Trash variant="Linear" color="currentColor" />}
            onClick={() => setConfirm("blank")}
          >
            {t("البدء بحضانة فارغة")}
          </Button>
        </div>
      </Section>
      <ConfirmDialog
        open={confirm !== null}
        title={confirm === "blank" ? t("البدء بحضانة فارغة؟") : t("استعادة البيانات التجريبية؟")}
        message={
          confirm === "blank"
            ? t("سيتم حذف كل البيانات من هذا المتصفح وفتح معالج الإعداد من البداية.")
            : t("سيتم استبدال كل التغييرات بالبيانات التجريبية الأصلية.")
        }
        confirmLabel={confirm === "blank" ? t("حذف والبدء") : t("استعادة")}
        tone={confirm === "blank" ? "danger" : "confirm"}
        onClose={() => setConfirm(null)}
        onConfirm={() => {
          if (confirm === "blank") {
            startBlank(dispatch);
            toast.warning(t("تم حذف البيانات"), { message: t("ابدأ إعداد الحضانة من جديد.") });
            router.push("/setup");
          } else {
            resetStore(dispatch);
            toast.info(t("تمت استعادة البيانات التجريبية"));
            router.push("/");
          }
          setConfirm(null);
        }}
      />
    </SettingsFrame>
  );
}

export function BranchSettings() {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const d = useDraft("branches");
  return (
    <SettingsFrame
      title={t("الفروع")}
      dirty={d.dirty}
      onSave={() => {
        d.setTried(true);
        if (branchErrors(d.draft))
          return toast.error(t("تعذّر الحفظ"), { message: t("راجع الحقول المطلوبة وحاول مرة أخرى.") });
        dispatch({ type: "saveSettings", data: { branches: d.draft } });
        toast.success(t("تم حفظ التعديلات"));
      }}
    >
      <BranchesEditor
        value={d.draft}
        onChange={d.setDraft}
        showErrors={d.tried}
        locked={(id) => (state.rooms.some((r) => r.branchId === id) ? t("لا يمكن حذف فرع به فصول") : undefined)}
      />
    </SettingsFrame>
  );
}

export function RoomSettings() {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const programs = useDraft("programs");
  const rooms = useDraft("rooms");
  const tried = programs.tried || rooms.tried;
  const enrolled = (id: string) => state.children.filter((c) => c.status === "active" && c.info.classId === id).length;
  return (
    <SettingsFrame
      title={t("البرامج والفصول")}
      dirty={programs.dirty || rooms.dirty}
      onSave={() => {
        programs.setTried(true);
        rooms.setTried(true);
        if (programErrors(programs.draft) || roomErrors(rooms.draft))
          return toast.error(t("تعذّر الحفظ"), { message: t("راجع الحقول المطلوبة وحاول مرة أخرى.") });
        if (rooms.draft.some((r) => enrolled(r.id) > r.capacity))
          return toast.error(t("تعذّر الحفظ"), { message: t("سعة أحد الفصول أقل من عدد الأطفال المسجلين فيه.") });
        dispatch({ type: "saveSettings", data: { programs: programs.draft, rooms: rooms.draft } });
        toast.success(t("تم حفظ التعديلات"));
      }}
    >
      <ProgramsEditor
        value={programs.draft}
        onChange={programs.setDraft}
        showErrors={tried}
        locked={(id) => (rooms.draft.some((r) => r.programId === id) ? t("لا يمكن حذف برنامج مرتبط بفصول") : undefined)}
      />
      <RoomsEditor
        value={rooms.draft}
        onChange={rooms.setDraft}
        branches={state.branches}
        programs={programs.draft}
        enrolled={enrolled}
        showErrors={tried}
        locked={(id) =>
          state.children.some((c) => c.info.classId === id) ? t("انقل الأطفال لفصل آخر قبل حذف الفصل") : undefined
        }
      />
    </SettingsFrame>
  );
}

export function CalendarSettings() {
  const { dispatch } = useStore();
  const toast = useToast();
  const d = useDraft("calendar");
  return (
    <SettingsFrame
      title={t("التقويم الدراسي")}
      dirty={d.dirty}
      onSave={() => {
        d.setTried(true);
        if (calendarErrors(d.draft))
          return toast.error(t("تعذّر الحفظ"), { message: t("راجع الحقول المطلوبة وحاول مرة أخرى.") });
        dispatch({ type: "setCalendar", calendar: d.draft });
        toast.success(t("تم حفظ التعديلات"));
      }}
    >
      <CalendarEditor value={d.draft} onChange={d.setDraft} showErrors={d.tried} />
    </SettingsFrame>
  );
}
