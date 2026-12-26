import { afterEach, describe, expect, it, vi } from "vitest";
import { emptyProgress, GAME_IDS, loadProgress, parseProgress, progressSummary, recordStart, saveProgress, toggleFavorite } from "../lib/game-progress";

afterEach(() => { vi.restoreAllMocks(); window.localStorage.clear(); });
describe("Offline device progress", () => {
  it("counts only started rounds and leaves the previous state intact", () => {
    const original = emptyProgress();
    const next = recordStart(recordStart(original, "word"), "word");
    expect(next.starts.word).toBe(2);
    expect(original.starts).toEqual({});
    expect(recordStart(next, "unknown")).toBe(next);
    expect(progressSummary(next).explored).toBe(1);
  });
  it("unlocks the first achievement after starting a game", () => {
    expect(progressSummary(emptyProgress()).achievements[0]?.current).toBe(0);
    expect(progressSummary(recordStart(emptyProgress(), "word")).achievements[0]?.current).toBe(1);
  });
  it("requires all five different games for the explorer achievement", () => {
    const four = GAME_IDS.slice(0, 4).reduce(recordStart, emptyProgress());
    expect(progressSummary(recordStart(four, "word")).achievements[1]?.current).toBe(4);
    expect(progressSummary(recordStart(four, "tanks")).achievements[1]?.current).toBe(5);
  });
  it("requires ten starts for the regular achievement", () => {
    let progress = emptyProgress();
    for (let i = 0; i < 9; i++) progress = recordStart(progress, "word");
    expect(progressSummary(progress).achievements[2]?.current).toBe(9);
    expect(progressSummary(recordStart(progress, "word")).achievements[2]?.current).toBe(10);
  });
  it("toggles favorites without counting a round", () => {
    const favorite = toggleFavorite(emptyProgress(), "pool");
    expect(favorite.favorites).toEqual(["pool"]);
    expect(progressSummary(favorite).total).toBe(0);
    expect(toggleFavorite(favorite, "pool").favorites).toEqual([]);
  });
  it("preserves progress and favorites through a storage reload", () => {
    const progress = toggleFavorite(recordStart(emptyProgress(), "ludo"), "ludo");
    expect(saveProgress(progress)).toBe(true);
    expect(loadProgress()).toEqual({ progress, saved: true });
  });
  it("rejects corrupt data, unknown games, duplicates and invalid counts", () => {
    expect(parseProgress("not json")).toEqual(emptyProgress());
    expect(parseProgress(JSON.stringify({ starts: { word: -1, pool: 2, ludo: 1.5, tanks: "3", bad: 100 }, favorites: ["pool", "pool", "bad", null] })))
      .toEqual({ starts: { pool: 2 }, favorites: ["pool"] });
  });
  it("keeps progress usable when storage is blocked", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("Blocked"); });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("Blocked"); });
    expect(loadProgress()).toEqual({ progress: emptyProgress(), saved: false });
    const current = recordStart(emptyProgress(), "word");
    expect(saveProgress(current)).toBe(false);
    expect(progressSummary(current).total).toBe(1);
  });
});