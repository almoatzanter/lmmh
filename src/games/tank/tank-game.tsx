import { useEffect, useRef, useState } from "react";
import { playSound } from "../../lib/game-audio";
import { useResultSound } from "../../hooks/use-game-sound";
import { tankTrajectory } from "../../lib/game-rules";
import type { Mode } from "../types";
export function TankGame({ mode }: { mode: Mode }) {
  const [turn, setTurn] = useState(0),
    [health, setHealth] = useState([100, 100]),
    [angle, setAngle] = useState(45),
    [power, setPower] = useState(50),
    [shot, setShot] = useState<{ x: number; y: number } | null>(null),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("اضبط الزاوية والقوة، ثم أطلق!"),
    [impact, setImpact] = useState<{ x: number; y: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const over = health.some((h) => h <= 0);
  useResultSound(over, mode === "computer" && health[0] === 0);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  function fire(a = angle, p = power) {
    if (busy || over) return;
    playSound("fire");
    setBusy(true);
    setImpact(null);
    const path = tankTrajectory(a, p, turn);
    let i = 0;
    const step = () => {
      const point = path[i];
      if (point && point.y < 335) {
        setShot(point);
        i++;
        timer.current = setTimeout(step, 18);
        return;
      }
      const hit = point ?? path.at(-1)!;
      const target = turn === 0 ? 720 : 80;
      const dist = Math.hypot(hit.x - target, hit.y - 330);
      const damage = dist < 32 ? 40 : dist < 75 ? 25 : dist < 115 ? 10 : 0;
      setImpact(hit);
      playSound("explosion");
      setShot(null);
      setHealth((h) => h.map((v, j) => (j !== turn ? Math.max(0, v - damage) : v)));
      setMessage(damage ? `🎯 إصابة! ضرر ${damage}.` : "لم تصب الهدف، جرّب قوة أو زاوية أخرى.");
      setBusy(false);
      setTurn((t) => 1 - t);
    };
    step();
  }
  useEffect(() => {
    if (mode !== "computer" || turn !== 1 || busy || over) return;
    const t = setTimeout(
      () => fire(45, Math.sqrt(640 * 140) / 7 + (Math.random() - 0.5) * 8),
      1000,
    );
    return () => clearTimeout(t);
  }, [turn, busy, mode, over]);
  return (
    <div>
      <div className="score-row">
        <span className={turn === 0 ? "active-player" : ""}>
          🟣 الأول <b>♥ {health[0]}</b>
        </span>
        <span className={turn === 1 ? "active-player" : ""}>
          🟠 {mode === "computer" ? "الكمبيوتر" : "الثاني"} <b>♥ {health[1]}</b>
        </span>
      </div>
      <svg viewBox="0 0 800 400" className="tank-arena" role="img" aria-label="ساحة الدبابات">
        <rect width="800" height="400" fill="var(--tank-sky)" />
        <circle cx="640" cy="72" r="37" fill="var(--sun)" />
        <path
          d="M0 290L130 175 240 280 360 150 520 290 650 190 800 280V400H0Z"
          fill="var(--tank-mountain)"
        />
        <path d="M0 310Q190 290 380 318T800 309V400H0Z" fill="var(--tank-ground)" />
        <path d="M0 342H800" stroke="var(--tank-earth)" strokeWidth="22" />
        {[80, 720].map((x, i) => (
          <g key={i} transform={`translate(${x} 310)`}>
            <rect x="-33" y="15" width="66" height="20" rx="10" fill="var(--ink)" />
            {[-22, 0, 22].map((c) => (
              <circle key={c} cx={c} cy="25" r="6" fill="var(--muted-foreground)" />
            ))}
            <rect
              x="-28"
              y="-2"
              width="56"
              height="25"
              rx="6"
              fill={i === 0 ? "var(--primary)" : "var(--coral)"}
            />
            <rect
              x="-12"
              y="-12"
              width="25"
              height="18"
              rx="5"
              fill={i === 0 ? "var(--violet)" : "var(--sun)"}
            />
            <path
              d={`M0 -5L${(i === 0 ? 1 : -1) * Math.cos((angle * Math.PI) / 180) * 45} ${-5 - Math.sin((angle * Math.PI) / 180) * 45}`}
              stroke={i === 0 ? "var(--primary)" : "var(--coral)"}
              strokeWidth="9"
              strokeLinecap="round"
            />
          </g>
        ))}
        {shot && <circle cx={shot.x} cy={shot.y} r="6" fill="var(--ink)" />}
        {impact && (
          <g>
            <circle cx={impact.x} cy={Math.min(335, impact.y)} r="26" fill="var(--sun)" />
            <text x={impact.x} y="337" textAnchor="middle" fontSize="28">
              💥
            </text>
          </g>
        )}
      </svg>
      <p className="game-status" role="status">
        {over
          ? `🏆 فاز ${health[0] === 0 ? (mode === "computer" ? "الكمبيوتر" : "اللاعب الثاني") : "اللاعب الأول"}!`
          : busy
            ? "القذيفة في الطريق…"
            : message}
      </p>
      <div className="game-actions">
        <label className="slider-label">
          الزاوية {angle}°
          <input
            type="range"
            min="10"
            max="80"
            value={angle}
            disabled={busy || (mode === "computer" && turn === 1)}
            onChange={(e) => setAngle(Number(e.target.value))}
          />
        </label>
        <label className="slider-label">
          القوة {power}%
          <input
            type="range"
            min="15"
            max="100"
            value={power}
            disabled={busy || (mode === "computer" && turn === 1)}
            onChange={(e) => setPower(Number(e.target.value))}
          />
        </label>
        <button
          className="primary-button"
          disabled={busy || over || (mode === "computer" && turn === 1)}
          onClick={() => fire()}
        >
          أطلق! 💥
        </button>
      </div>
      <p className="rules-note">
        مبارزة بالدور؛ لكل دبابة ١٠٠ صحة. إصابة مباشرة −٤٠، والقذائف القريبة تسبب ضرراً أقل. زاوية
        ٤٥° وقوة ٤٣ بداية جيدة.
      </p>
    </div>
  );
}
