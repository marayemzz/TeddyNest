import type { Alert, Application, AttendanceBook, Child, ClassRoom, NurseryRequest } from "./types";

/** Sample data taken from the Figma screens. Replaced by the API later. */

export const branches = [
  { id: "maadi", name: "فرع المعادي" },
  { id: "nasr", name: "فرع مدينة نصر" },
];

export const classes: ClassRoom[] = [
  { id: "birds", name: "العصافير", ageRange: "٢–٣ سنوات", capacity: 15, teacher: "أ. ندى فاروق" },
  { id: "butterflies", name: "الفراشات", ageRange: "٣–٤ سنوات", capacity: 20, teacher: "أ. هبة سعيد" },
  { id: "stars", name: "النجوم", ageRange: "٤–٥ سنوات", capacity: 20, teacher: "أ. منى رشاد" },
  { id: "moons", name: "الأقمار", ageRange: "٤–٥ سنوات", capacity: 20, teacher: "أ. رنا عادل" },
  { id: "bees", name: "النحلات", ageRange: "٣–٤ سنوات", capacity: 18, teacher: "أ. سارة يوسف" },
  { id: "roses", name: "الورود", ageRange: "٢–٣ سنوات", capacity: 15, teacher: "أ. دينا كامل" },
];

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
    submittedAt: `${submitted}T10:15:00`,
    documents: defaultDocs().map((d) =>
      d.key === "vaccine" && (status === "review" || status === "missing_docs")
        ? d
        : { ...d, file: `${d.key}-${num}.pdf` },
    ),
    history: [
      { at: `${submitted}T10:15:00`, text: "تم تقديم الطلب بواسطة ولي الأمر" },
      ...(visit ? [{ at: `${submitted}T12:00:00`, text: `تم حجز زيارة للحضانة يوم ${visit}` }] : []),
    ],
  }),
);

export function seedAttendance(today: string): AttendanceBook {
  const ids = seedChildren.map((c) => c.id);
  const sample: AttendanceBook[string] = {
    [ids[0]]: { status: "present", arrival: "07:45", note: "الأب – أحمد سامي" },
    [ids[1]]: { status: "present", arrival: "08:05", note: "الأم – منى حسن" },
    [ids[2]]: { status: "late", arrival: "08:40", note: "تأخير بسبب المواصلات" },
    [ids[3]]: { status: "excused", note: "إذن مرض حتى ٢٣/١٢" },
    [ids[4]]: { status: "present", arrival: "07:55", note: "الأب – عمرو نبيل" },
    [ids[5]]: { status: "absent", note: "لم يتم التواصل مع ولي الأمر" },
    [ids[6]]: { status: "present", arrival: "08:10", note: "الجدة – سعاد" },
    [ids[7]]: { status: "present", arrival: "07:50", note: "الأم – ريم" },
  };
  return { [today]: sample };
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

export const seedAlerts: Alert[] = [
  {
    id: "a1",
    title: "ليلى أحمد: حساسية من الفول السوداني – فصل الفراشات",
    at: "2026-12-20T10:23:00",
    href: "/children/view?id=ch-124",
  },
  {
    id: "a2",
    title: "طلب استلام مبكر ليوسف محمد الساعة ١٢:٣٠ م",
    at: "2026-12-20T09:40:00",
    href: "/requests/early-pickup",
  },
  { id: "a3", title: "فصل النجوم وصل للسعة القصوى (٢٠/٢٠)", at: "2026-12-20T08:15:00", href: "/children" },
];

/** Monthly attendance rate (Jan → Dec) for the dashboard chart. */
export const monthlyAttendance = [62, 64, 63, 66, 68, 67, 71, 74, 73, 76, 75, 82];
