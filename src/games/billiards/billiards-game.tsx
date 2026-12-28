import { useEffect, useRef, useState } from "react";
import type { Mode } from "../types";
import { GameScreen, SoundManager, VsComputerSession, loadSettings } from "./clash/client/src";
import "./clash/styles.css";

/** React adapter for Billiard Clash's local 8-ball game engine. */
export function BilliardsGame({ mode }: { mode: Mode }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [exited, setExited] = useState(false);

  useEffect(() => {
    if (exited || !hostRef.current) return;
    const settings = loadSettings();
    const session = new VsComputerSession(settings.playerName.trim() || "Player", "medium");
    const sound = new SoundManager(settings);
    const screen = new GameScreen(hostRef.current, session, sound, settings, {
      onExitToMenu: () => setExited(true),
    });
    return () => screen.destroy();
  }, [exited]);

  if (exited) {
    return <div className="billiard-clash-host flex min-h-[420px] items-center justify-center rounded-2xl bg-[#0a0b0a] p-8 text-center">
      <div className="space-y-4">
        <p className="text-lg font-semibold text-[#f3ede0]">تم إنهاء المباراة</p>
        <button type="button" className="rounded-lg bg-[#c9a24b] px-6 py-3 font-semibold text-[#241a08] hover:bg-[#e3c273]" onClick={() => setExited(false)}>ابدأ مباراة جديدة</button>
      </div>
    </div>;
  }
  return <div ref={hostRef} className="billiard-clash-host w-full" data-platform-mode={mode} />;
}
