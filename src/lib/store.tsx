"use client";

import { createContext, useContext, useEffect, useMemo, useReducer, useState, type ReactNode } from "react";
import { seedApplications, seedAttendance, seedChildren, seedRequests } from "./seed";
import type {
  Application,
  ApplicationStatus,
  AttendanceBook,
  AttendanceRecord,
  Child,
  NurseryRequest,
  RequestStatus,
} from "./types";

/**
 * Client-side data store. Keeps the app fully usable before the backend exists:
 * every change is saved in the browser (localStorage). The API will replace this module.
 */

export type State = {
  applications: Application[];
  children: Child[];
  attendance: AttendanceBook;
  requests: NurseryRequest[];
};

type Action =
  | { type: "hydrate"; state: State }
  | { type: "addApplication"; application: Application }
  | { type: "updateApplication"; application: Application; note: string }
  | { type: "setApplicationStatus"; id: string; status: ApplicationStatus; note: string }
  | { type: "acceptApplication"; id: string; child: Child }
  | { type: "updateChild"; child: Child }
  | { type: "setAttendance"; date: string; childId: string; record: AttendanceRecord }
  | { type: "replaceAttendanceDay"; date: string; day: Record<string, AttendanceRecord> }
  | { type: "addRequest"; request: NurseryRequest }
  | { type: "setRequestStatus"; id: string; status: RequestStatus }
  | { type: "reset"; state: State };

const STORAGE_KEY = "teddynest:v1";

export function todayIso(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function nowIso(): string {
  return `${todayIso()}T${new Date().toTimeString().slice(0, 8)}`;
}

function initialState(): State {
  return {
    applications: seedApplications,
    children: seedChildren,
    attendance: seedAttendance(todayIso()),
    requests: seedRequests,
  };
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
            ? { ...a, status: action.status, history: [...a.history, { at: nowIso(), text: action.note }] }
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
                history: [...a.history, { at: nowIso(), text: "تم قبول الطلب وإنشاء ملف الطفل وحساب ولي الأمر" }],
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
    case "setRequestStatus":
      return {
        ...state,
        requests: state.requests.map((r) => (r.id === action.id ? { ...r, status: action.status } : r)),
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
      if (raw) dispatch({ type: "hydrate", state: JSON.parse(raw) as State });
    } catch {
      // Ignore broken storage and keep the sample data.
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- runs once after mount
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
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

export function nextNumber(prefix: string, existing: string[]): string {
  const max = existing.reduce((m, n) => Math.max(m, Number(n.replace(/\D/g, "")) || 0), 0);
  return `${prefix}-${String(max + 1).padStart(4, "0")}`;
}

export function childFromApplication(app: Application, existing: Child[]): Child {
  const max = existing.reduce((m, c) => Math.max(m, Number(c.fileNo.slice(-4)) || 0), 0);
  const n = max + 1;
  return {
    id: `ch-${n}`,
    fileNo: `CH-${new Date().getFullYear()}-${String(n).padStart(4, "0")}`,
    info: app.child,
    branch: "maadi",
    enrolledAt: todayIso(),
    guardians: [app.guardian],
    emergencyPhone: app.guardian.phone,
    pickups: [{ name: app.guardian.name, relation: app.guardian.relation, phone: app.guardian.phone }, ...app.pickups],
    health: app.health,
    applicationId: app.id,
  };
}
