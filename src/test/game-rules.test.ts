import { describe, it, expect } from "vitest";\nimport { bestTankAim } from "../games/tank/rules";\nimport { chooseComputerMove, getPlayableSides } from "../games/domino/rules";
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
describe("Domino computer strategy", () => {
  it("chooses a legal move and preserves the source hand", () => {
    const hand = [
      { id: 1, a: 6, b: 6 },
      { id: 2, a: 6, b: 2 },
      { id: 3, a: 2, b: 1 },
      { id: 4, a: 4, b: 3 },
    ];
    const original = hand.map((tile) => ({ ...tile }));
    const ends = { left: 6, right: 2 };
    const move = chooseComputerMove(hand, ends);
    expect(move).not.toBeNull();
    expect(getPlayableSides(move!.tile, ends)).toContain(move!.side);
    expect(hand).toEqual(original);
  });

  it("returns no move when the hand cannot connect to either end", () => {
    expect(chooseComputerMove([{ id: 1, a: 4, b: 5 }], { left: 1, right: 2 })).toBeNull();
  });
});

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
    expect(guide?.end.x).toBeCloseTo(180);
    expect(guide?.objectEnd).toEqual({ x: 290, y: 200 });
    expect(poolGuide([cue, { ...near, active: false }], { x: 500, y: 200 })?.end.x).toBe(660);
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
  it("finds a high-accuracy tank shot using the real projectile trajectory", () => {
    for (const player of [0, 1] as const) {
      const aim = bestTankAim(player);
      expect(aim.angle).toBeGreaterThanOrEqual(10);
      expect(aim.angle).toBeLessThanOrEqual(80);
      expect(aim.power).toBeGreaterThanOrEqual(15);
      expect(aim.power).toBeLessThanOrEqual(100);
      expect(aim.distance).toBeLessThan(10);
    }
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

describe("8-ball pool rules", () => {
  it("builds a tight 15-ball triangle with the 8 in the third-row center", async () => {
    const { initialBalls, rackHasNoOverlaps } = await import("../lib/game-rules");
    const balls = initialBalls();
    expect(balls).toHaveLength(16);
    expect(new Set(balls.filter(b => b.id > 0).map(b => b.id)).size).toBe(15);
    const black = balls.find(b => b.id === 8)!;
    expect(black.x).toBeCloseTo(500 - 2 * Math.sqrt(3) * 10);
    expect(black.y).toBeCloseTo(200);
    expect(rackHasNoOverlaps(balls)).toBe(true);
    expect(balls.find(b => b.id === 6)!.y).toBeLessThan(balls.find(b => b.id === 15)!.y);
  });
  it("uses substeps to prevent a fast cue ball tunneling through an object ball", async () => {
    const { physicsStep } = await import("../lib/game-rules");
    const balls = [
      { id: 0, x: 100, y: 180, vx: 80, vy: 0, active: true },
      { id: 1, x: 150, y: 180, vx: 0, vy: 0, active: true },
    ];
    physicsStep(balls, 8);
    expect(balls[1]!.vx).toBeGreaterThan(0);
    expect(Math.hypot(balls[0]!.x-balls[1]!.x,balls[0]!.y-balls[1]!.y)).toBeGreaterThanOrEqual(19.9);
  });
  it("detects corner and side pocket captures", async () => {
    const { physicsStep } = await import("../lib/game-rules");
    expect(physicsStep([{id:1,x:24,y:24,vx:0,vy:0,active:true}])[0]!.active).toBe(false);
    expect(physicsStep([{id:2,x:350,y:18,vx:0,vy:0,active:true}])[0]!.active).toBe(false);
  });
  it("assigns groups after the break and retains the turn for a pocketed own ball", async () => {
    const { initialPoolState, evaluatePoolShot } = await import("../lib/game-rules");
    const afterBreak = evaluatePoolShot(initialPoolState(), {firstHit:1,pocketed:[],scratch:false});
    expect(afterBreak.breakShot).toBe(false);
    const assigned = evaluatePoolShot(afterBreak, {firstHit:1,pocketed:[1],scratch:false});
    expect(assigned.groups).toEqual(["stripes","solids"]);
    expect(assigned.turn).toBe(1);
  });
  it("flags a wrong first hit and grants ball in hand to the opponent", async () => {
    const { initialPoolState, evaluatePoolShot } = await import("../lib/game-rules");
    let state = evaluatePoolShot(initialPoolState(), {firstHit:1,pocketed:[],scratch:false});
    state = evaluatePoolShot(state,{firstHit:1,pocketed:[1],scratch:false});
    const foul = evaluatePoolShot(state,{firstHit:9,pocketed:[],scratch:false});
    expect(foul.foul).toContain("الخصم أولاً");
    expect(foul.turn).toBe(0);
    expect(foul.ballInHand).toBe(true);
  });
  it("treats a scratch as a foul and requires legal 8-ball clearance", async () => {
    const { initialPoolState, evaluatePoolShot } = await import("../lib/game-rules");
    const scratch = evaluatePoolShot(initialPoolState(),{firstHit:1,pocketed:[],scratch:true});
    expect(scratch.ballInHand).toBe(true);
    expect(scratch.ballInHandBehindHeadString).toBe(true);
    let state = initialPoolState();
    state = {...state,breakShot:false,groups:["solids","stripes"],pocketed:[1,2,3,4,5,6]};
    const early = evaluatePoolShot(state,{firstHit:8,pocketed:[8],scratch:false});
    expect(early.winner).toBe(1);
    expect(early.winReason).toContain("مبكراً");
    const legalState = {...state,pocketed:[1,2,3,4,5,6,7]};
    const win = evaluatePoolShot(legalState,{firstHit:8,pocketed:[8],scratch:false});
    expect(win.winner).toBe(0);
  });
});

it("places the cue ball only on a clear legal point", async () => {
  const { initialBalls, placeCueBall } = await import("../lib/game-rules");
  const balls = initialBalls();
  expect(placeCueBall(balls, 500, 200)).toBe(false);
  expect(placeCueBall(balls, 120, 300)).toBe(true);
  expect(balls[0]!.x).toBe(120);
  expect(balls[0]!.y).toBe(300);
});

describe("8-ball target selection and fouls", () => {
  it("offers every non-eight ball on an open table and only the cleared 8-ball at the end", async () => {
    const { initialPoolState, initialBalls, validTargets } = await import("../lib/game-rules");
    const balls = initialBalls();
    expect(validTargets(initialPoolState(), 0, balls).map(b => b.id)).not.toContain(8);
    const cleared = { ...initialPoolState(), breakShot: false, groups: ["solids", "stripes"] as ["solids", "stripes"], pocketed: [1,2,3,4,5,6,7] };
    expect(validTargets(cleared, 0, balls).map(b => b.id)).toEqual([8]);
  });
  it("calls pocketing only the opponent's group a foul", async () => {
    const { initialPoolState, evaluatePoolShot } = await import("../lib/game-rules");
    let state = evaluatePoolShot(initialPoolState(), { firstHit: 1, pocketed: [], scratch: false });
    state = evaluatePoolShot(state, { firstHit: 1, pocketed: [1], scratch: false });
    const foul = evaluatePoolShot(state, { firstHit: 2, pocketed: [9], scratch: false });
    expect(foul.foul).toContain("كرة الخصم");
    expect(foul.ballInHand).toBe(true);
  });
});

it("loses immediately when a foul occurs during the legal eight-ball attempt", async () => {
  const { initialPoolState, evaluatePoolShot } = await import("../lib/game-rules");
  const cleared = { ...initialPoolState(), breakShot: false, groups: ["solids", "stripes"] as ["solids", "stripes"], pocketed: [1,2,3,4,5,6,7] };
  const result = evaluatePoolShot(cleared, { firstHit: 8, pocketed: [], scratch: true });
  expect(result.winner).toBe(1);
  expect(result.winReason).toContain("خطأ");
});

describe("classic Ludo rules", () => {
  it("requires a six to leave home", async () => {
    const { ludoAdvance } = await import("../lib/game-rules");
    expect(ludoAdvance(-1, 5)).toBe(-1);
    expect(ludoAdvance(-1, 6)).toBe(0);
  });
  it("captures an opponent on an unsafe square and returns it home", async () => {
    const { ludoApplyMove } = await import("../lib/game-rules");
    const tokens = [[1, -1, -1, -1], [41, -1, -1, -1]];
    const result = ludoApplyMove(tokens, 0, 0, 1);
    expect(result.tokens[0]![0]).toBe(2);
    expect(result.tokens[1]![0]).toBe(-1);
    expect(result.captured).toEqual([{ player: 1, token: 0 }]);
  });
  it("protects tokens on safe star squares", async () => {
    const { ludoApplyMove } = await import("../lib/game-rules");
    const result = ludoApplyMove([[7, -1, -1, -1], [47, -1, -1, -1]], 0, 0, 1);
    expect(result.tokens[1]![0]).toBe(47);
    expect(result.captured).toHaveLength(0);
    expect(result.safe).toBe(true);
  });
  it("requires an exact roll to finish", async () => {
    const { ludoCanMove, ludoAdvance, LUDO_FINISH } = await import("../lib/game-rules");
    expect(ludoCanMove(55, 3)).toBe(false);
    expect(ludoAdvance(55, 3)).toBe(55);
    expect(ludoCanMove(56, 1)).toBe(true);
    expect(ludoAdvance(56, 1)).toBe(LUDO_FINISH);
  });
  it("forfeits the turn after three consecutive sixes", async () => {
    const { ludoThreeSixes } = await import("../lib/game-rules");
    expect(ludoThreeSixes(0, 6)).toBe(false);
    expect(ludoThreeSixes(1, 6)).toBe(false);
    expect(ludoThreeSixes(2, 6)).toBe(true);
    expect(ludoThreeSixes(2, 5)).toBe(false);
  });
  it("detects a win when all four tokens finish", async () => {
    const { ludoHasWon, LUDO_FINISH } = await import("../lib/game-rules");
    expect(ludoHasWon([LUDO_FINISH, LUDO_FINISH, LUDO_FINISH, LUDO_FINISH])).toBe(true);
    expect(ludoHasWon([LUDO_FINISH, LUDO_FINISH, LUDO_FINISH, 56])).toBe(false);
  });
  it("prioritizes a safe finish and an available capture in the computer strategy", async () => {
    const { chooseLudoAiMove } = await import("../lib/game-rules");
    expect(chooseLudoAiMove([[56, 10, -1, -1], [-1, -1, -1, -1]], 0, 1, [0, 1])).toBe(0);
    expect(chooseLudoAiMove([[1, 10, -1, -1], [41, -1, -1, -1]], 0, 1, [0, 1])).toBe(0);
  });
});
