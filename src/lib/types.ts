export type Gender = "female" | "male";

export type ClassRoom = {
  id: string;
  name: string;
  ageRange: string;
  capacity: number;
  teacher: string;
};

export type Person = { name: string; relation: string; phone: string };

export type ChildInfo = {
  name: string;
  nameEn: string;
  birthDate: string; // ISO date
  gender: Gender;
  nationality: string;
  classId: string;
};

export type Guardian = {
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
};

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
};

export type AttendanceStatus = "present" | "late" | "excused" | "absent";

export type AttendanceRecord = {
  status: AttendanceStatus;
  arrival?: string; // "07:45"
  note?: string;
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
