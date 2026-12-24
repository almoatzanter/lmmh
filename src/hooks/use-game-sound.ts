import { useEffect, useRef, useState } from "react";
import { gameAudio, playSound } from "../lib/game-audio";

export function useGameSound() {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    const unsubscribe = gameAudio.subscribe(() => setEnabled(gameAudio.enabled));
    gameAudio.initialize();
    const visibility = () => { if (document.hidden) gameAudio.stop(); };
    document.addEventListener("pointerdown", gameAudio.unlock);
    document.addEventListener("keydown", gameAudio.unlock);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      unsubscribe();
      gameAudio.stop();
      document.removeEventListener("pointerdown", gameAudio.unlock);
      document.removeEventListener("keydown", gameAudio.unlock);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);
  return { sound: enabled, toggleSound: () => {
    gameAudio.setEnabled(!gameAudio.enabled);
    if (gameAudio.enabled) playSound("start");
  } };
}

export function useResultSound(over: boolean, lost = false) {
  const finished = useRef(false);
  useEffect(() => {
    if (over && !finished.current) playSound(lost ? "lose" : "win");
    finished.current = over;
  }, [over, lost]);
}