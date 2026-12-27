import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { playSound } from "../../lib/game-audio";
import { useResultSound } from "../../hooks/use-game-sound";
import { bestTankAim, tankTrajectory } from "./rules";
import type { Mode } from "../types";

type Point = { x: number; y: number };
type Aim = { angle: number; power: number };

const INITIAL_HP = 100;
const GROUND_Y = 335;
const TANK_POSITIONS = [80, 720] as const;
const STEP_MS = 18;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function TankGame({ mode }: { mode: Mode }) {
  const [turn, setTurn] = useState(0);\n  const [difficulty, setDifficulty] = useState<"easy" | "normal" | "hard">("normal");
  const [health, setHealth] = useState<[number, number]>([INITIAL_HP, INITIAL_HP]);
  const [aims, setAims] = useState<[Aim, Aim]>([
    { angle: 45, power: 50 },
    { angle: 45, power: 50 },
  ]);
  const [shot, setShot] = useState<Point | null>(null);
  const [trail, setTrail] = useState<Point[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("اضبط الزاوية والقوة، ثم أطلق!");
  const [impact, setImpact] = useState<Point | null>(null);

  const flightTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const impactTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const aiTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const runIdRef = useRef(0);

  const over = health[0] <= 0 || health[1] <= 0;
  const activeAim = aims[turn] ?? aims[0];
  const isAiTurn = mode === "computer" && turn === 1;
  const controlsDisabled = busy || over || isAiTurn;

  const loserIsPlayerOne = health[0] <= 0;
  useResultSound(over, mode === "computer" ? loserIsPlayerOne : false);

  const clearAllTimers = useCallback(() => {
    runIdRef.current += 1;
    if (flightTimer.current) {
      clearTimeout(flightTimer.current);
      flightTimer.current = null;
    }
    if (impactTimer.current) {
      clearTimeout(impactTimer.current);
      impactTimer.current = null;
    }
    if (aiTimer.current) {
      clearTimeout(aiTimer.current);
      aiTimer.current = null;
    }
  }, []);

  useEffect(() => clearAllTimers, [clearAllTimers]);

  const resetMatch = useCallback(
    (nextMessage = "اضبط الزاوية والقوة، ثم أطلق!") => {
      clearAllTimers();
      setTurn(0);
      setHealth([INITIAL_HP, INITIAL_HP]);
      setAims([
        { angle: 45, power: 50 },
        { angle: 45, power: 50 },
      ]);
      setShot(null);
      setTrail([]);
      setImpact(null);
      setBusy(false);
      setMessage(nextMessage);
    },
    [clearAllTimers],
  );

  useEffect(() => {
    resetMatch();
  }, [mode, resetMatch]);

  const updateActiveAim = useCallback(
    (patch: Partial<Aim>) => {
      if (controlsDisabled) return;
      setAims((prev) => {
        const current = prev[turn] ?? { angle: 45, power: 50 };
        const next: Aim = {
          angle: clamp(patch.angle ?? current.angle, 10, 80),
          power: clamp(patch.power ?? current.power, 15, 100),
        };
        return turn === 0 ? [next, prev[1]] : [prev[0], next];
      });
    },
    [controlsDisabled, turn],
  );

  const fire = useCallback(
    (shooterTurn = turn, aim: Aim = aims[shooterTurn] ?? { angle: 45, power: 50 }) => {
      if (busy || over) return;

      clearAllTimers();
      const runId = runIdRef.current;

      playSound("fire");
      setBusy(true);
      setImpact(null);
      setTrail([]);

      const shooterX = shooterTurn === 0 ? TANK_POSITIONS[0] : TANK_POSITIONS[1];
      const rawPath = tankTrajectory(aim.angle, aim.power, shooterTurn);
      const path: Point[] = rawPath.length > 0 ? rawPath : [{ x: shooterX, y: 300 }];


      let i = 0;
      const step = () => {
        if (runId !== runIdRef.current) return;

        const point = path[i];
        if (point && point.y < GROUND_Y) {
          setShot(point);
          setTrail((prev) => [...prev.slice(-16), point]);
          i += 1;
          flightTimer.current = setTimeout(step, STEP_MS);
          return;
        }
        const hit: Point = point ?? path[path.length - 1] ?? { x: shooterX, y: 300 };
        const targetIndex = shooterTurn === 0 ? 1 : 0;
        const targetX = TANK_POSITIONS[targetIndex];
        const dist = Math.hypot(hit.x - targetX, hit.y - 330);
        const damage = dist < 32 ? 40 : dist < 75 ? 25 : dist < 115 ? 10 : 0;

        setShot(null);
        setImpact(hit);
        playSound("explosion");

        setHealth((prev) => {
          const nextHp: [number, number] = [...prev] as [number, number];
          nextHp[targetIndex] = Math.max(0, nextHp[targetIndex] - damage);
          return nextHp;
        });

        setMessage(
          damage
            ? `🎯 إصابة! ضرر ${damage} على ${targetIndex === 0 ? "اللاعب الأول" : mode === "computer" ? "الكمبيوتر" : "اللاعب الثاني"}.`
            : "لم تصب الهدف، جرّب قوة أو زاوية أخرى.",
        );
        setBusy(false);
        setTurn(targetIndex);

        impactTimer.current = setTimeout(() => {
          if (runId !== runIdRef.current) return;
          setImpact(null);
          setTrail([]);
        }, 650);
      };

      step();
    },
    [aims, busy, clearAllTimers, mode, over, turn],
  );

  useEffect(() => {
    if (!isAiTurn || busy || over) return;

    const target = bestTankAim(1);
    const spread = difficulty === "easy" ? { angle: 7, power: 12 } : difficulty === "hard" ? { angle: 1, power: 2 } : { angle: 3, power: 5 };
    const aiAngle = clamp(Math.round(target.angle + (Math.random() - 0.5) * spread.angle * 2), 10, 80);
    const aiPower = clamp(Math.round(target.power + (Math.random() - 0.5) * spread.power * 2), 15, 100);

    setMessage("الكمبيوتر يضبط زاوية الإطلاق…");
    setAims((prev) => [prev[0], { angle: aiAngle, power: aiPower }]);

    aiTimer.current = setTimeout(() => {
      fire(1, { angle: aiAngle, power: aiPower });
    }, 950);

    return () => {
      if (aiTimer.current) {
        clearTimeout(aiTimer.current);
        aiTimer.current = null;
      }
    };
  }, [busy, difficulty, fire, isAiTurn, over]);

  const trailPoints = useMemo(
    () => trail.map((p) => `${p.x},${p.y}`).join(" "),
    [trail],
  );

  const winnerLabel =
    health[0] === 0
      ? mode === "computer"
        ? "الكمبيوتر"
        : "اللاعب الثاني"
      : "اللاعب الأول";

  return (
    <div>
      <div className="tank-difficulty" role="group" aria-label="مستوى صعوبة الكمبيوتر">
        <span>مستوى الكمبيوتر</span>
        {([{ value: "easy", label: "سهل" }, { value: "normal", label: "متوسط" }, { value: "hard", label: "صعب" }] as const).map((item) => (
          <button key={item.value} type="button" aria-pressed={difficulty === item.value} disabled={busy || over} onClick={() => setDifficulty(item.value)}>
            {item.label}
          </button>
        ))}
      </div>
      <div className="score-row">
        <span className={turn === 0 && !over ? "active-player" : ""}>
          <span className="tank-hud-meta">
            🟣 الأول <b>♥ {health[0]}</b>
            <span className="tank-hp-bar" aria-hidden="true">
              <span
                className={`tank-hp-fill ${health[0] <= 30 ? "is-low" : ""}`}
                style={{ width: `${health[0]}%` }}
              />
            </span>
          </span>
        </span>
        <span className={turn === 1 && !over ? "active-player" : ""}>
          <span className="tank-hud-meta">
            🟠 {mode === "computer" ? "الكمبيوتر" : "الثاني"} <b>♥ {health[1]}</b>
            <span className="tank-hp-bar" aria-hidden="true">
              <span
                className={`tank-hp-fill ${health[1] <= 30 ? "is-low" : ""}`}
                style={{ width: `${health[1]}%` }}
              />
            </span>
          </span>
        </span>
      </div>

      <svg
        viewBox="0 0 800 400"
        className="tank-arena"
        role="img"
        aria-label={`ساحة الدبابات — الدور الحالي لـ ${turn === 0 ? "اللاعب الأول" : mode === "computer" ? "الكمبيوتر" : "اللاعب الثاني"}`}
        tabIndex={0}
        onKeyDown={(e) => {
          if (controlsDisabled) return;
          if (e.key === "ArrowUp" || e.key === "ArrowRight") {
            e.preventDefault();
            updateActiveAim({ angle: activeAim.angle + 1 });
          } else if (e.key === "ArrowDown" || e.key === "ArrowLeft") {
            e.preventDefault();
            updateActiveAim({ angle: activeAim.angle - 1 });
          } else if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            fire();
          }
        }}
      >
        <rect width="800" height="400" fill="var(--tank-sky)" />
        <circle cx="640" cy="72" r="37" fill="var(--sun)" />
        <path
          d="M0 290L130 175 240 280 360 150 520 290 650 190 800 280V400H0Z"
          fill="var(--tank-mountain)"
        />
        <path d="M0 310Q190 290 380 318T800 309V400H0Z" fill="var(--tank-ground)" />
        <path d="M0 342H800" stroke="var(--tank-earth)" strokeWidth="22" />

        {TANK_POSITIONS.map((x, i) => {
          const tankAim = aims[i] ?? { angle: 45, power: 50 };
          const dir = i === 0 ? 1 : -1;
          const barrelX = dir * Math.cos((tankAim.angle * Math.PI) / 180) * 45;
          const barrelY = -5 - Math.sin((tankAim.angle * Math.PI) / 180) * 45;
          const isActive = turn === i && !over;

          return (
            <g key={x} transform={`translate(${x} 310)`}>
              {isActive && (
                <polygon
                  points="-10,-34 10,-34 0,-20"
                  fill={i === 0 ? "var(--violet)" : "var(--sun)"}
                />
              )}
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
                d={`M0 -5L${barrelX} ${barrelY}`}
                stroke={i === 0 ? "var(--primary)" : "var(--coral)"}
                strokeWidth="9"
                strokeLinecap="round"
              />
            </g>
          );
        })}

        {trail.length > 1 && <polyline className="tank-trail" points={trailPoints} />}
        {shot && <circle cx={shot.x} cy={shot.y} r="6" fill="var(--ink)" />}
        {impact && (
          <g transform={`translate(${impact.x} ${Math.min(GROUND_Y, impact.y)})`}>
            <circle className="tank-impact-ring" cx="0" cy="0" r="26" />
            <circle className="tank-impact-core" cx="0" cy="0" r="16" />
          </g>
        )}
      </svg>

      <p className="game-status" role="status" aria-live="polite">
        {over
          ? `🏆 فاز ${winnerLabel}!`
          : busy
            ? "القذيفة في الطريق…"
            : message}
      </p>

      <div className="game-actions">
        <label className="slider-label">
          <span className="tank-control-head">
            <span>الزاوية {activeAim.angle}°</span>
            <span className="tank-step-btns">
              <button
                type="button"
                className="tank-step-btn"
                aria-label="تقليل الزاوية"
                disabled={controlsDisabled || activeAim.angle <= 10}
                onClick={() => updateActiveAim({ angle: activeAim.angle - 1 })}
              >
                -
              </button>
              <button
                type="button"
                className="tank-step-btn"
                aria-label="زيادة الزاوية"
                disabled={controlsDisabled || activeAim.angle >= 80}
                onClick={() => updateActiveAim({ angle: activeAim.angle + 1 })}
              >
                +
              </button>
            </span>
          </span>
          <input
            type="range"
            min="10"
            max="80"
            aria-label="زاوية الإطلاق"
            value={activeAim.angle}
            disabled={controlsDisabled}
            onChange={(e) => updateActiveAim({ angle: Number(e.target.value) })}
          />
        </label>

        <label className="slider-label">
          <span className="tank-control-head">
            <span>القوة {activeAim.power}%</span>
            <span className="tank-step-btns">
              <button
                type="button"
                className="tank-step-btn"
                aria-label="تقليل القوة"
                disabled={controlsDisabled || activeAim.power <= 15}
                onClick={() => updateActiveAim({ power: activeAim.power - 2 })}
              >
                -
              </button>
              <button
                type="button"
                className="tank-step-btn"
                aria-label="زيادة القوة"
                disabled={controlsDisabled || activeAim.power >= 100}
                onClick={() => updateActiveAim({ power: activeAim.power + 2 })}
              >
                +
              </button>
            </span>
          </span>
          <input
            type="range"
            min="15"
            max="100"
            aria-label="قوة الإطلاق"
            value={activeAim.power}
            disabled={controlsDisabled}
            onChange={(e) => updateActiveAim({ power: Number(e.target.value) })}
          />
        </label>

        {over ? (
          <button
            type="button"
            className="primary-button"
            onClick={() => resetMatch()}
          >
            إعادة اللعب 🔄
          </button>
        ) : (
          <button
            type="button"
            className="primary-button"
            disabled={controlsDisabled}
            onClick={() => fire()}
          >
            أطلق! 💥
          </button>
        )}
      </div>

      <p className="rules-note">
        مبارزة بالدور؛ لكل دبابة ١٠٠ صحة. إصابة مباشرة −٤٠، والقذائف القريبة تسبب ضرراً أقل. زاوية
        ٤٥° وقوة ٤٣ بداية جيدة.
      </p>
    </div>
  );
}
