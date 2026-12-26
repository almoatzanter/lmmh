import { afterEach, describe, expect, it, vi } from "vitest";
import { GameAudio } from "../lib/game-audio";
afterEach(() => { vi.restoreAllMocks(); window.localStorage.clear(); });
describe("Shared offline sound preference", () => {
  it("persists mute and restores it for the next visit", () => {
    const audio = new GameAudio();
    audio.setEnabled(true);
    const restored = new GameAudio(); restored.initialize();
    expect(restored.enabled).toBe(true);
    restored.setEnabled(false);
    audio.initialize(); expect(audio.enabled).toBe(false);
  });
  it("notifies all controls of mute changes", () => {
    const audio = new GameAudio(), listener = vi.fn();
    const unsubscribe = audio.subscribe(listener);
    audio.setEnabled(true); expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe(); audio.setEnabled(false); expect(listener).toHaveBeenCalledTimes(1);
  });
  it("allows sound preferences even if device storage is unavailable", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("Blocked"); });
    const audio = new GameAudio();
    expect(() => audio.setEnabled(true)).not.toThrow();
    expect(audio.enabled).toBe(true);
  });
});