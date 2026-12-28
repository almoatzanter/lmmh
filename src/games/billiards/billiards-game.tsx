import { useEffect, useRef, useState } from "react";
import type { Mode } from "../types";
import type { Difficulty } from "./clash/shared/src";
import { GameScreen, SoundManager, VsComputerSession, loadSettings } from "./clash/client/src";
import "./clash/styles.css";

const difficultyOptions: { id: Difficulty; title: string; description: string }[] = [
  { id: "easy", title: "سهل", description: "مناسب للتدرب والبداية" },
  { id: "medium", title: "متوسط", description: "تحدٍّ متوازن" },
  { id: "hard", title: "صعب", description: "تصويب أدق وقرارات أذكى" },
  { id: "insane", title: "خبير", description: "خصم شديد الدقة" },
];

/** React adapter for Billiard Clash's local 8-ball game engine. */
export function BilliardsGame({ mode }: { mode: Mode }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [started, setStarted] = useState(false);
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [playerName, setPlayerName] = useState(() => loadSettings().playerName.trim() || "Player");

  useEffect(() => {
    if (!started || !hostRef.current) return;
    const settings = { ...loadSettings(), playerName };
    const session = new VsComputerSession(playerName.trim() || "Player", difficulty);
    const sound = new SoundManager(settings);
    const screen = new GameScreen(hostRef.current, session, sound, settings, {
      onExitToMenu: () => setStarted(false),
    });
    return () => screen.destroy();
  }, [started, difficulty, playerName]);

  if (!started) {
    return (
      <div className="billiard-clash-host">
        <section className="menu-screen screen-enter">
          <div className="brand-block">
            <div className="eyebrow">CLASSIC 8-BALL POOL</div>
            <h1 className="brand-title">BILLIARD <span className="accent">CLASH</span></h1>
            <p className="brand-subtitle">اختبر مهارتك ضد الكمبيوتر</p>
          </div>
          <div className="panel menu-panel">
            <h2>اختر مستوى المنافسة</h2>
            <label className="field-group">
              <span className="field-label eyebrow">اسم اللاعب</span>
              <input className="field" type="text" maxLength={24} value={playerName} onChange={(event) => setPlayerName(event.target.value)} />
            </label>
            <div className="option-grid">
              {difficultyOptions.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={`option-card ${difficulty === option.id ? "option-card--selected" : ""}`}
                  aria-pressed={difficulty === option.id}
                  onClick={() => setDifficulty(option.id)}
                >
                  <div className="option-card-title">{option.title}</div>
                  <div className="option-card-desc">{option.description}</div>
                </button>
              ))}
            </div>
            <button type="button" className="btn btn-primary" onClick={() => setStarted(true)}>ابدأ المباراة</button>
          </div>
        </section>
      </div>
    );
  }

  return <div ref={hostRef} className="billiard-clash-host w-full" data-platform-mode={mode} />;
}
