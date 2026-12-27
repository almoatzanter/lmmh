import { afterEach, describe, expect, it, vi } from 'vitest';
import { dailyWord, wordsForDifficulty, nextHint, roundScore, emptyStats, recordWordResult, shareWordResult, readWordStore, writeWordStore, emptyStore } from '../games/word/challenge';
import { isWordValid } from '../games/word/rules';
afterEach(() => { localStorage.clear(); vi.restoreAllMocks(); });
describe('Offline word challenges', () => {
  it.each(['easy', 'medium', 'hard'] as const)('has curated five/six letter words for %s', difficulty => {
    for (const length of [5, 6] as const) {
      const words = wordsForDifficulty(length, difficulty);
      expect(words.length).toBeGreaterThanOrEqual(15);
      expect(words.every(w => isWordValid(w, length))).toBe(true);
      expect(new Set(words).size).toBe(words.length);
    }
  });
  it('gives the same daily word for the same date and length', () => {
    expect(dailyWord('2026-12-27', 5)).toBe(dailyWord('2026-12-27', 5));
    expect(isWordValid(dailyWord('2026-12-27', 6), 6)).toBe(true);
    expect(new Set(Array.from({length: 28}, (_,i) => dailyWord(`2026-12-${i+1}`, 5))).size).toBeGreaterThan(1);
  });
  it('reveals a position not already correctly guessed', () => {
    expect(nextHint('مدرسة', ['مزرعة'])).toEqual({index: 1, letter: 'د'});
    expect(nextHint('مدرسة', ['مدرسة'])).toBeNull();
  });
  it('deducts 100 points for a hint and rewards fewer attempts, difficulty and speed', () => {
    expect(roundScore(true, 2, 'easy', 0, 60)).toBe(560);
    expect(roundScore(true, 2, 'easy', 1, 60)).toBe(460);
    expect(roundScore(true, 2, 'hard', 0, 60)).toBe(1120);
    expect(roundScore(true, 3, 'easy', 0, 120)).toBe(400);
    expect(roundScore(false, 6, 'hard', 0, 0)).toBe(0);
  });
  it('tracks consecutive wins, best streak, and attempt distribution', () => {
    let stats = recordWordResult(emptyStats(), true, 2, 560);
    stats = recordWordResult(stats, true, 1, 650);
    stats = recordWordResult(stats, false, 6, 0);
    expect(stats).toEqual({played: 3, wins: 2, streak: 0, bestStreak: 2, bestScore: 650, distribution: [1,1,0,0,0,0]});
  });
  it('shares marks without the secret', () => {
    const text = shareWordResult(['مدرسة'], 'مدرسة', true, 'تخمين الكلمات', 600);
    expect(text).toContain('🟩🟩🟩🟩🟩');
    expect(text).not.toContain('مدرسة');
    expect(text).toContain('1/6');
  });
  it('persists local results and daily attempts, tolerating blocked/corrupt storage', () => {
    const store = emptyStore();
    store.daily['2026-12-27-5'] = {rows: ['مدرسة'], hint: true, startedAt: 100, completed: false, score: 0};
    expect(writeWordStore(store)).toBe(true);
    expect(readWordStore()).toEqual(store);
    localStorage.setItem('lamma-word-v1', 'broken');
    expect(readWordStore()).toEqual(emptyStore());
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw Error('blocked'); });
    expect(writeWordStore(store)).toBe(false);
  });
});
