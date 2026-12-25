import { ar, fmtTime } from "./format";
import { lookupsFor } from "./access";
import type { State } from "./store";
import { egp, invoiceBalance, invoiceStatus } from "./billing";
import { onDuty, weekdayOf } from "./schedule";
import type { Alert, Area, Child, ClassRoom } from "./types";

const covers = (from: string, to: string | undefined, day: string) => day >= from && day <= (to || from);

/** Children with an absence or sick request (pending or approved) for that day. */
export function hasAbsenceRequest(state: State, childId: string, day: string) {
  return state.requests.some(
    (r) =>
      r.childId === childId &&
      (r.type === "absence" || r.type === "sick") &&
      (r.status === "review" || r.status === "approved") &&
      covers(r.from, r.to, day),
  );
}

/**
 * Safety alerts for today, worked out from the live data:
 * unexplained absence, late pickup, rooms over capacity or ratio, allergies in today's rooms, license renewal.
 */
export function computeAlerts(
  state: State,
  today: string,
  now: string,
  children: Child[],
  rooms: ClassRoom[],
  can: (a: Area) => boolean = () => true,
): Alert[] {
  const { roomName, program, roomStaff } = lookupsFor(state);
  const inst = state.institution;
  const day = state.attendance[today] ?? {};
  const active = children.filter((c) => c.status === "active");
  const out: Alert[] = [];
  const at = (t: string) => `${today}T${t}:00`;

  if (now >= inst.absentAlertAfter) {
    for (const c of active) {
      const r = day[c.id];
      if (r?.arrival || r?.status === "excused") continue;
      if (hasAbsenceRequest(state, c.id, today)) continue;
      out.push({
        id: `absent-${c.id}`,
        title: `${c.info.name} لم يتم تسجيل وصوله حتى ${fmtTime(inst.absentAlertAfter)} ولا يوجد إذن غياب – اتصل بولي الأمر`,
        at: at(inst.absentAlertAfter),
        href: "/checkin",
      });
    }
  }

  if (now >= inst.closeTime) {
    for (const c of active) {
      const r = day[c.id];
      if (r?.arrival && !r.departure) {
        out.push({
          id: `pickup-${c.id}`,
          title: `${c.info.name} ما زال في الحضانة بعد موعد الانصراف (${fmtTime(inst.closeTime)})`,
          at: at(inst.closeTime),
          href: "/checkin",
        });
      }
    }
  }

  for (const room of rooms) {
    const inRoom = state.children.filter((c) => c.status === "active" && c.info.classId === room.id);
    if (inRoom.length > room.capacity) {
      out.push({
        id: `cap-${room.id}`,
        title: `فصل ${room.name} تجاوز السعة القصوى (${ar(inRoom.length)}/${ar(room.capacity)})`,
        at: at("07:00"),
        href: "/settings/rooms",
      });
    }
    const p = program(room.programId);
    const present = inRoom.filter((c) => day[c.id]?.arrival && !day[c.id]?.departure).length;
    // With a shift plan for the room that day, count who is on shift now; otherwise the room's assigned staff.
    const planned = state.shifts.some((s) => s.roomId === room.id && s.weekday === weekdayOf(today));
    const staffCount = planned
      ? onDuty(state, room.id, today, now).length
      : roomStaff(room.id).filter((s) => s.role === "teacher" || s.role === "assistant").length;
    if (p && present > staffCount * p.ratio) {
      out.push({
        id: `ratio-${room.id}`,
        title: `فصل ${room.name}: ${ar(present)} أطفال مع ${ar(staffCount)} من المعلمات، والنسبة المسموحة ${ar(p.ratio)} لكل معلمة`,
        at: at(now),
        href: "/staff/schedule",
      });
    }
  }

  for (const c of active) {
    if (c.health.allergies && day[c.id]?.arrival && !day[c.id]?.departure) {
      out.push({
        id: `allergy-${c.id}`,
        title: `${c.info.name}: حساسية من ${c.health.allergies} – فصل ${roomName(c.info.classId)}`,
        at: at(day[c.id].arrival!),
        href: `/children/view?id=${c.id}`,
      });
    }
  }

  const ids = new Set(children.map((c) => c.id));
  const nameOf = (id: string) => children.find((c) => c.id === id)?.info.name ?? "";

  if (can("medication")) {
    for (const p of state.medPlans) {
      if (!p.active || !ids.has(p.childId) || p.from > today || p.to < today) continue;
      for (const t of p.times) {
        if (t >= now) continue;
        if (state.medDoses.some((d) => d.planId === p.id && d.date === today && d.time === t)) continue;
        out.push({
          id: `med-${p.id}-${t}`,
          title: `جرعة ${p.name} لـ ${nameOf(p.childId)} موعدها ${fmtTime(t)} ولم تسجل`,
          at: at(t),
          href: "/medication",
        });
      }
    }
  }

  if (can("incidents")) {
    for (const i of state.incidents) {
      if (i.closed || i.parentNotifiedAt || !ids.has(i.childId)) continue;
      out.push({
        id: `inc-${i.id}`,
        title: `بلاغ ${i.number} لـ ${nameOf(i.childId)}: لم يتم إبلاغ ولي الأمر`,
        at: at(i.time),
        href: `/incidents/view?id=${i.id}`,
      });
    }
  }

  if (can("billing")) {
    const overdue = state.invoices.filter((i) => ids.has(i.childId) && invoiceStatus(i, today) === "overdue");
    if (overdue.length) {
      out.push({
        id: "overdue",
        title: `${ar(overdue.length)} فواتير متأخرة بإجمالي ${egp(overdue.reduce((s, i) => s + invoiceBalance(i), 0))}`,
        at: at("07:00"),
        href: "/billing/overdue",
      });
    }
  }

  if (inst.licenseExpiry && can("settings")) {
    const days = Math.round((new Date(inst.licenseExpiry).getTime() - new Date(today).getTime()) / 86400000);
    if (days <= 90) {
      out.push({
        id: "license",
        title:
          days < 0
            ? `انتهى ترخيص الحضانة رقم ${inst.licenseNo} – جدد الترخيص فورًا`
            : `ترخيص الحضانة ينتهي خلال ${ar(days)} يوم – ابدأ إجراءات التجديد`,
        at: at("07:00"),
        href: "/settings",
      });
    }
  }

  return out.sort((a, b) => b.at.localeCompare(a.at));
}
