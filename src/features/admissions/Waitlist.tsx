"use client";

import { t } from "@/lib/i18n";

import { CloseCircle, Send2, TickCircle } from "iconsax-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ds/Button";
import { FormDialog } from "@/components/ds/ConfirmDialog";
import { DataTable } from "@/components/ds/DataTable";
import { EmptyState } from "@/components/ds/EmptyState";
import { ItemActions } from "@/components/ds/ItemActions";
import { Section } from "@/components/ds/Section";
import { Select } from "@/components/ds/Select";
import { StatisticCard, StatisticRow } from "@/components/ds/StatisticCard";
import { Status, type StatusTone } from "@/components/ds/Status";
import { useAccess, useLookups } from "@/lib/access";
import { ageLabel, ar, fmtDate, fmtDateTime } from "@/lib/format";
import { routes } from "@/lib/routes";
import { childFromApplication, nowIso, useStore, type State } from "@/lib/store";
import type { Application, ClassRoom } from "@/lib/types";
import styles from "../daily/Daily.module.css";
import { useToast } from "@/components/ds/Toast";

const hourOptions = [
  {
    value: "24",
    get label() {
      return t("٢٤ ساعة");
    },
  },
  {
    value: "48",
    get label() {
      return t("٤٨ ساعة");
    },
  },
  {
    value: "72",
    get label() {
      return t("٣ أيام");
    },
  },
  {
    value: "168",
    get label() {
      return t("أسبوع");
    },
  },
];

/** Local ISO date-time some hours from now, like nowIso(). */
function hoursFromNow(hours: number): string {
  const exp = new Date();
  exp.setTime(exp.getTime() + hours * 3600_000);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${exp.getFullYear()}-${p(exp.getMonth() + 1)}-${p(exp.getDate())}T${exp.toTimeString().slice(0, 8)}`;
}

const isOpen = (a: Application, now: string) => a.offer?.status === "sent" && a.offer.expiresAt > now;

type OfferState = "none" | "open" | "expired" | "declined";
const offerState = (a: Application, now: string): OfferState =>
  !a.offer ? "none" : a.offer.status === "declined" ? "declined" : isOpen(a, now) ? "open" : "expired";
const offerChip: Record<OfferState, { label: string; tone: StatusTone }> = {
  none: {
    get label() {
      return t("لم يُعرض مقعد");
    },
    tone: "default",
  },
  open: {
    get label() {
      return t("عرض مرسل");
    },
    tone: "pending",
  },
  expired: {
    get label() {
      return t("انتهت المهلة");
    },
    tone: "cancelled",
  },
  declined: {
    get label() {
      return t("رفضت الأسرة");
    },
    tone: "danger",
  },
};

/** Seats per room: capacity minus enrolled children minus seats held by open offers. */
export function seatsFor(state: State, room: ClassRoom, now: string) {
  const enrolled = state.children.filter(
    (c) => c.info.classId === room.id && (c.status === "active" || c.status === "on_hold"),
  ).length;
  const held = state.applications.filter(
    (a) => a.status === "waitlist" && isOpen(a, now) && a.offer?.roomId === room.id,
  ).length;
  return { enrolled, held, free: Math.max(0, room.capacity - enrolled - held) };
}

/**
 * Waiting list in order of application date, per room, with seat offers that hold a seat
 * for a set time. Accepting an offer enrols the child like an accepted application.
 */
export function Waitlist() {
  const router = useRouter();
  const { state, dispatch } = useStore();
  const toast = useToast();
  const { can, displayName } = useAccess();
  const { roomName, room } = useLookups();
  const [offering, setOffering] = useState<Application | null>(null);
  const [hours, setHours] = useState("48");
  const [offerRoom, setOfferRoom] = useState("");
  const now = nowIso();

  const list = state.applications
    .filter((a) => a.status === "waitlist")
    .sort((a, b) => a.submittedAt.localeCompare(b.submittedAt));
  const position = (a: Application) => list.filter((x) => x.child.classId === a.child.classId).indexOf(a) + 1;
  const seats = new Map(state.rooms.map((r) => [r.id, seatsFor(state, r, now)]));
  const nextInLine = (roomId: string) =>
    list.find((a) => a.child.classId === roomId && offerState(a, now) !== "open" && offerState(a, now) !== "declined");

  const canAct = can("admissions", "approve") || can("admissions", "edit");

  if (list.length === 0) {
    return (
      <EmptyState
        title={t("قائمة الانتظار فارغة")}
        description={t("تظهر هنا الطلبات التي تنتظر مقعدًا في الفصل المطلوب.")}
      />
    );
  }

  const openOffer = (a: Application) => {
    setOffering(a);
    setOfferRoom(a.child.classId);
    setHours("48");
  };

  const sendOffer = () => {
    if (!offering) return;
    const expiresAt = hoursFromNow(Number(hours));
    dispatch({
      type: "sendOffer",
      id: offering.id,
      offer: { roomId: offerRoom, sentAt: now, expiresAt, status: "sent", by: displayName },
      note: t("تم إرسال عرض مقعد في فصل {0} صالح حتى {1}", roomName(offerRoom), fmtDateTime(expiresAt)),
    });
    setOffering(null);
    toast.info(t("تم إرسال عرض المقعد للأسرة"));
  };

  const accept = (a: Application) => {
    const roomId = a.offer?.roomId ?? a.child.classId;
    const branchId = room(roomId)?.branchId ?? state.branches[0]?.id ?? "";
    const withRoom = { ...a, child: { ...a.child, classId: roomId } };
    const base = childFromApplication(withRoom, state.children, branchId);
    const child = {
      ...base,
      lifecycle: base.lifecycle.map((e) => ({ ...e, reason: t("قبول عرض مقعد من قائمة الانتظار"), by: displayName })),
    };
    dispatch({ type: "setOfferStatus", id: a.id, status: "accepted", note: t("قبلت الأسرة عرض المقعد") });
    dispatch({ type: "acceptApplication", id: a.id, child });
    toast.success(t("تم قبول الطلب وإنشاء ملف الطفل"));
    router.push(routes.child(child.id));
  };

  const roomsWithSeats = state.rooms.filter((r) => (seats.get(r.id)?.free ?? 0) > 0 && nextInLine(r.id));
  const offerSeats = offering ? (seats.get(offerRoom)?.free ?? 0) : 0;

  return (
    <>
      <StatisticRow>
        <StatisticCard title={t("في قائمة الانتظار")} value={ar(list.length)} footer={t("أسرة تنتظر مقعدًا")} />
        <StatisticCard
          title={t("مقاعد متاحة")}
          value={ar([...seats.values()].reduce((n, s) => n + s.free, 0))}
          footer={t("في {0} فصول", ar(state.rooms.filter((r) => (seats.get(r.id)?.free ?? 0) > 0).length))}
        />
        <StatisticCard
          title={t("عروض مرسلة")}
          value={ar(list.filter((a) => offerState(a, now) === "open").length)}
          footer={t("بانتظار رد الأسرة")}
        />
        <StatisticCard
          title={t("عروض انتهت مهلتها")}
          value={ar(list.filter((a) => offerState(a, now) === "expired").length)}
          footer={t("اعرض المقعد على التالي")}
        />
      </StatisticRow>

      {roomsWithSeats.length > 0 && (
        <Section title={t("مقاعد متاحة الآن")} subheading={t("أول طفل في القائمة لكل فصل له مقعد فارغ")}>
          <DataTable<ClassRoom>
            rows={roomsWithSeats}
            rowKey={(r) => r.id}
            columns={[
              { key: "room", header: t("الفصل"), render: (r) => r.name },
              { key: "cap", header: t("السعة"), render: (r) => ar(r.capacity) },
              { key: "enr", header: t("المسجلين"), render: (r) => ar(seats.get(r.id)?.enrolled ?? 0) },
              { key: "held", header: t("محجوز بعروض"), render: (r) => ar(seats.get(r.id)?.held ?? 0) },
              {
                key: "free",
                header: t("متاح"),
                align: "center",
                render: (r) => <Status tone="success">{ar(seats.get(r.id)?.free ?? 0)}</Status>,
              },
              { key: "next", header: t("التالي في القائمة"), render: (r) => nextInLine(r.id)?.child.name ?? "—" },
              {
                key: "act",
                header: t("الاجراءات"),
                align: "center",
                width: 160,
                render: (r) => {
                  const a = nextInLine(r.id);
                  return a && canAct ? (
                    <Button
                      size="medium"
                      variant="secondary"
                      icon={<Send2 variant="Linear" color="currentColor" />}
                      onClick={() => openOffer(a)}
                    >
                      {t("إرسال عرض")}
                    </Button>
                  ) : (
                    "—"
                  );
                },
              },
            ]}
          />
        </Section>
      )}

      <DataTable<Application>
        rows={list}
        rowKey={(a) => a.id}
        columns={[
          { key: "pos", header: t("الترتيب"), width: 80, align: "center", render: (a) => ar(position(a)) },
          { key: "name", header: t("اسم الطفل"), render: (a) => a.child.name },
          { key: "age", header: t("العمر"), width: 100, render: (a) => ageLabel(a.child.birthDate) },
          { key: "room", header: t("الفصل المطلوب"), render: (a) => roomName(a.child.classId) },
          { key: "since", header: t("في القائمة منذ"), render: (a) => fmtDate(a.submittedAt) },
          {
            key: "offer",
            header: t("عرض المقعد"),
            align: "center",
            render: (a) => {
              const s = offerState(a, now);
              return <Status tone={offerChip[s].tone}>{offerChip[s].label}</Status>;
            },
          },
          {
            key: "until",
            header: t("مهلة الرد"),
            render: (a) => (a.offer && offerState(a, now) === "open" ? fmtDateTime(a.offer.expiresAt) : "—"),
          },
          {
            key: "actions",
            header: t("الاجراءات"),
            align: "center",
            width: 160,
            render: (a) => {
              const s = offerState(a, now);
              return (
                <span className={styles.inline}>
                  {canAct && s === "open" && (
                    <>
                      <Button
                        size="medium"
                        variant="tertiary"
                        iconOnly
                        aria-label={t("قبلت الأسرة")}
                        title={t("قبلت الأسرة: تسجيل الطفل")}
                        icon={<TickCircle variant="Linear" color="currentColor" />}
                        onClick={() => accept(a)}
                      />
                      <Button
                        size="medium"
                        variant="tertiary"
                        iconOnly
                        aria-label={t("رفضت الأسرة")}
                        title={t("رفضت الأسرة العرض")}
                        icon={<CloseCircle variant="Linear" color="currentColor" />}
                        onClick={() => {
                          dispatch({
                            type: "setOfferStatus",
                            id: a.id,
                            status: "declined",
                            note: t("رفضت الأسرة عرض المقعد"),
                          });
                          toast.warning(t("تم تسجيل رفض الأسرة للعرض"));
                        }}
                      />
                    </>
                  )}
                  {canAct && s !== "open" && (
                    <Button
                      size="medium"
                      variant="tertiary"
                      iconOnly
                      aria-label={t("إرسال عرض مقعد")}
                      title={t("إرسال عرض مقعد")}
                      icon={<Send2 variant="Linear" color="currentColor" />}
                      onClick={() => openOffer(a)}
                    />
                  )}
                  <ItemActions viewHref={routes.application(a.id)} />
                </span>
              );
            },
          },
        ]}
      />

      <FormDialog
        open={!!offering}
        title={t("عرض مقعد: {0}", offering?.child.name ?? "")}
        confirmLabel={t("إرسال العرض")}
        confirmDisabled={offerSeats === 0}
        onConfirm={sendOffer}
        onClose={() => setOffering(null)}
      >
        <Select
          label={t("الفصل")}
          required
          options={state.rooms.map((r) => ({
            value: r.id,
            label: t("{0} ({1} متاح)", r.name, ar(seats.get(r.id)?.free ?? 0)),
          }))}
          value={offerRoom}
          onChange={setOfferRoom}
          error={offerSeats === 0 ? t("لا يوجد مقعد متاح في هذا الفصل") : undefined}
        />
        <Select label={t("مهلة الرد")} required options={hourOptions} value={hours} onChange={setHours} />
      </FormDialog>
    </>
  );
}
