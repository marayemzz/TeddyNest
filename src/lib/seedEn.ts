/**
 * English version of the demo data. A new demo in English (first visit or "Restore demo data")
 * is built from the same seed with these strings swapped in. Data people type stays as typed.
 */
const seedEn: Record<string, string> = {
  "حضانة تيدي نست": "TeddyNest Nursery",
  "فرع المعادي": "Maadi branch",
  "شارع ٩، المعادي – القاهرة": "9 Street, Maadi – Cairo",
  "فرع مدينة نصر": "Nasr City branch",
  "شارع عباس العقاد، مدينة نصر – القاهرة": "Abbas El Akkad St, Nasr City – Cairo",
  الدارجون: "Toddlers",
  "ما قبل الروضة": "Pre-school",
  الحضانة: "Nursery",
  التمهيدي: "Kindergarten",
  العصافير: "Birds",
  الفراشات: "Butterflies",
  النجوم: "Stars",
  الأقمار: "Moons",
  النحلات: "Bees",
  الورود: "Roses",
  "٢٠٢٦/٢٠٢٧": "2026/2027",
  "الفصل الدراسي الأول": "First term",
  "الفصل الدراسي الثاني": "Second term",
  "عيد الميلاد المجيد": "Coptic Christmas",
  "عيد الشرطة وثورة يناير": "Police Day and January Revolution",
  "أ. ريهام منصور": "Ms. Reham Mansour",
  "أ. شيماء عبد الحميد": "Ms. Shaimaa Abdelhamid",
  "أ. ندى فاروق": "Ms. Nada Farouk",
  "أ. هبة سعيد": "Ms. Heba Saeed",
  "أ. منى رشاد": "Ms. Mona Rashad",
  "أ. رنا عادل": "Ms. Rana Adel",
  "أ. سارة يوسف": "Ms. Sara Youssef",
  "أ. دينا كامل": "Ms. Dina Kamel",
  "أمل حسن": "Amal Hassan",
  "د. نهى الشريف": "Dr. Noha El Sherif",
  "أ. كريم فهمي": "Mr. Karim Fahmy",
  "شهادة الميلاد": "Birth certificate",
  "صورة شخصية للطفل": "Child's photo",
  "بطاقة الرقم القومي لولي الأمر": "Guardian's national ID card",
  "شهادة التطعيمات": "Vaccination certificate",
  "ليلى أحمد سامي": "Laila Ahmed Samy",
  "أحمد سامي عبد الله": "Ahmed Samy Abdallah",
  "سارة محمود": "Sara Mahmoud",
  "يوسف محمد علي": "Youssef Mohamed Ali",
  "محمد علي حسن": "Mohamed Ali Hassan",
  "منى حسن": "Mona Hassan",
  "مريم خالد حسن": "Mariam Khaled Hassan",
  "خالد حسن فهمي": "Khaled Hassan Fahmy",
  "داليا مراد": "Dalia Mourad",
  "آدم طارق فؤاد": "Adam Tarek Fouad",
  "طارق فؤاد سليم": "Tarek Fouad Selim",
  "نهى أمين": "Noha Amin",
  "سلمى عمرو نبيل": "Salma Amr Nabil",
  "عمرو نبيل شاكر": "Amr Nabil Shaker",
  "ياسمين عزت": "Yasmine Ezzat",
  "عمر هشام يحيى": "Omar Hesham Yehia",
  "هشام يحيى زكي": "Hesham Yehia Zaki",
  "إيمان صبري": "Eman Sabry",
  "جنى مصطفى عادل": "Jana Mostafa Adel",
  "مصطفى عادل نصر": "Mostafa Adel Nasr",
  "سعاد حامد": "Soad Hamed",
  "حمزة إبراهيم سعيد": "Hamza Ibrahim Saeed",
  "إبراهيم سعيد طه": "Ibrahim Saeed Taha",
  "ريم فتحي": "Reem Fathy",
  مصرية: "Egyptian",
  الأب: "Father",
  "المعادي – القاهرة": "Maadi – Cairo",
  الأم: "Mother",
  "الفول السوداني": "Peanuts",
  "لا يوجد": "None",
  "تحتاج متابعة عند تناول الوجبات الخفيفة": "Needs supervision during snacks",
  "التحاق بالحضانة": "Joined the nursery",
  "محمود سامي": "Mahmoud Samy",
  العم: "Uncle (paternal)",
  "نور ياسر كمال": "Nour Yasser Kamal",
  "ياسر كمال عبد الله": "Yasser Kamal Abdallah",
  "زياد شريف منير": "Ziad Sherif Mounir",
  "شريف منير": "Sherif Mounir",
  "فريدة وليد رأفت": "Farida Walid Raafat",
  "وليد رأفت": "Walid Raafat",
  "مالك أيمن جمال": "Malek Ayman Gamal",
  "أيمن جمال": "Ayman Gamal",
  "هنا محمود رضا": "Hana Mahmoud Reda",
  "محمود رضا": "Mahmoud Reda",
  "سليم عادل بكر": "Selim Adel Bakr",
  "عادل بكر": "Adel Bakr",
  "رقية حسام الدين": "Roqaya Hossam Eldin",
  "حسام الدين فاروق": "Hossam Eldin Farouk",
  "تميم رامي عزمي": "Tamim Ramy Azmy",
  "رامي عزمي": "Ramy Azmy",
  "لارا سامح مجدي": "Lara Sameh Magdy",
  "سامح مجدي": "Sameh Magdy",
  "علي نادر صلاح": "Ali Nader Salah",
  "نادر صلاح": "Nader Salah",
  "نفضل الزيارة صباحًا": "We prefer a morning visit",
  "تم تقديم الطلب بواسطة ولي الأمر": "Application submitted by the guardian",
  "تم حجز زيارة للحضانة يوم": "Nursery visit booked for",
  "الأب – أحمد سامي عبد الله": "Father – Ahmed Samy Abdallah",
  "الأم – منى حسن": "Mother – Mona Hassan",
  "الأب – خالد حسن فهمي": "Father – Khaled Hassan Fahmy",
  "تأخير بسبب المواصلات": "Late because of traffic",
  "إذن مرض حتى ٢٣/١٢": "Sick leave until 23/12",
  "الأب – عمرو نبيل شاكر": "Father – Amr Nabil Shaker",
  "الأم – سعاد حامد": "Mother – Soad Hamed",
  "الأم – ريم فتحي": "Mother – Reem Fathy",
  "إذن غياب": "Absence permission",
  "نزلة برد": "Common cold",
  "سفر عائلي": "Family trip",
  "مناسبة عائلية": "Family occasion",
  "ارتفاع في الحرارة": "High temperature",
  "بدون سبب واضح": "No clear reason",
  "موعد طبيب": "Doctor's appointment",
  "تم الإلغاء من ولي الأمر": "Cancelled by the guardian",
  "التهاب في الحلق": "Sore throat",
  "تأخر الحافلة صباحًا": "The bus was late in the morning",
  "المصروفات الشهرية": "Monthly tuition",
  الوجبات: "Meals",
  الباص: "Bus",
  "الأنشطة والخامات": "Activities and materials",
  "رسوم التسجيل": "Registration fee",
  سبتمبر: "September",
  أكتوبر: "October",
  نوفمبر: "November",
  "٢٠٢٦": "2026",
  "المصروفات الشهرية – ديسمبر": "Monthly tuition – December",
  "الوجبات – ديسمبر": "Meals – December",
  "الباص – ديسمبر": "Bus – December",
  "ديسمبر ٢٠٢٦": "December 2026",
  "لم تكمل الفطار بسبب التأخير": "Did not finish breakfast because she arrived late",
  "سناك بدون مكسرات": "Nut-free snack",
  الحديقة: "Garden",
  "وقع يوسف أثناء اللعب على الزحليقة وحصل خدش بسيط في الركبة.":
    "Youssef fell while playing on the slide and got a small scratch on his knee.",
  "تم تنظيف الجرح ووضع لاصق طبي بواسطة الممرضة.": "The nurse cleaned the scratch and put on a plaster.",
  الفصل: "Classroom",
  "ارتفاع في الحرارة ٣٨٫٢ قبل الغداء.": "Temperature of 38.2 before lunch.",
  "تم عزل الطفل في غرفة الممرضة والاتصال بولي الأمر لاستلامه.":
    "The child was moved to the nurse's room and the guardian was called to pick him up.",
  "شراب مضاد حيوي": "Antibiotic syrup",
  "٥ مل": "5 ml",
  "بعد الأكل": "After meals",
  "حفلة نهاية الفصل الدراسي الأول": "End of first term party",
  "ندعوكم لحضور حفل نهاية الفصل يوم الخميس القادم الساعة ١١ صباحًا في قاعة فرع المعادي. يرجى إرسال ملابس الحفل مع الطفل يوم الأربعاء.":
    "You're invited to the end-of-term party next Thursday at 11 AM in the Maadi branch hall. Please send the party outfit with your child on Wednesday.",
  "رحلة فصل الفراشات إلى حديقة الأزهر": "Butterflies room trip to Al-Azhar Park",
  "رحلة الفراشات يوم الأحد. يرجى توقيع الموافقة وإرسال وجبة خفيفة وزجاجة مياه.":
    "The Butterflies trip is on Sunday. Please sign the consent form and send a light snack and a water bottle.",
  "تحديث مواعيد الأتوبيس – فرع مدينة نصر": "Bus times update – Nasr City branch",
  "بداية من الأسبوع القادم يتحرك الأتوبيس ٧:١٥ صباحًا بدلًا من ٧:٣٠.":
    "From next week the bus leaves at 7:15 AM instead of 7:30.",
  "صباح الخير، يوسف كان عنده كحة خفيفة امبارح، ياريت تتابعوا معاه النهارده.":
    "Good morning, Youssef had a slight cough yesterday, please keep an eye on him today.",
  "صباح النور، أكيد هنتابع وهنبلغ حضرتك لو في أي جديد. أكل كويس في الفطار.":
    "Good morning! Of course, we'll keep an eye on him and let you know if anything changes. He ate well at breakfast.",
  "شكرًا جدًا. هل في نشاط رسم بكره؟ عايز أبعت له المريلة.":
    "Thank you so much. Is there a drawing activity tomorrow? I want to send his apron.",
  "مريم نامت ساعة ونص النهارده وكانت مبسوطة جدًا في نشاط الصلصال.":
    "Mariam napped for an hour and a half today and really enjoyed the play-dough activity.",
  "سلمى هتتأخر بكره نص ساعة عندها ميعاد دكتور.":
    "Salma will be half an hour late tomorrow, she has a doctor's appointment.",
};

const AR = /[\u0600-\u06FF]/;
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const phrases = Object.keys(seedEn).sort((a, b) => b.length - a.length);
// Whole phrases only: not preceded or followed by another Arabic letter.
const pattern = new RegExp(`(?<![\u0600-\u06FF])(${phrases.map(escape).join("|")})(?![\u0600-\u06FF])`, "g");

function translate(s: string): string {
  if (!AR.test(s)) return s;
  if (seedEn[s]) return seedEn[s];
  return s.replace(pattern, (m) => seedEn[m] ?? m);
}

/** Swap the Arabic demo strings in any value (objects, arrays, strings) for English. */
export function localizeSeed<T>(value: T): T {
  if (typeof value === "string") return translate(value) as T;
  if (Array.isArray(value)) return value.map((v) => localizeSeed(v)) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, localizeSeed(v)])) as T;
  }
  return value;
}
