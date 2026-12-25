export type Gender = "female" | "male";

/* ---------- Institution setup ---------- */

/** MoSS = Ministry of Social Solidarity nursery (0–4). MOE = Ministry of Education school KG1/KG2 (4–6). */
export type InstitutionType = "moss_nursery" | "moe_kg";

export type Institution = {
  name: string;
  nameEn: string;
  type: InstitutionType;
  licenseNo: string;
  licenseExpiry: string; // ISO date
  phone: string;
  email: string;
  openTime: string; // "07:30"
  lateAfter: string; // check-in after this time counts as late
  absentAlertAfter: string; // no check-in and no absence request by this time raises an alert
  closeTime: string; // still checked in after this time = late pickup
  setupDone: boolean;
};

export type Branch = { id: string; name: string; address: string; phone: string };

export type Program = {
  id: string;
  name: string;
  ageFromMonths: number;
  ageToMonths: number;
  /** Children per staff member. */
  ratio: number;
};

export type ClassRoom = {
  id: string;
  name: string;
  branchId: string;
  programId: string;
  capacity: number;
};

export type Term = { id: string; name: string; start: string; end: string };
export type Holiday = { id: string; name: string; date: string };
export type AcademicCalendar = { label: string; start: string; end: string; terms: Term[]; holidays: Holiday[] };

/* ---------- Staff, roles and permissions ---------- */

export type RoleKey =
  | "owner"
  | "branch_manager"
  | "admissions"
  | "teacher"
  | "assistant"
  | "nurse"
  | "accountant"
  | "parent";

export type Area =
  | "dashboard"
  | "admissions"
  | "children"
  | "checkin"
  | "attendance"
  | "requests"
  | "daily"
  | "incidents"
  | "medication"
  | "billing"
  | "messages"
  | "reports"
  | "schedules"
  | "staff"
  | "settings";
export type Permission = "view" | "add" | "edit" | "approve";
export type PermissionMatrix = Record<RoleKey, Record<Area, Permission[]>>;

export type Staff = {
  id: string;
  name: string;
  role: Exclude<RoleKey, "parent">;
  branchId: string;
  roomIds: string[];
  phone: string;
  email: string;
  nationalId: string;
  startDate: string;
  active: boolean;
};

/** Who is using the app right now. A demo switch until real logins exist. */
export type Session = { role: RoleKey; staffId?: string; guardianPhone?: string };

/* ---------- Children ---------- */

export type Person = { name: string; relation: string; phone: string; nationalId?: string };

export type ChildInfo = {
  name: string;
  nameEn: string;
  birthDate: string; // ISO date
  gender: Gender;
  nationality: string;
  classId: string;
};

export type Guardian = {
  primary?: boolean;
  /** Court order or custody arrangement: this guardian may not pick the child up. */
  noPickup?: boolean;
  name: string;
  relation: string;
  phone: string;
  nationalId: string;
  email: string;
  address: string;
};

export type Health = {
  bloodType: string;
  allergies: string;
  medications: string;
  notes: string;
};

export type ApplicationStatus = "review" | "accepted" | "waitlist" | "missing_docs" | "rejected" | "cancelled";

export type DocumentItem = { key: string; label: string; file?: string };

export type HistoryEntry = { at: string; text: string };

/** Where an application came from: the public website form, or a school clerk who entered it. */
export type ApplicationSource = "website" | "clerk";
export type RejectionReason = "full" | "age" | "documents" | "no_visit" | "other";

export type Application = {
  id: string;
  number: string;
  child: ChildInfo;
  guardian: Guardian;
  health: Health;
  pickups: Person[];
  visit: { requested: boolean; date: string; time: string; notes: string };
  status: ApplicationStatus;
  submittedAt: string;
  documents: DocumentItem[];
  history: HistoryEntry[];
  childId?: string;
  source?: ApplicationSource;
  /** Staff member who entered it, when the source is a clerk. */
  createdBy?: string;
  rejection?: { reason: RejectionReason; note: string };
  /** A seat offered to a family on the waiting list. */
  offer?: SeatOffer;
};

export type SeatOfferStatus = "sent" | "accepted" | "declined";
export type SeatOffer = { roomId: string; sentAt: string; expiresAt: string; status: SeatOfferStatus; by: string };

export type Child = {
  id: string;
  fileNo: string;
  info: ChildInfo;
  branch: string;
  enrolledAt: string;
  guardians: Guardian[];
  emergencyPhone: string;
  pickups: Person[];
  health: Health;
  applicationId?: string;
  status: ChildStatus;
  custodyNotes: string;
  lifecycle: LifecycleEntry[];
  transfers: RoomTransfer[];
  /** Optional fee items the family signed up for (bus, ...). */
  services?: string[];
};

export type ChildStatus = "active" | "on_hold" | "withdrawn" | "graduated";
export type LifecycleEntry = { at: string; status: ChildStatus; reason: string; by: string };
export type RoomTransfer = { at: string; from: string; to: string; reason: string; by: string };

export type AttendanceStatus = "present" | "late" | "excused" | "absent";

export type AttendanceRecord = {
  status: AttendanceStatus;
  arrival?: string; // "07:45"
  /** Who brought the child, e.g. "الأب – أحمد سامي". */
  arrivedBy?: string;
  departure?: string;
  pickedUpBy?: string;
  /** Pickup by someone not on the authorised list, approved by a manager. */
  override?: { by: string; reason: string; personId: string };
  note?: string;
  requestId?: string;
};

/** date (YYYY-MM-DD) -> childId -> record */
export type AttendanceBook = Record<string, Record<string, AttendanceRecord>>;

export type RequestType = "sick" | "absence" | "early_pickup" | "complaint";
export type RequestStatus = "review" | "approved" | "rejected" | "cancelled";

export type NurseryRequest = {
  id: string;
  number: string;
  type: RequestType;
  childId: string;
  from: string;
  to?: string;
  time?: string;
  reason: string;
  status: RequestStatus;
  createdAt: string;
};

export type Alert = { id: string; title: string; at: string; href: string };

/* ---------- Billing (EGP) ---------- */

export type FeeFrequency = "monthly" | "term" | "once";

/** A fee line such as tuition, meals or bus. Empty programIds = every program. */
export type FeeItem = {
  id: string;
  name: string;
  amount: number;
  frequency: FeeFrequency;
  programIds: string[];
  optional: boolean;
};

export type BillingSettings = {
  /** Percent off tuition for the second child and after in the same family. */
  siblingDiscountPct: number;
  /** Day of the month invoices are due. */
  dueDay: number;
  /** Added once when an invoice is overdue. */
  lateFee: number;
};

export type PaymentMethod = "cash" | "transfer" | "instapay" | "fawry" | "paymob" | "card";

export type Payment = {
  id: string;
  receiptNo: string;
  at: string;
  amount: number;
  method: PaymentMethod;
  reference: string;
  by: string;
};

export type InvoiceLine = { label: string; amount: number };

export type Invoice = {
  id: string;
  number: string;
  childId: string;
  /** "2026-12" for a month, or a term id. */
  period: string;
  periodLabel: string;
  issuedAt: string;
  dueDate: string;
  lines: InvoiceLine[];
  payments: Payment[];
  cancelled: boolean;
  note: string;
};

export type InvoiceStatus = "paid" | "partial" | "unpaid" | "overdue" | "cancelled";

/* ---------- Daily care ---------- */

export type LogKind = "meal" | "nap" | "diaper" | "mood" | "note";

export type DailyLog = {
  id: string;
  childId: string;
  date: string;
  time: string;
  kind: LogKind;
  /** meal: breakfast|snack|lunch, diaper: wet|dirty|dry|potty, mood: happy|calm|tired|upset */
  value: string;
  /** meal: all|most|some|none; nap: end time "13:30" */
  extra: string;
  note: string;
  by: string;
};

export type IncidentType = "injury" | "illness" | "behavior" | "other";
export type IncidentSeverity = "minor" | "moderate" | "serious";

export type Incident = {
  id: string;
  number: string;
  childId: string;
  date: string;
  time: string;
  type: IncidentType;
  severity: IncidentSeverity;
  location: string;
  description: string;
  actionTaken: string;
  reportedBy: string;
  witnesses: string;
  parentNotifiedAt?: string;
  parentAckAt?: string;
  parentAckBy?: string;
  closed: boolean;
};

export type MedicationPlan = {
  id: string;
  childId: string;
  name: string;
  dose: string;
  times: string[];
  from: string;
  to: string;
  instructions: string;
  /** Guardian who signed the written consent. */
  consentBy: string;
  active: boolean;
};

export type MedicationDose = {
  id: string;
  planId: string;
  date: string;
  time: string;
  status: "given" | "skipped";
  givenAt: string;
  by: string;
  note: string;
};

/* ---------- Communication ---------- */

export type AnnouncementAudience = { kind: "all" } | { kind: "branch"; id: string } | { kind: "room"; id: string };

export type Announcement = {
  id: string;
  title: string;
  body: string;
  audience: AnnouncementAudience;
  at: string;
  by: string;
  /** Guardian phones that opened it. */
  readBy: string[];
};

/** One family conversation per child, between the nursery staff and the guardians. */
export type Message = {
  id: string;
  childId: string;
  from: "staff" | "parent";
  author: string;
  text: string;
  at: string;
  /** Read by the other side. */
  read: boolean;
};

/* ---------- Staff scheduling ---------- */

/** One block of a class's weekly timetable. weekday: 0 = Sunday … 6 = Saturday. */
export type ActivityKind = "arrival" | "meal" | "learning" | "outdoor" | "art" | "nap" | "story" | "departure";
export type ScheduleSlot = {
  id: string;
  roomId: string;
  weekday: number;
  start: string;
  end: string;
  activity: string;
  kind: ActivityKind;
  notes?: string;
};

/** A weekly shift. weekday: 0 = Sunday … 6 = Saturday. */
export type Shift = { id: string; staffId: string; weekday: number; start: string; end: string; roomId: string };
