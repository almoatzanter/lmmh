export type Mark = "correct" | "present" | "absent";
export const WORDS = [
  "مكتبات",
  "مدرسات",
  "طاولات",
  "سيارات",
  "طائرات",
  "برتقال",
  "فراشات",
  "مفاتيح",
  "ملاعبك",
  "مسافرة",
  "مغامرة",
  "مساعدة",
  "مواعيد",
  "تجاربك",
  "رسومات",
  "بنايات",
  "زيارات",
  "صداقات",
  "بطاقات",
  "مقالات",
  "حكايات",
  "وجباتك",
  "صواريخ",
  "قوارير",
  "مشاريع",
  "تلميذة",
].filter((w) => [...w].length === 6);
export type WordLength = 5 | 6;
const EXTRA_WORDS = [
  "مدرسة",
  "حديقة",
  "مدينة",
  "طبيعة",
  "جزيرة",
  "سفينة",
  "حقيبة",
  "نافذة",
  "مكتبة",
  "مزرعة",
  "نجوما",
  "ورودك",
  "سماءك",
  "سعادة",
  "صداقة",
  "مغامر",
  "رسالة",
  "عبارة",
  "لوحات",
  "اشجار",
  "ازهار",
  "احلام",
  "اقلام",
  "اوراق",
  "بحيرة",
  "مطرقة",
  "سحابة",
  "فاكهة",
  "ملابس",
  "تمثال",
  "متحفك",
  "منازل",
  "دراجة",
  "مهندس",
  "ملاعب",
  "مقاعد",
  "حدائق",
  "فنادق",
  "جواهر",
  "شواطئ",
  "ملاعبة",
  "مدارسنا",
  "مزارعك",
  "مدينتك",
  "حديقتك",
  "سفينتك",
  "حقيبتك",
  "نافذتك",
  "مكتبتك",
  "طبيعتك",
  "منازلك",
  "ملابسك",
  "دراجتك",
  "جواهرك",
  "كواكبك",
  "حدائقك",
  "كراسيك",
  "مقاعدك",
  "اشجارك",
  "ازهارك",
  "احلامك",
  "اقلامك",
  "اوراقك",
  "فواكهك",
  "معاركك",
  "ملاعبنا",
  "مزارعنا",
  "مدينتنا",
  "مدرستك",
  "مكتبتي",
  "مدرستي",
  "حديقتي",
  "سعادتي",
  "سفينتي",
  "جزيرتي",
  "حقيبتي",
  "مغامرتك",
  "مسابقة",
  "ملاحظة",
  "محادثة",
  "ممارسة",
  "مشاركة",
  "مقابلة",
  "مراقبة",
  "مراجعة",
  "مراسلة",
  "منافسة",
  "مساهمة",
  "مصادفة",
  "مكافاة",
];
export function wordsForLength(length: WordLength) {
  return [...new Set([...WORDS, ...EXTRA_WORDS].map(normalizeWord))].filter((w) =>
    isWordValid(w, length),
  );
}
export function isWordValid(word: string, length: WordLength) {
  return new RegExp(`^[ء-ي]{${length}}$`).test(normalizeWord(word));
}
export function keyboardMarks(rows: string[], answer: string) {
  const marks: Record<string, Mark> = {};
  const rank = { absent: 0, present: 1, correct: 2 };
  for (const row of rows) {
    const graded = gradeWord(row, answer);
    [...normalizeWord(row)].forEach((letter, i) => {
      const mark = graded[i];
      const old = marks[letter];
      if (mark && (!old || rank[mark] > rank[old])) marks[letter] = mark;
    });
  }
  return marks;
}
export function normalizeWord(w: string) {
  return w.replace(/[\u064B-\u065F\u0670ـ\s]/g, "").replace(/[أإآ]/g, "ا");
}
export function gradeWord(guess: string, answer: string): Mark[] {
  const g = [...normalizeWord(guess)],
    a = [...normalizeWord(answer)];
  const result: Mark[] = g.map((c, i) => (c === a[i] ? "correct" : "absent"));
  const remaining = a.filter((_, i) => result[i] !== "correct");
  g.forEach((c, i) => {
    if (result[i] === "correct") return;
    const j = remaining.indexOf(c);
    if (j >= 0) {
      result[i] = "present";
      remaining.splice(j, 1);
    }
  });
  return result;
}
