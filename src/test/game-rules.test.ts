import { describe, it, expect } from "vitest";
import {
  gradeWord,
  WORDS,
  ludoMove,
  rent,
  tankTrajectory,
  physicsStep,
  wordsForLength,
  isWordValid,
  keyboardMarks,
  poolGuide,
} from "../lib/game-rules";
describe("Game rules", () => {
  it("offers valid unique Arabic answers for either five or six letters", () => {
    for (const length of [5, 6] as const) {
      const words = wordsForLength(length);
      expect(words.length).toBeGreaterThan(25);
      expect(words.every((w) => isWordValid(w, length))).toBe(true);
      expect(new Set(words).size).toBe(words.length);
    }
    expect(isWordValid("مدرسة", 5)).toBe(true);
    expect(isWordValid("مدرسة", 6)).toBe(false);
    expect(isWordValid("مكتبات", 6)).toBe(true);
    expect(isWordValid("abcde", 5)).toBe(false);
    expect(isWordValid("أَحْلام", 5)).toBe(true);
  });
  it("retains the best known keyboard mark for repeated letters", () => {
    expect(keyboardMarks(["مممممم", "مفاتيح"], "مكتبات")["م"]).toBe("correct");
    expect(keyboardMarks(["مفاتيح"], "مكتبات")["ا"]).toBe("present");
  });
  it("shows the first active ball on the aiming ray and stops at the cushion otherwise", () => {
    const cue = { id: 0, x: 100, y: 200, vx: 0, vy: 0, active: true };
    const near = { ...cue, id: 1, x: 200 };
    const far = { ...cue, id: 2, x: 300 };
    const guide = poolGuide([cue, far, near], { x: 500, y: 200 });
    expect(guide?.hit?.id).toBe(1);
    expect(guide?.end.x).toBeCloseTo(178);
    expect(guide?.objectEnd).toEqual({ x: 290, y: 200 });
    expect(poolGuide([cue, { ...near, active: false }], { x: 500, y: 200 })?.end.x).toBe(670);
    expect(poolGuide([cue, { ...near, y: 230 }], { x: 500, y: 200 })?.hit).toBeUndefined();
    expect(poolGuide([cue], { x: 100, y: 200 })).toBeNull();
  });
  it("only uses Arabic six-letter answers", () => {
    expect(WORDS.length).toBeGreaterThan(15);
    expect(WORDS.every((w) => [...w].length === 6 && /^[ء-ي]+$/.test(w))).toBe(true);
  });
  it("marks the correct position green and misplaced letters yellow", () => {
    expect(gradeWord("مفاتيح", "مكتبات")).toEqual([
      "correct",
      "absent",
      "present",
      "present",
      "absent",
      "absent",
    ]);
  });
  it("never credits duplicate letters beyond the answer count", () => {
    expect(gradeWord("مممممم", "مكتبات")).toEqual([
      "correct",
      "absent",
      "absent",
      "absent",
      "absent",
      "absent",
    ]);
  });
  it("requires six to leave home and exact roll to finish ludo", () => {
    expect(ludoMove(-1, 5)).toBe(-1);
    expect(ludoMove(-1, 6)).toBe(0);
    expect(ludoMove(27, 2)).toBe(27);
    expect(ludoMove(27, 1)).toBe(28);
  });
  it("upgrades increase property rent", () => {
    expect(rent(100, 0)).toBe(20);
    expect(rent(100, 2)).toBe(56);
  });
  it("mirrors tank shots for local opponents", () => {
    const a = tankTrajectory(45, 43, 0),
      b = tankTrajectory(45, 43, 1);
    expect(a[10]!.x + b[10]!.x).toBeCloseTo(800);
    expect(a.at(-1)!.y).toBeGreaterThan(335);
  });
  it("pockets balls and transfers momentum on collision", () => {
    const b = physicsStep([{ id: 0, x: 24, y: 22, vx: 0, vy: 0, active: true }]);
    expect(b[0]!.active).toBe(false);
    const c = physicsStep([
      { id: 0, x: 100, y: 100, vx: 3, vy: 0, active: true },
      { id: 1, x: 122, y: 100, vx: 0, vy: 0, active: true },
    ]);
    expect(c[1]!.vx).toBeGreaterThan(0);
  });
});
