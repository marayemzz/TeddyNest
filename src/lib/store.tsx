"use client";

import { isEn, t } from "@/lib/i18n";
import { localizeSeed } from "./seedEn";

import { createContext, useContext, useEffect, useMemo, useReducer, useState, type ReactNode } from "react";
import {
  defaultPermissions,
  seedBilling,
  seedFeeItems,
  seedIncidents,
  seedInvoices,
  seedLogs,
  seedMedication,
  seedApplications,
  seedAttendance,
  seedBranches,
  seedCalendar,
  seedChildren,
  seedInstitution,
  seedPrograms,
  seedRequests,
  seedRooms,
  seedStaff,
  seedAnnouncements,
  seedMessages,
  seedShifts,
  seedScheduleSlots,
} from "./seed";
import type {
  AcademicCalendar,
  Announcement,
  Message,
  SeatOffer,
  ScheduleSlot,
  Shift,
  Application,
  ApplicationStatus,
  AttendanceBook,
  AttendanceRecord,
  BillingSettings,
  Branch,
  DailyLog,
  FeeItem,
  Incident,
  Invoice,
  MedicationDose,
  MedicationPlan,
  Payment,
  Child,
  ChildStatus,
  ClassRoom,
  Institution,
  NurseryRequest,
  PermissionMatrix,
  Program,
  RequestStatus,
  Session,
  Staff,
} from "./types";

/**
 * Client-side data store. Keeps the app fully usable before the backend exists:
 * every change is saved in the browser (localStorage). The API will replace this module.
 */

export type State = {
  institution: Institution;
  branches: Branch[];
  programs: Program[];
  rooms: ClassRoom[];
  calendar: AcademicCalendar;
  staff: Staff[];
  permissions: PermissionMatrix;
  session: Session;
  applications: Application[];
  children: Child[];
  attendance: AttendanceBook;
  requests: NurseryRequest[];
  billing: BillingSettings;
  feeItems: FeeItem[];
  invoices: Invoice[];
  logs: DailyLog[];
  incidents: Incident[];
  medPlans: MedicationPlan[];
  medDoses: MedicationDose[];
  announcements: Announcement[];
  messages: Message[];
  shifts: Shift[];
  scheduleSlots: ScheduleSlot[];
  /** Classes whose timetable changed since parents were last told. */
  scheduleChanged: string[];
};

type Collections = {
  branches: Branch;
  programs: Program;
  rooms: ClassRoom;
  staff: Staff;
  feeItems: FeeItem;
  incidents: Incident;
  medPlans: MedicationPlan;
  shifts: Shift;
  scheduleSlots: ScheduleSlot;
};
type Upsert = { [K in keyof Collections]: { type: "upsert"; collection: K; item: Collections[K] } }[keyof Collections];

/** Everything the setup wizard writes in one go. */
export type SetupData = Pick<State, "institution" | "branches" | "programs" | "rooms" | "calendar" | "staff">;

type Action =
  | { type: "hydrate"; state: State }
  | { type: "addApplication"; application: Application }
  | { type: "updateApplication"; application: Application; note: string }
  | {
      type: "setApplicationStatus";
      id: string;
      status: ApplicationStatus;
      note: string;
      patch?: Partial<Application>;
    }
  | { type: "acceptApplication"; id: string; child: Child }
  | { type: "updateChild"; child: Child }
  | { type: "setAttendance"; date: string; childId: string; record: AttendanceRecord }
  | { type: "replaceAttendanceDay"; date: string; day: Record<string, AttendanceRecord> }
  | { type: "addRequest"; request: NurseryRequest }
  | { type: "setRequestStatus"; id: string; status: RequestStatus }
  | { type: "reset"; state: State }
  | { type: "completeSetup"; data: SetupData }
  | { type: "saveSettings"; data: Partial<SetupData> }
  | { type: "setInstitution"; institution: Institution }
  | { type: "setCalendar"; calendar: AcademicCalendar }
  | Upsert
  | { type: "remove"; collection: keyof Collections; id: string }
  | { type: "setPermissions"; permissions: PermissionMatrix }
  | { type: "setSession"; session: Session }
  | { type: "checkIn"; date: string; childId: string; time: string; arrivedBy: string; late: boolean }
  | {
      type: "checkOut";
      date: string;
      childId: string;
      time: string;
      pickedUpBy: string;
      override?: AttendanceRecord["override"];
    }
  | { type: "undoCheckOut"; date: string; childId: string }
  | { type: "setChildStatus"; id: string; status: ChildStatus; reason: string; by: string }
  | { type: "transferChild"; id: string; to: string; reason: string; by: string }
  | { type: "setBilling"; billing: BillingSettings; feeItems: FeeItem[] }
  | { type: "addInvoices"; invoices: Invoice[] }
  | { type: "addPayment"; invoiceId: string; payment: Payment }
  | { type: "addInvoiceLine"; invoiceId: string; label: string; amount: number }
  | { type: "cancelInvoice"; id: string; note: string }
  | { type: "addLogs"; logs: DailyLog[] }
  | { type: "removeLog"; id: string }
  | { type: "notifyIncident"; id: string; at: string }
  | { type: "ackIncident"; id: string; at: string; by: string }
  | { type: "closeIncident"; id: string }
  | { type: "recordDose"; dose: MedicationDose }
  | { type: "addAnnouncement"; announcement: Announcement }
  | { type: "removeAnnouncement"; id: string }
  | { type: "readAnnouncements"; ids: string[]; phone: string }
  | { type: "sendMessage"; message: Message }
  | { type: "notifySchedule"; roomId: string; announcement: Announcement }
  | { type: "readThread"; childId: string; reader: Message["from"] }
  | { type: "sendOffer"; id: string; offer: SeatOffer; note: string }
  | { type: "setOfferStatus"; id: string; status: SeatOffer["status"]; note: string };

export const SAVE_FAILED_EVENT = "teddynest:save-failed";
const STORAGE_KEY = "teddynest:v1";

export function todayIso(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function nowIso(): string {
  return `${todayIso()}T${new Date().toTimeString().slice(0, 8)}`;
}

function seedState(): State {
  const today = todayIso();
  const med = seedMedication(today);
  return {
    billing: seedBilling,
    feeItems: seedFeeItems,
    invoices: seedInvoices(),
    logs: seedLogs(today),
    incidents: seedIncidents(today),
    medPlans: med.plans,
    medDoses: med.doses,
    announcements: seedAnnouncements(today),
    messages: seedMessages(today),
    shifts: seedShifts(),
    scheduleSlots: seedScheduleSlots(),
    scheduleChanged: [],
    institution: seedInstitution,
    branches: seedBranches,
    programs: seedPrograms,
    rooms: seedRooms,
    calendar: seedCalendar,
    staff: seedStaff,
    permissions: defaultPermissions,
    session: { role: "owner", staffId: "st-1" },
    applications: seedApplications,
    children: seedChildren,
    attendance: seedAttendance(todayIso()),
    requests: seedRequests,
  };
}

/** The demo nursery, in English when the UI is in English. */
function initialState(): State {
  const s = seedState();
  return isEn() ? localizeSeed(s) : s;
}

/** An empty nursery: no data and the setup wizard still to run. */
export function blankState(): State {
  return {
    institution: {
      ...seedInstitution,
      name: "",
      nameEn: "",
      licenseNo: "",
      licenseExpiry: "",
      phone: "",
      email: "",
      setupDone: false,
    },
    branches: [],
    programs: seedPrograms,
    rooms: [],
    calendar: { ...seedCalendar, holidays: [] },
    staff: [seedStaff[0]],
    permissions: defaultPermissions,
    session: { role: "owner", staffId: seedStaff[0].id },
    applications: [],
    children: [],
    attendance: {},
    requests: [],
    billing: seedBilling,
    feeItems: seedFeeItems,
    invoices: [],
    logs: [],
    incidents: [],
    medPlans: [],
    medDoses: [],
    announcements: [],
    messages: [],
    shifts: [],
    scheduleSlots: [],
    scheduleChanged: [],
  };
}

/** Data saved by an older version of the app is completed with the new fields. */
function migrate(saved: Partial<State>): State {
  const base = initialState();
  const merged = { ...base, ...saved } as State;
  // New areas get their default permissions; saved choices for known areas are kept.
  merged.permissions = Object.fromEntries(
    Object.entries(defaultPermissions).map(([role, areas]) => [
      role,
      { ...areas, ...(saved.permissions?.[role as keyof PermissionMatrix] ?? {}) },
    ]),
  ) as PermissionMatrix;
  // Before the parent portal, parents had no home page: give them the new default once.
  if (saved.permissions?.parent && !saved.permissions.parent.messages) {
    merged.permissions.parent.dashboard = defaultPermissions.parent.dashboard;
  }
  // Classes are now named with letters and numbers (KG1-A); rename the demo classes saved earlier.
  const oldRoomNames: Record<string, string[]> = {
    birds: ["العصافير", "Birds"],
    butterflies: ["الفراشات", "Butterflies"],
    stars: ["النجوم", "Stars"],
    moons: ["الأقمار", "Moons"],
    bees: ["النحلات", "Bees"],
    roses: ["الورود", "Roses"],
  };
  merged.rooms = merged.rooms.map((r) => {
    const fresh = base.rooms.find((b) => b.id === r.id);
    return fresh && oldRoomNames[r.id]?.includes(r.name) ? { ...r, name: fresh.name } : r;
  });
  merged.children = merged.children.map((c) => ({
    ...c,
    status: c.status ?? "active",
    custodyNotes: c.custodyNotes ?? "",
    lifecycle: c.lifecycle ?? [
      { at: `${c.enrolledAt}T09:00:00`, status: "active", reason: t("التحاق بالحضانة"), by: "—" },
    ],
    transfers: c.transfers ?? [],
    guardians: c.guardians.map((g, i) => ({ ...g, primary: g.primary ?? i === 0 })),
  }));
  return merged;
}

/** A timetable edit marks its class as changed until parents are notified. */
function scheduleTouched(state: State, collection: keyof Collections, item: { id: string }): Partial<State> {
  if (collection !== "scheduleSlots") return {};
  const roomId = (item as ScheduleSlot).roomId;
  return state.scheduleChanged.includes(roomId) ? {} : { scheduleChanged: [...state.scheduleChanged, roomId] };
}

function eachDay(from: string, to: string | undefined): string[] {
  const out: string[] = [];
  const d = new Date(`${from}T12:00:00`);
  const end = new Date(`${to || from}T12:00:00`);
  for (let i = 0; d <= end && i < 62; i++) {
    out.push(d.toISOString().slice(0, 10));
    d.setDate(d.getDate() + 1);
  }
  return out;
}

function patchRecord(
  state: State,
  date: string,
  childId: string,
  patch: (r: AttendanceRecord | undefined) => AttendanceRecord,
) {
  const day = { ...(state.attendance[date] ?? {}) };
  day[childId] = patch(day[childId]);
  return { ...state.attendance, [date]: day };
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "hydrate":
    case "reset":
      return action.state;
    case "addApplication":
      return { ...state, applications: [action.application, ...state.applications] };
    case "updateApplication":
      return {
        ...state,
        applications: state.applications.map((a) =>
          a.id === action.application.id
            ? { ...action.application, history: [...a.history, { at: nowIso(), text: action.note }] }
            : a,
        ),
      };
    case "setApplicationStatus":
      return {
        ...state,
        applications: state.applications.map((a) =>
          a.id === action.id
            ? {
                ...a,
                ...action.patch,
                status: action.status,
                history: [...a.history, { at: nowIso(), text: action.note }],
              }
            : a,
        ),
      };
    case "acceptApplication":
      return {
        ...state,
        children: [action.child, ...state.children],
        applications: state.applications.map((a) =>
          a.id === action.id
            ? {
                ...a,
                status: "accepted",
                childId: action.child.id,
                history: [...a.history, { at: nowIso(), text: t("تم قبول الطلب وإنشاء ملف الطفل وحساب ولي الأمر") }],
              }
            : a,
        ),
      };
    case "updateChild":
      return { ...state, children: state.children.map((c) => (c.id === action.child.id ? action.child : c)) };
    case "setAttendance": {
      const day = { ...(state.attendance[action.date] ?? {}), [action.childId]: action.record };
      return { ...state, attendance: { ...state.attendance, [action.date]: day } };
    }
    case "replaceAttendanceDay":
      return { ...state, attendance: { ...state.attendance, [action.date]: action.day } };
    case "addRequest":
      return { ...state, requests: [action.request, ...state.requests] };
    case "setRequestStatus": {
      const req = state.requests.find((r) => r.id === action.id);
      let attendance = state.attendance;
      // An approved absence or sick leave marks the child "absent with permission" for those days.
      if (req && action.status === "approved" && (req.type === "absence" || req.type === "sick")) {
        for (const date of eachDay(req.from, req.to)) {
          const cur = attendance[date]?.[req.childId];
          if (cur?.arrival) continue;
          attendance = {
            ...attendance,
            [date]: {
              ...(attendance[date] ?? {}),
              [req.childId]: {
                status: "excused",
                note: t("{0}: {1}", req.type === "sick" ? t("إذن مرض") : t("إذن غياب"), req.reason),
                requestId: req.id,
              },
            },
          };
        }
      }
      return {
        ...state,
        attendance,
        requests: state.requests.map((r) => (r.id === action.id ? { ...r, status: action.status } : r)),
      };
    }
    case "completeSetup":
      return {
        ...state,
        ...action.data,
        institution: { ...action.data.institution, setupDone: true },
      };
    case "saveSettings":
      return { ...state, ...action.data };
    case "setInstitution":
      return { ...state, institution: action.institution };
    case "setCalendar":
      return { ...state, calendar: action.calendar };
    case "upsert": {
      const list = state[action.collection] as { id: string }[];
      const exists = list.some((x) => x.id === action.item.id);
      const next = exists ? list.map((x) => (x.id === action.item.id ? action.item : x)) : [...list, action.item];
      return { ...state, [action.collection]: next, ...scheduleTouched(state, action.collection, action.item) };
    }
    case "remove": {
      const list = state[action.collection] as { id: string }[];
      const item = list.find((x) => x.id === action.id);
      return {
        ...state,
        [action.collection]: list.filter((x) => x.id !== action.id),
        ...(item ? scheduleTouched(state, action.collection, item) : {}),
      };
    }
    case "notifySchedule":
      return {
        ...state,
        announcements: [action.announcement, ...state.announcements],
        scheduleChanged: state.scheduleChanged.filter((id) => id !== action.roomId),
      };
    case "setPermissions":
      return { ...state, permissions: action.permissions };
    case "setSession":
      return { ...state, session: action.session };
    case "checkIn":
      return {
        ...state,
        attendance: patchRecord(state, action.date, action.childId, (r) => ({
          ...r,
          status: action.late ? "late" : "present",
          arrival: action.time,
          arrivedBy: action.arrivedBy,
          departure: undefined,
          pickedUpBy: undefined,
          override: undefined,
        })),
      };
    case "checkOut":
      return {
        ...state,
        attendance: patchRecord(state, action.date, action.childId, (r) => ({
          status: r?.status ?? "present",
          ...r,
          departure: action.time,
          pickedUpBy: action.pickedUpBy,
          override: action.override,
        })),
      };
    case "undoCheckOut":
      return {
        ...state,
        attendance: patchRecord(state, action.date, action.childId, (r) => ({
          status: r?.status ?? "present",
          ...r,
          departure: undefined,
          pickedUpBy: undefined,
          override: undefined,
        })),
      };
    case "setChildStatus":
      return {
        ...state,
        children: state.children.map((c) =>
          c.id === action.id
            ? {
                ...c,
                status: action.status,
                lifecycle: [
                  ...c.lifecycle,
                  { at: nowIso(), status: action.status, reason: action.reason, by: action.by },
                ],
              }
            : c,
        ),
      };
    case "setBilling":
      return { ...state, billing: action.billing, feeItems: action.feeItems };
    case "addInvoices":
      return { ...state, invoices: [...action.invoices, ...state.invoices] };
    case "addPayment":
      return {
        ...state,
        invoices: state.invoices.map((i) =>
          i.id === action.invoiceId ? { ...i, payments: [...i.payments, action.payment] } : i,
        ),
      };
    case "addInvoiceLine":
      return {
        ...state,
        invoices: state.invoices.map((i) =>
          i.id === action.invoiceId ? { ...i, lines: [...i.lines, { label: action.label, amount: action.amount }] } : i,
        ),
      };
    case "cancelInvoice":
      return {
        ...state,
        invoices: state.invoices.map((i) => (i.id === action.id ? { ...i, cancelled: true, note: action.note } : i)),
      };
    case "addLogs":
      return { ...state, logs: [...state.logs, ...action.logs] };
    case "removeLog":
      return { ...state, logs: state.logs.filter((l) => l.id !== action.id) };
    case "notifyIncident":
      return {
        ...state,
        incidents: state.incidents.map((i) => (i.id === action.id ? { ...i, parentNotifiedAt: action.at } : i)),
      };
    case "ackIncident":
      return {
        ...state,
        incidents: state.incidents.map((i) =>
          i.id === action.id ? { ...i, parentAckAt: action.at, parentAckBy: action.by } : i,
        ),
      };
    case "closeIncident":
      return { ...state, incidents: state.incidents.map((i) => (i.id === action.id ? { ...i, closed: true } : i)) };
    case "recordDose":
      return { ...state, medDoses: [...state.medDoses, action.dose] };
    case "addAnnouncement":
      return { ...state, announcements: [action.announcement, ...state.announcements] };
    case "removeAnnouncement":
      return { ...state, announcements: state.announcements.filter((a) => a.id !== action.id) };
    case "readAnnouncements":
      return {
        ...state,
        announcements: state.announcements.map((a) =>
          action.ids.includes(a.id) && !a.readBy.includes(action.phone)
            ? { ...a, readBy: [...a.readBy, action.phone] }
            : a,
        ),
      };
    case "sendMessage":
      return { ...state, messages: [...state.messages, action.message] };
    case "readThread":
      return {
        ...state,
        messages: state.messages.map((m) =>
          m.childId === action.childId && m.from !== action.reader && !m.read ? { ...m, read: true } : m,
        ),
      };
    case "sendOffer":
      return {
        ...state,
        applications: state.applications.map((a) =>
          a.id === action.id
            ? { ...a, offer: action.offer, history: [...a.history, { at: nowIso(), text: action.note }] }
            : a,
        ),
      };
    case "setOfferStatus":
      return {
        ...state,
        applications: state.applications.map((a) =>
          a.id === action.id && a.offer
            ? {
                ...a,
                offer: { ...a.offer, status: action.status },
                history: [...a.history, { at: nowIso(), text: action.note }],
              }
            : a,
        ),
      };
    case "transferChild":
      return {
        ...state,
        children: state.children.map((c) =>
          c.id === action.id
            ? {
                ...c,
                info: { ...c.info, classId: action.to },
                branch: state.rooms.find((r) => r.id === action.to)?.branchId ?? c.branch,
                transfers: [
                  ...c.transfers,
                  { at: nowIso(), from: c.info.classId, to: action.to, reason: action.reason, by: action.by },
                ],
              }
            : c,
        ),
      };
  }
}

type Store = { state: State; dispatch: (a: Action) => void; hydrated: boolean };

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, initialState);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) dispatch({ type: "hydrate", state: migrate(JSON.parse(raw) as Partial<State>) });
      // First visit in English: start the demo with English data.
      else if (isEn()) dispatch({ type: "reset", state: initialState() });
    } catch {
      // Ignore broken storage and keep the sample data.
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- runs once after mount
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage is full or blocked: let the shell tell the user.
      window.dispatchEvent(new CustomEvent(SAVE_FAILED_EVENT));
    }
  }, [state, hydrated]);

  const value = useMemo(() => ({ state, dispatch, hydrated }), [state, hydrated]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}

export function resetStore(dispatch: Store["dispatch"]) {
  localStorage.removeItem(STORAGE_KEY);
  dispatch({ type: "reset", state: initialState() });
}

/** Start an empty nursery and run the setup wizard. */
export function startBlank(dispatch: Store["dispatch"]) {
  dispatch({ type: "reset", state: blankState() });
}

export function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export function nextNumber(prefix: string, existing: string[]): string {
  const max = existing.reduce((m, n) => Math.max(m, Number(n.replace(/\D/g, "")) || 0), 0);
  return `${prefix}-${String(max + 1).padStart(4, "0")}`;
}

export function childFromApplication(app: Application, existing: Child[], branchId: string): Child {
  const max = existing.reduce((m, c) => Math.max(m, Number(c.fileNo.slice(-4)) || 0), 0);
  const n = max + 1;
  return {
    id: `ch-${n}`,
    fileNo: `CH-${new Date().getFullYear()}-${String(n).padStart(4, "0")}`,
    info: app.child,
    branch: branchId,
    enrolledAt: todayIso(),
    guardians: [{ ...app.guardian, primary: true }],
    emergencyPhone: app.guardian.phone,
    pickups: [{ name: app.guardian.name, relation: app.guardian.relation, phone: app.guardian.phone }, ...app.pickups],
    health: app.health,
    applicationId: app.id,
    status: "active",
    custodyNotes: "",
    lifecycle: [{ at: nowIso(), status: "active", reason: t("قبول طلب الالتحاق"), by: "—" }],
    transfers: [],
  };
}
