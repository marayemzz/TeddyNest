import type {
  ScheduleSlot,
  AcademicCalendar,
  Announcement,
  Message,
  Shift,
  BillingSettings,
  DailyLog,
  FeeItem,
  Incident,
  Invoice,
  MedicationDose,
  MedicationPlan,
  Application,
  AttendanceBook,
  Branch,
  Child,
  ClassRoom,
  Institution,
  NurseryRequest,
  PermissionMatrix,
  Program,
  Staff,
} from "./types";

/** Sample data taken from the Figma screens. Replaced by the API later. */

export const seedInstitution: Institution = {
  name: "حضانة تيدي نست",
  nameEn: "TeddyNest Nursery",
  type: "moss_nursery",
  licenseNo: "MOSS-CAI-2024-0187",
  licenseExpiry: "2027-03-31",
  phone: "0225551234",
  email: "info@teddynest.com",
  openTime: "07:30",
  lateAfter: "08:30",
  absentAlertAfter: "09:30",
  closeTime: "15:00",
  setupDone: true,
};

export const seedBranches: Branch[] = [
  { id: "maadi", name: "فرع المعادي", address: "شارع ٩، المعادي – القاهرة", phone: "0225551234" },
  { id: "nasr", name: "فرع مدينة نصر", address: "شارع عباس العقاد، مدينة نصر – القاهرة", phone: "0222771234" },
];

/** Ratios are editable defaults; each nursery sets its own in setup. */
export const seedPrograms: Program[] = [
  { id: "toddlers", name: "الدارجون", ageFromMonths: 12, ageToMonths: 24, ratio: 5 },
  { id: "pre", name: "ما قبل الروضة", ageFromMonths: 24, ageToMonths: 36, ratio: 8 },
  { id: "nursery", name: "الحضانة", ageFromMonths: 36, ageToMonths: 48, ratio: 10 },
  { id: "kg", name: "التمهيدي", ageFromMonths: 48, ageToMonths: 60, ratio: 12 },
];

export const seedRooms: ClassRoom[] = [
  { id: "birds", name: "P1-A", branchId: "maadi", programId: "pre", capacity: 15 },
  { id: "butterflies", name: "N2-A", branchId: "maadi", programId: "nursery", capacity: 20 },
  { id: "stars", name: "KG1-A", branchId: "maadi", programId: "kg", capacity: 20 },
  { id: "moons", name: "KG1-B", branchId: "nasr", programId: "kg", capacity: 20 },
  { id: "bees", name: "N2-B", branchId: "nasr", programId: "nursery", capacity: 18 },
  { id: "roses", name: "P1-B", branchId: "nasr", programId: "pre", capacity: 15 },
];

export const seedCalendar: AcademicCalendar = {
  label: "٢٠٢٦/٢٠٢٧",
  start: "2026-09-01",
  end: "2027-06-30",
  terms: [
    { id: "t1", name: "الفصل الدراسي الأول", start: "2026-09-01", end: "2027-01-21" },
    { id: "t2", name: "الفصل الدراسي الثاني", start: "2027-02-07", end: "2027-06-30" },
  ],
  holidays: [
    { id: "h1", name: "عيد الميلاد المجيد", date: "2027-01-07" },
    { id: "h2", name: "عيد الشرطة وثورة يناير", date: "2027-01-25" },
  ],
};

const st = (
  n: number,
  name: string,
  role: Staff["role"],
  branchId: string,
  roomIds: string[],
  phone: string,
): Staff => ({
  id: `st-${n}`,
  name,
  role,
  branchId,
  roomIds,
  phone,
  email: "",
  nationalId: "",
  startDate: "2025-09-01",
  active: true,
});

export const seedStaff: Staff[] = [
  { ...st(1, "Sarah Ahmed", "owner", "maadi", [], "01000000001"), email: "sarah@teddynest.com" },
  st(2, "أ. ريهام منصور", "branch_manager", "maadi", [], "01000000002"),
  st(3, "أ. شيماء عبد الحميد", "admissions", "maadi", [], "01000000003"),
  st(4, "أ. ندى فاروق", "teacher", "maadi", ["birds"], "01000000004"),
  st(5, "أ. هبة سعيد", "teacher", "maadi", ["butterflies"], "01000000005"),
  st(6, "أ. منى رشاد", "teacher", "maadi", ["stars"], "01000000006"),
  st(7, "أ. رنا عادل", "teacher", "nasr", ["moons"], "01000000007"),
  st(8, "أ. سارة يوسف", "teacher", "nasr", ["bees"], "01000000008"),
  st(9, "أ. دينا كامل", "teacher", "nasr", ["roses"], "01000000009"),
  st(10, "أمل حسن", "assistant", "maadi", ["butterflies", "birds"], "01000000010"),
  st(11, "د. نهى الشريف", "nurse", "maadi", [], "01000000011"),
  st(12, "أ. كريم فهمي", "accountant", "maadi", [], "01000000012"),
];

const all = ["view", "add", "edit", "approve"] as const;

export const defaultPermissions: PermissionMatrix = {
  owner: {
    dashboard: [...all],
    admissions: [...all],
    children: [...all],
    checkin: [...all],
    attendance: [...all],
    requests: [...all],
    staff: [...all],
    settings: [...all],
    daily: [...all],
    incidents: [...all],
    medication: [...all],
    billing: [...all],
    messages: [...all],
    reports: [...all],
    schedules: [...all],
  },
  branch_manager: {
    dashboard: ["view"],
    admissions: [...all],
    children: [...all],
    checkin: [...all],
    attendance: [...all],
    requests: [...all],
    staff: ["view", "add", "edit"],
    settings: ["view"],
    daily: [...all],
    incidents: [...all],
    medication: [...all],
    billing: [...all],
    messages: [...all],
    reports: ["view"],
    schedules: [...all],
  },
  admissions: {
    dashboard: ["view"],
    admissions: [...all],
    children: ["view", "add"],
    checkin: [],
    attendance: ["view"],
    requests: ["view"],
    staff: [],
    settings: [],
    daily: [],
    incidents: [],
    medication: [],
    billing: ["view"],
    messages: ["view", "add"],
    reports: ["view"],
    schedules: ["view"],
  },
  teacher: {
    dashboard: ["view"],
    admissions: [],
    children: ["view"],
    checkin: ["view", "add"],
    attendance: ["view", "add", "edit"],
    requests: ["view", "add"],
    staff: [],
    settings: [],
    daily: ["view", "add", "edit"],
    incidents: ["view", "add"],
    medication: ["view", "add"],
    billing: [],
    messages: ["view", "add"],
    reports: [],
    schedules: ["view", "edit"],
  },
  assistant: {
    dashboard: [],
    admissions: [],
    children: ["view"],
    checkin: ["view", "add"],
    attendance: ["view", "add"],
    requests: ["view"],
    staff: [],
    settings: [],
    daily: ["view", "add"],
    incidents: ["view", "add"],
    medication: ["view"],
    billing: [],
    messages: ["view"],
    reports: [],
    schedules: ["view"],
  },
  nurse: {
    dashboard: [],
    admissions: [],
    children: ["view", "edit"],
    checkin: ["view"],
    attendance: ["view"],
    requests: ["view", "approve"],
    staff: [],
    settings: [],
    daily: ["view"],
    incidents: [...all],
    medication: [...all],
    billing: [],
    messages: ["view", "add"],
    reports: [],
    schedules: ["view"],
  },
  accountant: {
    dashboard: ["view"],
    admissions: ["view"],
    children: ["view"],
    checkin: [],
    attendance: ["view"],
    requests: [],
    staff: [],
    settings: [],
    daily: [],
    incidents: [],
    medication: [],
    billing: [...all],
    messages: ["view", "add"],
    reports: ["view"],
    schedules: [],
  },
  parent: {
    dashboard: ["view"],
    admissions: [],
    children: ["view"],
    checkin: [],
    attendance: ["view"],
    requests: ["view", "add"],
    staff: [],
    settings: [],
    daily: ["view"],
    incidents: ["view", "approve"],
    medication: ["view"],
    billing: ["view"],
    messages: ["view", "add"],
    reports: [],
    schedules: ["view"],
  },
};

const defaultDocs = () => [
  { key: "birth", label: "شهادة الميلاد" },
  { key: "photo", label: "صورة شخصية للطفل" },
  { key: "nid", label: "بطاقة الرقم القومي لولي الأمر" },
  { key: "vaccine", label: "شهادة التطعيمات" },
];

type ChildSeed = [
  name: string,
  nameEn: string,
  gender: "female" | "male",
  birth: string,
  father: string,
  mother: string,
  phone: string,
];

const childSeeds: ChildSeed[] = [
  ["ليلى أحمد سامي", "Laila Ahmed Samy", "female", "2023-05-12", "أحمد سامي عبد الله", "سارة محمود", "01012345678"],
  ["يوسف محمد علي", "Youssef Mohamed Ali", "male", "2022-11-03", "محمد علي حسن", "منى حسن", "01011122233"],
  ["مريم خالد حسن", "Mariam Khaled Hassan", "female", "2023-01-20", "خالد حسن فهمي", "داليا مراد", "01022233344"],
  ["آدم طارق فؤاد", "Adam Tarek Fouad", "male", "2022-09-14", "طارق فؤاد سليم", "نهى أمين", "01033344455"],
  ["سلمى عمرو نبيل", "Salma Amr Nabil", "female", "2023-03-08", "عمرو نبيل شاكر", "ياسمين عزت", "01044455566"],
  ["عمر هشام يحيى", "Omar Hesham Yehia", "male", "2022-12-25", "هشام يحيى زكي", "إيمان صبري", "01055566677"],
  ["جنى مصطفى عادل", "Jana Mostafa Adel", "female", "2023-02-17", "مصطفى عادل نصر", "سعاد حامد", "01066677788"],
  ["حمزة إبراهيم سعيد", "Hamza Ibrahim Saeed", "male", "2022-10-30", "إبراهيم سعيد طه", "ريم فتحي", "01077788899"],
];

export const seedChildren: Child[] = childSeeds.map(([name, nameEn, gender, birth, father, mother, phone], i) => ({
  id: `ch-${124 - i}`,
  fileNo: `CH-2026-${String(124 - i).padStart(4, "0")}`,
  info: { name, nameEn, birthDate: birth, gender, nationality: "مصرية", classId: "butterflies" },
  branch: "maadi",
  enrolledAt: "2026-01-01",
  guardians: [
    {
      primary: true,
      name: father,
      relation: "الأب",
      phone,
      nationalId: "28801011234567",
      email: `${nameEn.split(" ")[1].toLowerCase()}.${nameEn.split(" ")[2].toLowerCase()}@mail.com`,
      address: "المعادي – القاهرة",
    },
    {
      name: mother,
      relation: "الأم",
      phone: "01098765432",
      nationalId: "",
      email: "",
      address: "المعادي – القاهرة",
    },
  ],
  emergencyPhone: "0225551234",
  pickups: [
    { name: father, relation: "الأب", phone },
    { name: mother, relation: "الأم", phone: "01098765432" },
  ],
  health:
    i === 0
      ? {
          bloodType: "O+",
          allergies: "الفول السوداني",
          medications: "لا يوجد",
          notes: "تحتاج متابعة عند تناول الوجبات الخفيفة",
        }
      : { bloodType: "A+", allergies: "", medications: "لا يوجد", notes: "" },
  status: "active",
  services: i % 3 === 0 ? ["fee-bus"] : [],
  custodyNotes: "",
  lifecycle: [{ at: "2026-01-01T09:00:00", status: "active", reason: "التحاق بالحضانة", by: "Sarah Ahmed" }],
  transfers: [],
}));

// Laila's profile in Figma has an uncle as a third authorised pickup.
seedChildren[0].pickups.push({ name: "محمود سامي", relation: "العم", phone: "01155443322" });

type AppSeed = [
  num: number,
  name: string,
  nameEn: string,
  gender: "female" | "male",
  birth: string,
  classId: string,
  guardian: string,
  status: Application["status"],
  submitted: string,
  visit: string,
];

const appSeeds: AppSeed[] = [
  [
    148,
    "نور ياسر كمال",
    "Nour Yasser Kamal",
    "female",
    "2023-05-12",
    "butterflies",
    "ياسر كمال عبد الله",
    "review",
    "2026-12-20",
    "2026-12-22",
  ],
  [
    147,
    "زياد شريف منير",
    "Ziad Sherif Mounir",
    "male",
    "2022-04-02",
    "stars",
    "شريف منير",
    "accepted",
    "2026-12-18",
    "2026-12-23",
  ],
  [
    146,
    "فريدة وليد رأفت",
    "Farida Walid Raafat",
    "female",
    "2024-01-19",
    "birds",
    "وليد رأفت",
    "waitlist",
    "2026-12-15",
    "",
  ],
  [
    145,
    "مالك أيمن جمال",
    "Malek Ayman Gamal",
    "male",
    "2023-06-28",
    "butterflies",
    "أيمن جمال",
    "missing_docs",
    "2026-12-14",
    "2026-12-21",
  ],
  [
    144,
    "هنا محمود رضا",
    "Hana Mahmoud Reda",
    "female",
    "2022-08-07",
    "stars",
    "محمود رضا",
    "accepted",
    "2026-12-12",
    "2026-12-16",
  ],
  [
    143,
    "سليم عادل بكر",
    "Selim Adel Bakr",
    "male",
    "2024-02-11",
    "birds",
    "عادل بكر",
    "review",
    "2026-12-11",
    "2026-12-24",
  ],
  [
    142,
    "رقية حسام الدين",
    "Roqaya Hossam Eldin",
    "female",
    "2023-04-04",
    "butterflies",
    "حسام الدين فاروق",
    "cancelled",
    "2026-12-08",
    "",
  ],
  [
    141,
    "تميم رامي عزمي",
    "Tamim Ramy Azmy",
    "male",
    "2022-07-21",
    "stars",
    "رامي عزمي",
    "accepted",
    "2026-12-05",
    "2026-12-09",
  ],
  [
    140,
    "لارا سامح مجدي",
    "Lara Sameh Magdy",
    "female",
    "2023-07-09",
    "butterflies",
    "سامح مجدي",
    "waitlist",
    "2026-11-28",
    "",
  ],
  [139, "علي نادر صلاح", "Ali Nader Salah", "male", "2024-03-02", "birds", "نادر صلاح", "waitlist", "2026-11-20", ""],
  [
    138,
    "يحيى طارق سالم",
    "Yehia Tarek Salem",
    "male",
    "2024-05-14",
    "birds",
    "طارق سالم",
    "rejected",
    "2026-11-18",
    "",
  ],
  [
    137,
    "ملك أحمد زكي",
    "Malak Ahmed Zaki",
    "female",
    "2023-02-22",
    "butterflies",
    "أحمد زكي",
    "accepted",
    "2026-11-15",
    "",
  ],
  [136, "آسر هاني فؤاد", "Aser Hany Fouad", "male", "2022-06-30", "stars", "هاني فؤاد", "review", "2026-11-12", ""],
  [
    135,
    "جودي كريم صبري",
    "Joudy Karim Sabry",
    "female",
    "2023-09-03",
    "butterflies",
    "كريم صبري",
    "rejected",
    "2026-11-10",
    "",
  ],
  [134, "عمر خالد نصر", "Omar Khaled Nasr", "male", "2024-04-17", "birds", "خالد نصر", "waitlist", "2026-11-05", ""],
];

export const seedApplications: Application[] = appSeeds.map(
  ([num, name, nameEn, gender, birth, classId, guardian, status, submitted, visit]) => ({
    id: `app-${num}`,
    number: `APP-${String(num).padStart(4, "0")}`,
    child: { name, nameEn, birthDate: birth, gender, nationality: "مصرية", classId },
    guardian: {
      name: guardian,
      relation: "الأب",
      phone: "01012345678",
      nationalId: "28801011234567",
      email: `${nameEn.split(" ")[1].toLowerCase()}@mail.com`,
      address: "المعادي – القاهرة",
    },
    health: { bloodType: "O+", allergies: num === 148 ? "الفول السوداني" : "", medications: "لا يوجد", notes: "" },
    pickups: [{ name: "سارة محمود", relation: "الأم", phone: "01098765432" }],
    visit: { requested: Boolean(visit), date: visit, time: "10:00", notes: "نفضل الزيارة صباحًا" },
    status,
    source: num % 3 === 0 ? "clerk" : "website",
    createdBy: num % 3 === 0 ? "أ. شيماء عبد الحميد" : undefined,
    rejection:
      status === "rejected"
        ? num === 138
          ? { reason: "full", note: "" }
          : { reason: "age", note: "يمكن التقديم مرة أخرى في سبتمبر القادم" }
        : undefined,
    submittedAt: `${submitted}T10:15:00`,
    documents: defaultDocs().map((d) =>
      d.key === "vaccine" && (status === "review" || status === "missing_docs")
        ? d
        : { ...d, file: `${d.key}-${num}.pdf` },
    ),
    history: [
      {
        at: `${submitted}T10:15:00`,
        text:
          num % 3 === 0
            ? "تم إدخال الطلب بواسطة أ. شيماء عبد الحميد (موظفة القبول)"
            : "تم تقديم الطلب بواسطة ولي الأمر من موقع الحضانة",
      },
      ...(visit ? [{ at: `${submitted}T12:00:00`, text: `تم حجز زيارة للحضانة يوم ${visit}` }] : []),
    ],
  }),
);

export function seedAttendance(today: string): AttendanceBook {
  const ids = seedChildren.map((c) => c.id);
  const sample: AttendanceBook[string] = {
    [ids[0]]: { status: "present", arrival: "07:45", arrivedBy: "الأب – أحمد سامي عبد الله" },
    [ids[1]]: { status: "present", arrival: "08:05", arrivedBy: "الأم – منى حسن" },
    [ids[2]]: { status: "late", arrival: "08:40", arrivedBy: "الأب – خالد حسن فهمي", note: "تأخير بسبب المواصلات" },
    [ids[3]]: { status: "excused", note: "إذن مرض حتى ٢٣/١٢", requestId: "req-311" },
    [ids[4]]: { status: "present", arrival: "07:55", arrivedBy: "الأب – عمرو نبيل شاكر" },
    [ids[6]]: { status: "present", arrival: "08:10", arrivedBy: "الأم – سعاد حامد" },
    [ids[7]]: { status: "present", arrival: "07:50", arrivedBy: "الأم – ريم فتحي" },
  };
  return { ...pastAttendance(today), [today]: sample };
}

/** About three months of school days (Friday off) before today, so reports have history. */
function pastAttendance(today: string): AttendanceBook {
  const book: AttendanceBook = {};
  const d = new Date(`${today}T12:00:00`);
  for (let k = 1; k <= 90; k++) {
    d.setDate(d.getDate() - 1);
    if (d.getDay() === 5) continue;
    const date = d.toISOString().slice(0, 10);
    const day: AttendanceBook[string] = {};
    seedChildren.forEach((c, i) => {
      const r = (k * 37 + i * 101 + d.getDate() * 13) % 100;
      if (r < 6) day[c.id] = { status: "absent" };
      else if (r < 10) day[c.id] = { status: "excused", note: "إذن غياب" };
      else {
        const late = r > 92;
        const arrival = late ? "08:45" : `07:${String(40 + (r % 20)).padStart(2, "0")}`;
        const g = c.guardians[r % 2] ?? c.guardians[0];
        day[c.id] = {
          status: late ? "late" : "present",
          arrival,
          arrivedBy: `${g.relation} – ${g.name}`,
          departure: `14:${String(30 + (r % 25)).padStart(2, "0")}`,
          pickedUpBy: `${g.relation} – ${g.name}`,
        };
      }
    });
    book[date] = day;
  }
  return book;
}

const rq = (
  n: number,
  type: NurseryRequest["type"],
  childIdx: number,
  from: string,
  to: string | undefined,
  status: NurseryRequest["status"],
  reason: string,
): NurseryRequest => ({
  id: `req-${n}`,
  number: `REQ-${String(n).padStart(4, "0")}`,
  type,
  childId: seedChildren[childIdx].id,
  from,
  to,
  status,
  reason,
  createdAt: `${from}T08:00:00`,
});

export const seedRequests: NurseryRequest[] = [
  rq(311, "sick", 3, "2026-12-21", "2026-12-23", "approved", "نزلة برد"),
  rq(310, "absence", 0, "2026-12-25", undefined, "review", "سفر عائلي"),
  rq(309, "absence", 5, "2026-12-24", undefined, "review", "مناسبة عائلية"),
  rq(308, "sick", 2, "2026-12-18", "2026-12-19", "approved", "ارتفاع في الحرارة"),
  rq(307, "absence", 7, "2026-12-15", undefined, "rejected", "بدون سبب واضح"),
  rq(306, "sick", 4, "2026-12-12", undefined, "approved", "موعد طبيب"),
  rq(305, "absence", 1, "2026-12-10", undefined, "cancelled", "تم الإلغاء من ولي الأمر"),
  rq(304, "sick", 6, "2026-12-08", undefined, "approved", "التهاب في الحلق"),
  { ...rq(312, "early_pickup", 1, "2026-12-20", undefined, "review", "موعد طبيب"), time: "12:30" },
  rq(313, "complaint", 2, "2026-12-19", undefined, "review", "تأخر الحافلة صباحًا"),
];

/** Monthly attendance rate (Jan → Dec) for the dashboard chart. */
export const monthlyAttendance = [62, 64, 63, 66, 68, 67, 71, 74, 73, 76, 75, 82];

/* ---------- Billing ---------- */

export const seedBilling: BillingSettings = { siblingDiscountPct: 10, dueDay: 5, lateFee: 150 };

export const seedFeeItems: FeeItem[] = [
  {
    id: "fee-tuition-pre",
    name: "المصروفات الشهرية",
    amount: 3200,
    frequency: "monthly",
    programIds: ["toddlers", "pre"],
    optional: false,
  },
  {
    id: "fee-tuition",
    name: "المصروفات الشهرية",
    amount: 3800,
    frequency: "monthly",
    programIds: ["nursery", "kg"],
    optional: false,
  },
  { id: "fee-meals", name: "الوجبات", amount: 650, frequency: "monthly", programIds: [], optional: false },
  { id: "fee-bus", name: "الباص", amount: 900, frequency: "monthly", programIds: [], optional: true },
  { id: "fee-activities", name: "الأنشطة والخامات", amount: 1200, frequency: "term", programIds: [], optional: false },
  { id: "fee-reg", name: "رسوم التسجيل", amount: 2500, frequency: "once", programIds: [], optional: false },
];

/** December invoices for the sample children: some paid, some partly paid, some open. */
export function seedInvoices(): Invoice[] {
  return [...seedDecember(), ...seedPastInvoices()];
}

/** September to November: issued on the 1st and paid in full, so reports show a trend. */
function seedPastInvoices(): Invoice[] {
  const periods: [period: string, name: string, base: number][] = [
    ["2026-09", "سبتمبر", 201],
    ["2026-10", "أكتوبر", 301],
    ["2026-11", "نوفمبر", 401],
  ];
  const methods = ["cash", "instapay", "fawry", "transfer", "card"] as const;
  return periods.flatMap(([period, name, base]) =>
    seedChildren.map((c, i) => {
      const n = base + i;
      const lines = [
        { label: `المصروفات الشهرية – ${name}`, amount: 3800 },
        { label: `الوجبات – ${name}`, amount: 650 },
        ...(i % 3 === 0 ? [{ label: `الباص – ${name}`, amount: 900 }] : []),
      ];
      const total = lines.reduce((s, l) => s + l.amount, 0);
      const method = methods[(i + base) % methods.length];
      return {
        id: `inv-${n}`,
        number: `INV-2026-${String(n).padStart(4, "0")}`,
        childId: c.id,
        period,
        periodLabel: `${name} ٢٠٢٦`,
        issuedAt: `${period}-01`,
        dueDate: `${period}-05`,
        lines,
        payments: [
          {
            id: `pay-${n}`,
            receiptNo: `RC-2026-${String(n).padStart(4, "0")}`,
            at: `${period}-0${(i % 5) + 2}T10:30:00`,
            amount: total,
            method,
            reference: method === "fawry" ? `FWR-${88000000 + n}` : method === "instapay" ? `IPN-${50000 + n}` : "",
            by: "أ. كريم فهمي",
          },
        ],
        cancelled: false,
        note: "",
      };
    }),
  );
}

function seedDecember(): Invoice[] {
  return seedChildren.map((c, i) => {
    const n = 501 + i;
    const lines = [
      { label: "المصروفات الشهرية – ديسمبر", amount: 3800 },
      { label: "الوجبات – ديسمبر", amount: 650 },
      ...(i % 3 === 0 ? [{ label: "الباص – ديسمبر", amount: 900 }] : []),
    ];
    const total = lines.reduce((s, l) => s + l.amount, 0);
    const paid = i < 4 ? total : i === 4 ? 2000 : 0;
    return {
      id: `inv-${n}`,
      number: `INV-2026-${String(n).padStart(4, "0")}`,
      childId: c.id,
      period: "2026-12",
      periodLabel: "ديسمبر ٢٠٢٦",
      issuedAt: "2026-12-01",
      dueDate: "2026-12-05",
      lines,
      payments: paid
        ? [
            {
              id: `pay-${n}`,
              receiptNo: `RC-2026-${String(n).padStart(4, "0")}`,
              at: `2026-12-0${(i % 4) + 2}T10:30:00`,
              amount: paid,
              method: (["cash", "instapay", "fawry", "transfer", "cash"] as const)[i],
              reference: i === 2 ? "FWR-88231904" : i === 1 ? "IPN-55120" : "",
              by: "أ. كريم فهمي",
            },
          ]
        : [],
      cancelled: false,
      note: "",
    };
  });
}

/* ---------- Daily care ---------- */

export function seedLogs(today: string): DailyLog[] {
  const ids = seedChildren.map((c) => c.id);
  const by = "أ. هبة سعيد";
  const l = (
    n: number,
    childId: string,
    time: string,
    kind: DailyLog["kind"],
    value: string,
    extra = "",
    note = "",
  ): DailyLog => ({
    id: `log-${n}`,
    childId,
    date: today,
    time,
    kind,
    value,
    extra,
    note,
    by,
  });
  return [
    l(1, ids[0], "08:30", "meal", "breakfast", "all"),
    l(2, ids[1], "08:30", "meal", "breakfast", "most"),
    l(3, ids[2], "08:45", "meal", "breakfast", "some", "لم تكمل الفطار بسبب التأخير"),
    l(4, ids[4], "08:30", "meal", "breakfast", "all"),
    l(5, ids[0], "10:00", "mood", "happy"),
    l(6, ids[1], "10:00", "mood", "calm"),
    l(7, ids[0], "10:30", "meal", "snack", "all", "سناك بدون مكسرات"),
    l(8, ids[6], "11:00", "diaper", "potty"),
  ];
}

export function seedIncidents(today: string): Incident[] {
  return [
    {
      id: "inc-21",
      number: "INC-0021",
      childId: seedChildren[1].id,
      date: today,
      time: "10:40",
      type: "injury",
      severity: "minor",
      location: "الحديقة",
      description: "وقع يوسف أثناء اللعب على الزحليقة وحصل خدش بسيط في الركبة.",
      actionTaken: "تم تنظيف الجرح ووضع لاصق طبي بواسطة الممرضة.",
      reportedBy: "أ. هبة سعيد",
      witnesses: "أمل حسن",
      parentNotifiedAt: `${today}T10:55:00`,
      closed: false,
    },
    {
      id: "inc-20",
      number: "INC-0020",
      childId: seedChildren[5].id,
      date: "2026-12-21",
      time: "12:15",
      type: "illness",
      severity: "moderate",
      location: "الفصل",
      description: "ارتفاع في الحرارة ٣٨٫٢ قبل الغداء.",
      actionTaken: "تم عزل الطفل في غرفة الممرضة والاتصال بولي الأمر لاستلامه.",
      reportedBy: "د. نهى الشريف",
      witnesses: "",
      parentNotifiedAt: "2026-12-21T12:20:00",
      parentAckAt: "2026-12-21T13:05:00",
      parentAckBy: "هشام يحيى زكي",
      closed: true,
    },
  ];
}

export function seedMedication(today: string): { plans: MedicationPlan[]; doses: MedicationDose[] } {
  const shift = (days: number) => {
    const d = new Date(`${today}T12:00:00`);
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  };
  return {
    plans: [
      {
        id: "med-1",
        childId: seedChildren[2].id,
        name: "شراب مضاد حيوي",
        dose: "٥ مل",
        times: ["10:00", "14:00"],
        from: shift(-3),
        to: shift(3),
        instructions: "بعد الأكل",
        consentBy: "خالد حسن فهمي",
        active: true,
      },
    ],
    doses: [
      {
        id: "dose-1",
        planId: "med-1",
        date: today,
        time: "10:00",
        status: "given",
        givenAt: `${today}T10:05:00`,
        by: "د. نهى الشريف",
        note: "",
      },
    ],
  };
}

/* ---------- Phase 3: communication and scheduling ---------- */

const dayShift = (today: string, days: number) => {
  const d = new Date(`${today}T12:00:00`);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};

export function seedAnnouncements(today: string): Announcement[] {
  return [
    {
      id: "ann-3",
      title: "حفلة نهاية الفصل الدراسي الأول",
      body: "ندعوكم لحضور حفل نهاية الفصل يوم الخميس القادم الساعة ١١ صباحًا في قاعة فرع المعادي. يرجى إرسال ملابس الحفل مع الطفل يوم الأربعاء.",
      audience: { kind: "all" },
      at: `${dayShift(today, -1)}T13:20:00`,
      by: "Sarah Ahmed",
      readBy: [],
    },
    {
      id: "ann-2",
      title: "رحلة فصل N2-A إلى حديقة الأزهر",
      body: "رحلة فصل N2-A يوم الأحد. يرجى توقيع الموافقة وإرسال وجبة خفيفة وزجاجة مياه.",
      audience: { kind: "room", id: "butterflies" },
      at: `${dayShift(today, -3)}T10:05:00`,
      by: "أ. هبة سعيد",
      readBy: ["01022233344", "01044455566"],
    },
    {
      id: "ann-1",
      title: "تحديث مواعيد الأتوبيس – فرع مدينة نصر",
      body: "بداية من الأسبوع القادم يتحرك الأتوبيس ٧:١٥ صباحًا بدلًا من ٧:٣٠.",
      audience: { kind: "branch", id: "nasr" },
      at: `${dayShift(today, -6)}T09:00:00`,
      by: "أ. ريهام منصور",
      readBy: [],
    },
  ];
}

export function seedMessages(today: string): Message[] {
  const y = dayShift(today, -1);
  return [
    {
      id: "msg-1",
      childId: "ch-123",
      from: "parent",
      author: "محمد علي حسن",
      text: "صباح الخير، يوسف كان عنده كحة خفيفة امبارح، ياريت تتابعوا معاه النهارده.",
      at: `${y}T07:55:00`,
      read: true,
    },
    {
      id: "msg-2",
      childId: "ch-123",
      from: "staff",
      author: "أ. هبة سعيد",
      text: "صباح النور، أكيد هنتابع وهنبلغ حضرتك لو في أي جديد. أكل كويس في الفطار.",
      at: `${y}T08:40:00`,
      read: true,
    },
    {
      id: "msg-3",
      childId: "ch-123",
      from: "parent",
      author: "محمد علي حسن",
      text: "شكرًا جدًا. هل في نشاط رسم بكره؟ عايز أبعت له المريلة.",
      at: `${today}T07:30:00`,
      read: false,
    },
    {
      id: "msg-4",
      childId: "ch-122",
      from: "staff",
      author: "أ. هبة سعيد",
      text: "مريم نامت ساعة ونص النهارده وكانت مبسوطة جدًا في نشاط الصلصال.",
      at: `${y}T14:10:00`,
      read: true,
    },
    {
      id: "msg-5",
      childId: "ch-120",
      from: "parent",
      author: "عمرو نبيل شاكر",
      text: "سلمى هتتأخر بكره نص ساعة عندها ميعاد دكتور.",
      at: `${today}T06:50:00`,
      read: false,
    },
  ];
}

/** Saturday to Thursday (weekday 6, 0–4): Friday is the weekly day off. */
export const workDays = [6, 0, 1, 2, 3, 4];

export function seedShifts(): Shift[] {
  const plan: [staffId: string, start: string, end: string, roomId: string][] = [
    ["st-4", "07:30", "15:30", "birds"],
    ["st-5", "07:30", "15:30", "butterflies"],
    ["st-6", "07:30", "15:30", "stars"],
    ["st-7", "07:30", "15:30", "moons"],
    ["st-8", "07:30", "15:30", "bees"],
    ["st-9", "07:30", "15:30", "roses"],
    ["st-10", "10:00", "17:00", "butterflies"],
  ];
  const shifts = plan.flatMap(([staffId, start, end, roomId]) =>
    workDays.map((weekday) => ({ id: `sh-${staffId}-${weekday}`, staffId, weekday, start, end, roomId })),
  );
  // Thursday: the butterflies teacher starts late, so the room is short until the assistant arrives.
  return shifts.map((s) => (s.id === "sh-st-5-4" ? { ...s, start: "09:00" } : s));
}

/** A weekly timetable for every class: the same day shape, with the learning and activity blocks changing by day. */
export function seedScheduleSlots(): ScheduleSlot[] {
  const learning: Record<number, string> = {
    6: "حلقة الصباح: الحروف العربية",
    0: "حلقة الصباح: الأرقام والعد",
    1: "حلقة الصباح: كلمات إنجليزية",
    2: "حلقة الصباح: الألوان والأشكال",
    3: "حلقة الصباح: اكتشاف وعلوم",
    4: "حلقة الصباح: الحيوانات من حولنا",
  };
  const activity: Record<number, [string, ScheduleSlot["kind"]]> = {
    6: ["رسم وتلوين", "art"],
    0: ["موسيقى وأناشيد", "art"],
    1: ["ألعاب حركية ورياضة", "outdoor"],
    2: ["صلصال وأشغال يدوية", "art"],
    3: ["مسرح عرائس", "story"],
    4: ["يوم اللعب بالماء والرمل", "outdoor"],
  };
  const out: ScheduleSlot[] = [];
  for (const room of seedRooms) {
    for (const day of workDays) {
      const blocks: [string, string, string, ScheduleSlot["kind"]][] = [
        ["07:30", "08:30", "الاستقبال واللعب الحر", "arrival"],
        ["08:30", "09:00", "الفطار", "meal"],
        ["09:00", "09:45", learning[day], "learning"],
        ["09:45", "10:30", "اللعب في الحديقة", "outdoor"],
        ["10:30", "11:15", activity[day][0], activity[day][1]],
        ["11:15", "12:00", "الغداء", "meal"],
        ["12:00", "13:30", "القيلولة", "nap"],
        ["13:30", "14:15", "قصة ونشاط هادئ", "story"],
        ["14:15", "15:00", "الاستعداد للانصراف", "departure"],
      ];
      blocks.forEach(([start, end, name, kind], i) =>
        out.push({ id: `sl-${room.id}-${day}-${i}`, roomId: room.id, weekday: day, start, end, activity: name, kind }),
      );
    }
  }
  return out;
}
