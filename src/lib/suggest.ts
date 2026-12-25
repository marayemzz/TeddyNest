import { t } from "@/lib/i18n";
import type { RequestType } from "./types";

/**
 * Suggested actions for a parent's message. Today this reads the message for common
 * intents (absence, sickness, lateness, early pickup, medicine) with keyword rules, in
 * Arabic, Egyptian Arabic and English. With the backend it will call an AI model; the
 * screen does not change.
 */
export type Intent = "sick" | "absence" | "late" | "early_pickup" | "medicine" | "question";

export type Suggestion = {
  intent: Intent;
  /** What the assistant understood, shown above the actions. */
  summary: string;
  /** A request to create in one click, when the message asks for one. */
  request?: { type: RequestType; label: string };
  /** Mark the child late today. */
  markLate?: boolean;
  /** Ready replies the staff member can send or edit. */
  replies: string[];
};

const rules: { intent: Intent; words: RegExp }[] = [
  { intent: "late", words: /(هيتأخر|هتتأخر|متأخر|متأخرة|تأخير|نص ساعة|\blate\b|\bdelay)/i },
  { intent: "early_pickup", words: /(بدري|استلام مبكر|هاخده بدري|هاخدها بدري|\bearly\b)/i },
  {
    intent: "sick",
    words: /(تعبان|تعبانة|مريض|مريضة|سخونية|سخونة|حرارة|برد|كحة|ترجيع|اسهال|\bsick\b|\bfever\b|\bill\b|\bcough)/i,
  },
  {
    intent: "absence",
    words: /(غياب|هيغيب|هتغيب|مش هيجي|مش هتيجي|مش هييجي|لن يحضر|لن تحضر|اجازة|إجازة|\babsen|won't come|not coming)/i,
  },
  { intent: "medicine", words: /(دوا|دواء|علاج|جرعة|شراب|\bmedicine|\bmedication|\bdose\b)/i },
];

export function suggestFor(text: string, childFirstName: string): Suggestion {
  const intent = rules.find((r) => r.words.test(text))?.intent ?? "question";
  switch (intent) {
    case "sick":
      return {
        intent,
        summary: t("ولي الأمر يذكر أن {0} متعب أو مريض", childFirstName),
        request: { type: "sick", label: t("إنشاء إذن مرض لليوم") },
        replies: [
          t("ألف سلامة على {0}. سجلنا إذن مرض لليوم، وطمنونا عليه.", childFirstName),
          t("ألف سلامة. هنتابع {0} النهارده ونبلغ حضرتك بأي جديد.", childFirstName),
        ],
      };
    case "absence":
      return {
        intent,
        summary: t("ولي الأمر يبلغ بغياب {0}", childFirstName),
        request: { type: "absence", label: t("إنشاء إذن غياب") },
        replies: [t("تمام، سجلنا إذن غياب لـ {0}. نشوفه على خير.", childFirstName)],
      };
    case "late":
      return {
        intent,
        summary: t("ولي الأمر يبلغ بتأخير {0}", childFirstName),
        markLate: true,
        replies: [
          t("تمام، سجلنا إن {0} هيوصل متأخر. في انتظاره.", childFirstName),
          t("شكرًا للإبلاغ. نرجو الوصول قبل الساعة ١٠ عشان النشاط الصباحي."),
        ],
      };
    case "early_pickup":
      return {
        intent,
        summary: t("ولي الأمر يطلب استلام {0} مبكرًا", childFirstName),
        request: { type: "early_pickup", label: t("إنشاء طلب استلام مبكر") },
        replies: [t("تمام، هيكون {0} جاهز في الميعاد. يرجى إحضار بطاقة الاستلام.", childFirstName)],
      };
    case "medicine":
      return {
        intent,
        summary: t("الرسالة عن دواء لـ {0}", childFirstName),
        replies: [
          t("برجاء إرسال الدواء مع روشتة الطبيب، وهنسجل المواعيد في خطة الأدوية."),
          t("وصلنا، الممرضة هتتابع الجرعة وتبلغ حضرتك."),
        ],
      };
    default:
      return {
        intent,
        summary: t("سؤال أو ملاحظة من ولي الأمر"),
        replies: [t("شكرًا لرسالتك، هنرد على حضرتك في أقرب وقت."), t("أكيد، هنبلغ المعلمة ونرد عليك.")],
      };
  }
}
