// Optional, device-only progress. No accounts, scores or secret words are stored.
export const GAME_IDS = ["word", "property", "pool", "ludo", "tanks", "reflex", "racing", "domino"] as const;
export type GameId = (typeof GAME_IDS)[number];
export type GameProgress = { starts: Partial<Record<GameId, number>>; favorites: GameId[] };
export const PROGRESS_KEY = "lamma-progress-v1";
export const emptyProgress = (): GameProgress => ({ starts: {}, favorites: [] });
export const isGameId = (id: string): id is GameId => GAME_IDS.some((game) => game === id);

export function parseProgress(raw: string | null): GameProgress {
  if (!raw) return emptyProgress();
  try {
    const data: unknown = JSON.parse(raw);
    if (!data || typeof data !== "object") return emptyProgress();
    const value = data as Record<string, unknown>;
    const starts: GameProgress["starts"] = {};
    if (value["starts"] && typeof value["starts"] === "object") {
      const saved = value["starts"] as Record<string, unknown>;
      for (const id of GAME_IDS) {
        const count = saved[id];
        if (typeof count === "number" && Number.isSafeInteger(count) && count > 0) starts[id] = count;
      }
    }
    const favorites = Array.isArray(value["favorites"])
      ? [...new Set(value["favorites"].filter((id): id is GameId => typeof id === "string" && isGameId(id)))]
      : [];
    return { starts, favorites };
  } catch { return emptyProgress(); }
}

export function recordStart(progress: GameProgress, id: string): GameProgress {
  if (!isGameId(id)) return progress;
  return { ...progress, starts: { ...progress.starts, [id]: Math.min(Number.MAX_SAFE_INTEGER, (progress.starts[id] ?? 0) + 1) } };
}

export function toggleFavorite(progress: GameProgress, id: string): GameProgress {
  if (!isGameId(id)) return progress;
  return { ...progress, favorites: progress.favorites.includes(id)
    ? progress.favorites.filter((game) => game !== id) : [...progress.favorites, id] };
}

export function progressSummary(progress: GameProgress) {
  const total = GAME_IDS.reduce((sum, id) => sum + (progress.starts[id] ?? 0), 0);
  const explored = GAME_IDS.filter((id) => (progress.starts[id] ?? 0) > 0).length;
  return { total, explored, achievements: [
    { id: "first", title: "أول لمّة", description: "ابدأ أول جولة", icon: "✦", current: Math.min(total, 1), goal: 1 },
{ id: "explorer", title: "مستكشف الألعاب", description: "جرّب كل الألعاب", icon: "◎", current: explored, goal: GAME_IDS.length },
    { id: "regular", title: "عاشق اللمّة", description: "ابدأ ١٠ جولات", icon: "★", current: Math.min(total, 10), goal: 10 },
  ] };
}

export function loadProgress(): { progress: GameProgress; saved: boolean } {
  try { return { progress: parseProgress(window.localStorage.getItem(PROGRESS_KEY)), saved: true }; }
  catch { return { progress: emptyProgress(), saved: false }; }
}
export function saveProgress(progress: GameProgress): boolean {
  try { window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress)); return true; }
  catch { return false; }
}
