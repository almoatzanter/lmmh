import { describe, it, expect } from "vitest";
import { gradeWord, WORDS, ludoMove, rent, tankTrajectory, physicsStep } from "../lib/game-rules";
describe("Game rules", () => {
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
