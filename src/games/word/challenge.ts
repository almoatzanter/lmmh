import { gradeWord, isWordValid, normalizeWord, type WordLength } from './rules';

export type Difficulty = 'easy' | 'medium' | 'hard';
export const DIFFICULTY_LABELS = { easy: 'سهل', medium: 'متوسط', hard: 'صعب' };
// A small, fixed offline dictionary: common words first, then less familiar words.
const DICTIONARY: Record<Difficulty, Record<WordLength, string>> = {
  easy: {
    5: 'مدرسة حديقة مدينة جزيرة سفينة حقيبة نافذة مكتبة مزرعة رسالة سحابة بحيرة دراجة ملابس منازل مدارس حدائق فنادق مقاعد ملاعب لوحات طبيعة سعادة صداقة فاكهة',
    6: 'مكتبات سيارات طائرات فراشات مفاتيح طاولات رسومات بنايات زيارات بطاقات حكايات مقالات صواريخ قوارير مشاريع تلميذة برتقال مواعيد مدرسات مسابقة',
  },
  medium: {
    5: 'مغامر مطرقة مهندس تمثال جواهر شواطئ احلام اشجار ازهار اقلام اوراق كواكب معارك مساجد قصائد عجائب عواصف مراكب مصانع متاجر مناظر منابع صحارى خزائن كنائس',
    6: 'مغامرة مسافرة مساعدة ملاحظة محادثة ممارسة مشاركة مقابلة مراقبة مراجعة مراسلة منافسة مساهمة مصادفة مكافأة مسرحية رياضية عبقرية موسيقى كهرباء',
  },
  hard: {
    5: 'زخارف قنادس شقائق سنابل براهين براعم ضمائر مصائر منابر بصائر ذخائر شعائر قبائل بدائع وشائج كواهل غياهب نوازل خصائص حقائق رقائق طرائق سبائك معادن مراتب',
    6: 'تضاريس براكين شلالات محيطات جزيئات بلورات مخطوطة منظومة معادلة متاهات تساؤلات احتمالات امتياز ابتكار ابتسام اختلاف اجتماع اقتصاد استنتاج استكشاف',
  },
};
export function wordsForDifficulty(length: WordLength, difficulty: Difficulty) {
  return [...new Set(DICTIONARY[difficulty][length].split(' ').map(normalizeWord))].filter(w => isWordValid(w, length));
}
export function dailyWord(date: string, length: WordLength) {
  const words = wordsForDifficulty(length, 'medium');
  let hash = 0;
  for (const char of `lamma-word-v1-${date}-${length}`) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return words[hash % words.length] ?? 'مدرسة';
}
export function nextHint(answer: string, rows: string[]) {
  const known = new Set<number>();
  rows.forEach(row => gradeWord(row, answer).forEach((mark, i) => { if (mark === 'correct') known.add(i); }));
  const index = [...answer].findIndex((_, i) => !known.has(i));
  return index < 0 ? null : { index, letter: answer[index] ?? '' };
}
export function roundScore(won: boolean, attempts: number, difficulty: Difficulty, hints: number, seconds: number) {
  if (!won) return 0;
  const base = (7 - Math.min(6, Math.max(1, attempts))) * 100;
  const bonus = Math.max(0, 120 - Math.max(0, Math.floor(seconds)));
  return Math.max(0, Math.round((base + bonus) * ({easy: 1, medium: 1.5, hard: 2}[difficulty]) - hints * 100));
}
export type WordStats = { played: number; wins: number; streak: number; bestStreak: number; bestScore: number; distribution: number[] };
export const emptyStats = (): WordStats => ({ played: 0, wins: 0, streak: 0, bestStreak: 0, bestScore: 0, distribution: [0,0,0,0,0,0] });
export function recordWordResult(stats: WordStats, won: boolean, attempts: number, score: number): WordStats {
  const streak = won ? stats.streak + 1 : 0;
  const distribution = [...stats.distribution];
  if (won && attempts >= 1 && attempts <= 6) distribution[attempts - 1] = (distribution[attempts - 1] ?? 0) + 1;
  return { played: stats.played + 1, wins: stats.wins + Number(won), streak, bestStreak: Math.max(stats.bestStreak, streak), bestScore: Math.max(stats.bestScore, score), distribution };
}
export function shareWordResult(rows: string[], answer: string, won: boolean, title: string, score: number) {
  const icons = { correct: '🟩', present: '🟨', absent: '⬜' };
  return `لمّة · ${title}\n${won ? rows.length : 'X'}/6 · ${answer.length} أحرف · ${score} نقطة\n\n${rows.map(row => gradeWord(row, answer).map(mark => icons[mark]).join('')).join('\n')}`;
}
export type DailyRound = { rows: string[]; hint: boolean; hintText?: string; startedAt: number; completed: boolean; score: number };
export type WordStore = { stats: WordStats; daily: Record<string, DailyRound> };
export const emptyStore = (): WordStore => ({ stats: emptyStats(), daily: {} });
export const WORD_STORAGE_KEY = 'lamma-word-v1';
export function readWordStore(): WordStore {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(WORD_STORAGE_KEY) ?? 'null');
    if (!raw || typeof raw !== 'object') return emptyStore();
    const data = raw as WordStore;
    const nums = data.stats && [data.stats.played, data.stats.wins, data.stats.streak, data.stats.bestStreak, data.stats.bestScore, ...data.stats.distribution];
    if (!nums || data.stats.distribution.length !== 6 || nums.some(n => !Number.isSafeInteger(n) || n < 0)) return emptyStore();
    const daily: WordStore['daily'] = {};
    for (const [key, value] of Object.entries(data.daily ?? {}).slice(-32)) {
      const length = Number(key.slice(-1));
      if ((length === 5 || length === 6) && Array.isArray(value.rows) && value.rows.length <= 6 && value.rows.every(w => typeof w === 'string' && isWordValid(w, length)) && typeof value.hint === 'boolean' && typeof value.completed === 'boolean' && Number.isFinite(value.startedAt) && Number.isFinite(value.score)) daily[key] = value;
    }
    return { stats: data.stats, daily };
  } catch { return emptyStore(); }
}
export function writeWordStore(store: WordStore) {
  try { localStorage.setItem(WORD_STORAGE_KEY, JSON.stringify({ ...store, daily: Object.fromEntries(Object.entries(store.daily).slice(-32)) })); return true; }
  catch { return false; }
}
