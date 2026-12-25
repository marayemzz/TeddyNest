import { t } from "@/lib/i18n";
import { fmtTime } from "@/lib/format";
import type { SelectOption } from "@/components/ds/Select";

export const yearOptions: SelectOption[] = [
  {
    value: "2026",
    get label() {
      return t("٢٠٢٦/٢٠٢٧");
    },
  },
  {
    value: "2025",
    get label() {
      return t("٢٠٢٥/٢٠٢٦");
    },
  },
];

export const genderOptions: SelectOption[] = [
  {
    value: "female",
    get label() {
      return t("أنثى");
    },
  },
  {
    value: "male",
    get label() {
      return t("ذكر");
    },
  },
];

export const relationOptions: SelectOption[] = [
  "الأب",
  "الأم",
  "الجد",
  "الجدة",
  "العم",
  "العمة",
  "الخال",
  "الخالة",
  "السائق",
].map((r) => ({
  value: r,
  get label() {
    return t(r);
  },
}));

export const bloodOptions: SelectOption[] = ["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-", "غير معروف"].map(
  (b) => ({
    value: b,
    get label() {
      return t(b);
    },
  }),
);

export const visitSlotOptions: SelectOption[] = ["09:00", "10:00", "11:00", "12:00"].map((slot) => ({
  value: slot,
  get label() {
    return fmtTime(slot);
  },
}));

export const childStatus = {
  active: {
    get label() {
      return t("نشط");
    },
    tone: "success",
  },
  on_hold: {
    get label() {
      return t("موقوف مؤقتًا");
    },
    tone: "warning",
  },
  withdrawn: {
    get label() {
      return t("منسحب");
    },
    tone: "cancelled",
  },
  graduated: {
    get label() {
      return t("متخرج");
    },
    tone: "info",
  },
} as const;

export const childStatusOptions: SelectOption[] = (Object.keys(childStatus) as (keyof typeof childStatus)[]).map(
  (k) => ({
    value: k,
    get label() {
      return childStatus[k].label;
    },
  }),
);

/** Every 5 minutes from 06:00 to 20:00, shown as Arabic times. */
export const timeOptions: SelectOption[] = Array.from({ length: (20 - 6) * 12 + 1 }, (_, i) => {
  const m = 6 * 60 + i * 5;
  const v = `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  return {
    value: v,
    get label() {
      return fmtTime(v);
    },
  };
});

/** Current time rounded down to 5 minutes, e.g. "08:35". */
export function nowSlot(): string {
  const d = new Date();
  const m = Math.max(6 * 60, Math.min(20 * 60, d.getHours() * 60 + d.getMinutes() - (d.getMinutes() % 5)));
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

type PersonLike = { name: string; relation: string; phone: string; nationalId?: string; noPickup?: boolean };

/**
 * Guardians and authorised pickup people of a child, without duplicates.
 * For pickup, guardians blocked by a custody note are left out.
 */
export function childPeople(c: { guardians: PersonLike[]; pickups: PersonLike[] }, forPickup = false) {
  const blocked = new Set(c.guardians.filter((g) => g.noPickup).map((g) => `${g.name}|${g.phone}`));
  const seen = new Set<string>();
  const out: { id: string; name: string; relation: string; phone: string; nationalId?: string }[] = [];
  for (const p of [...c.guardians, ...c.pickups]) {
    const id = `${p.name}|${p.phone}`;
    if (!p.name || seen.has(id) || (forPickup && blocked.has(id))) continue;
    seen.add(id);
    out.push({ id, name: p.name, relation: p.relation, phone: p.phone, nationalId: p.nationalId });
  }
  return out;
}

export const personLabel = (p: { name: string; relation: string }) => `${p.relation} – ${p.name}`;
