import { t } from "./i18n";
import type { State } from "./store";
import type { ClassRoom, Shift } from "./types";

/** Weekday names; index = Date.getDay() (0 = Sunday). */
const weekdayKeys = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

/** The order of the Egyptian nursery week, Saturday first. */
export const weekOrder = [6, 0, 1, 2, 3, 4, 5];

export const weekdayOf = (iso: string) => new Date(`${iso}T12:00:00`).getDay();

const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

export const shiftHours = (s: Pick<Shift, "start" | "end">) => Math.max(0, minutes(s.end) - minutes(s.start)) / 60;

/** Classroom staff on shift in a room at a time of a date. */
export function onDuty(state: State, roomId: string, date: string, time: string): Shift[] {
  const wd = weekdayOf(date);
  return state.shifts.filter((s) => {
    const person = state.staff.find((x) => x.id === s.staffId);
    return (
      person?.active &&
      s.roomId === roomId &&
      s.weekday === wd &&
      minutes(s.start) <= minutes(time) &&
      minutes(time) < minutes(s.end)
    );
  });
}

/**
 * Children in the room at that time. For today: checked in and not yet picked up.
 * For other days: active children without an approved absence.
 */
export function childrenAt(state: State, room: ClassRoom, date: string, time: string, today: string): number {
  const kids = state.children.filter((c) => c.status === "active" && c.info.classId === room.id);
  const day = state.attendance[date] ?? {};
  if (date === today) {
    return kids.filter((c) => {
      const r = day[c.id];
      return r?.arrival && r.arrival <= time && (!r.departure || r.departure > time);
    }).length;
  }
  return kids.filter((c) => day[c.id]?.status !== "excused" && day[c.id]?.status !== "absent").length;
}

/** Half-hour slots between opening and closing. */
export function daySlots(open: string, close: string): string[] {
  const out: string[] = [];
  for (let m = minutes(open); m < minutes(close); m += 30) {
    out.push(`${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`);
  }
  return out;
}

/** Staff needed for a number of children at the program ratio. */
export const staffNeeded = (children: number, ratio: number) => (ratio ? Math.ceil(children / ratio) : 0);

/** Weekday name in the current language. */
export const weekdayName = (day: number) => t(weekdayKeys[day]);
