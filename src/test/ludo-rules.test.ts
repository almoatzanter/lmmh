import { describe, expect, it } from "vitest";
import {
  chooseLudoAiMove,
  ludoAdvance,
  ludoApplyMove,
  ludoCanMove,
  ludoGetLegalMoves,
  ludoHasWon,
  ludoIsSafe,
  ludoThreeSixes,
  ludoWorldPosition,
} from "../games/ludo/rules";

describe("Ludo rules", () => {
  it("requires six to leave the yard and an exact roll to finish", () => {
    expect(ludoCanMove(-1, 5)).toBe(false);
    expect(ludoAdvance(-1, 6)).toBe(0);
    expect(ludoCanMove(56, 1)).toBe(true);
    expect(ludoCanMove(56, 2)).toBe(false);
    expect(ludoAdvance(56, 1)).toBe(57);
  });

  it("returns only legal pieces for the current roll", () => {
    expect(ludoGetLegalMoves([-1, 4, 55, 56], 2)).toEqual([1, 2]);
    expect(ludoGetLegalMoves([-1, 4, 55, 56], 6)).toEqual([0, 1, 2]);
  });

  it("maps each player to the shared track and recognizes safe squares", () => {
    expect([0, 1, 2, 3].map((player) => ludoWorldPosition(player, 0))).toEqual([0, 13, 26, 39]);
    expect(ludoIsSafe(0, 0)).toBe(true);
    expect(ludoIsSafe(0, 8)).toBe(true);
    expect(ludoIsSafe(0, 9)).toBe(false);
    expect(ludoIsSafe(0, 52)).toBe(false);
  });

  it("captures opponents on an unsafe landing square without mutating the source", () => {
    const before = [[0, -1, -1, -1], [39, -1, -1, -1]];
    const result = ludoApplyMove(before, 0, 0, 1);
    expect(result.tokens[0]![0]).toBe(1);
    expect(result.tokens[1]![0]).toBe(-1);
    expect(result.captured).toEqual([{ player: 1, token: 0 }]);
    expect(before).toEqual([[0, -1, -1, -1], [39, -1, -1, -1]]);
  });

  it("does not capture on a safe square or capture own pieces", () => {
    const safeLanding = ludoApplyMove([[7, -1], [46, -1]], 0, 0, 1);
    expect(safeLanding.captured).toEqual([]);
    const ownLanding = ludoApplyMove([[0, -1], [-1, -1]], 0, 0, 1);
    expect(ownLanding.tokens[0]).toEqual([1, -1]);
  });

  it("detects three consecutive sixes and a completed game", () => {
    expect(ludoThreeSixes(1, 6)).toBe(false);
    expect(ludoThreeSixes(2, 6)).toBe(true);
    expect(ludoThreeSixes(2, 5)).toBe(false);
    expect(ludoHasWon([57, 57, 57, 57])).toBe(true);
    expect(ludoHasWon([57, 57, 56, 57])).toBe(false);
  });

  it("prioritizes winning and captures when choosing a bot move", () => {
    expect(chooseLudoAiMove([[56, 0], [-1, -1]], 0, 1, [0, 1])).toBe(0);
    expect(chooseLudoAiMove([[0, 4], [39, -1]], 0, 1, [0, 1])).toBe(0);
  });
});
