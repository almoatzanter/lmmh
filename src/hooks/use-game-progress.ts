import { useEffect, useState } from "react";
import { emptyProgress, loadProgress, saveProgress, recordStart, toggleFavorite } from "../lib/game-progress";

export function useGameProgress() {
  const [progress, setProgress] = useState(emptyProgress);
  const [ready, setReady] = useState(false);
  const [saved, setSaved] = useState(true);
  useEffect(() => {
    const loaded = loadProgress();
    setProgress(loaded.progress);
    setSaved(loaded.saved);
    setReady(true);
  }, []);
  useEffect(() => { if (ready) setSaved(saveProgress(progress)); }, [progress, ready]);
  return { progress, ready, saved,
    startRound: (id: string) => setProgress((previous) => recordStart(previous, id)),
    favorite: (id: string) => setProgress((previous) => toggleFavorite(previous, id)),
  };
}