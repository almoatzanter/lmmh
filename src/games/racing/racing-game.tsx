import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Trophy, Gauge, Heart } from "lucide-react";
import "./styles.css";

type Obstacle = { lane: number; y: number; kind: "car" | "cone"; color: string };
const W = 420;
const H = 620;
const BEST_KEY = "lamma-racing-best-v1";
const CAR_COLORS = ["#ff6b6b", "#ffc857", "#8b7cff", "#43c6ac"];

export function RacingGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef(0);
  const playerLane = useRef(1);
  const obstacles = useRef<Obstacle[]>([]);
  const scoreRef = useRef(0);
  const shownScoreRef = useRef(0);
  const speedRef = useRef(4);
  const livesRef = useRef(3);
  const [status, setStatus] = useState<"ready" | "playing" | "paused" | "over">("ready");
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [lives, setLives] = useState(3);
  const [level, setLevel] = useState(1);

  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem(BEST_KEY) || 0);
      if (Number.isFinite(saved)) setBest(saved);
    } catch { /* Storage may be unavailable. */ }
  }, []);

  const start = useCallback(() => {
    playerLane.current = 1;
    obstacles.current = [];
    scoreRef.current = 0;
    shownScoreRef.current = 0;
    speedRef.current = 4;
    livesRef.current = 3;
    frameRef.current = 0;
    setScore(0);
    setLives(3);
    setLevel(1);
    setStatus("playing");
  }, []);

  const move = useCallback((direction: -1 | 1) => {
    if (status !== "playing") return;
    playerLane.current = Math.max(0, Math.min(2, playerLane.current + direction));
  }, [status]);

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (["ArrowLeft", "ArrowRight", "a", "A", "d", "D", " "].includes(event.key)) event.preventDefault();
      if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") move(-1);
      if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") move(1);
      if (event.key === " " && status === "paused") setStatus("playing");
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [move, status]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let raf = 0;
    let lastTime = 0;
    let spawnClock = 0;
    const laneX = [105, 210, 315];
    const rounded = (x: number, y: number, w: number, h: number, r: number, color: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      ctx.fill();
    };
    const drawCar = (x: number, y: number, color: string, player = false) => {
      ctx.save();
      ctx.translate(x, y);
      rounded(-22, -37, 44, 74, 12, color);
      rounded(-15, -25, 30, 20, 6, player ? "#c9f3ff" : "#dce8f2");
      rounded(-15, 8, 30, 15, 5, player ? "#c9f3ff" : "#dce8f2");
      rounded(-27, -24, 7, 17, 3, "#202733");
      rounded(20, -24, 7, 17, 3, "#202733");
      rounded(-27, 13, 7, 17, 3, "#202733");
      rounded(20, 13, 7, 17, 3, "#202733");
      rounded(-15, -34, 10, 5, 2, "#fff3a6");
      rounded(5, -34, 10, 5, 2, "#fff3a6");
      ctx.restore();
    };
    const render = (time: number) => {
      const dt = Math.min(32, time - (lastTime || time));
      lastTime = time;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "#243b35";
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#343b48";
      ctx.fillRect(42, 0, 336, H);
      ctx.fillStyle = "#f6f0d8";
      ctx.fillRect(38, 0, 4, H);
      ctx.fillRect(378, 0, 4, H);
      // Road markings
      const offset = status === "playing" ? (frameRef.current * speedRef.current * 0.9) % 90 : 0;
      ctx.fillStyle = "rgba(255,255,255,.75)";
      for (const x of [154, 266]) {
        for (let y = -90 + offset; y < H; y += 90) ctx.fillRect(x, y, 4, 48);
      }
      // Grass details
      ctx.fillStyle = "#4f8b5c";
      for (let y = 20; y < H; y += 75) {
        ctx.beginPath(); ctx.arc(18, y + (offset % 75), 5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(402, y + (offset % 75), 5, 0, Math.PI * 2); ctx.fill();
      }
      if (status === "playing") {
        frameRef.current += 1;
        spawnClock += dt;
        if (spawnClock > Math.max(420, 1050 - level * 55)) {
          spawnClock = 0;
          const lane = Math.floor(Math.random() * 3);
          obstacles.current.push({ lane, y: -55, kind: Math.random() > 0.25 ? "car" : "cone", color: CAR_COLORS[Math.floor(Math.random() * CAR_COLORS.length)] });
        }
        const speed = speedRef.current;
        obstacles.current = obstacles.current.filter((item) => item.y < H + 80);
        for (const item of obstacles.current) {
          item.y += speed;
          if (item.kind === "car") drawCar(laneX[item.lane], item.y, item.color);
          else {
            ctx.fillStyle = "#ff9f43";
            ctx.beginPath(); ctx.moveTo(laneX[item.lane], item.y - 22); ctx.lineTo(laneX[item.lane] - 19, item.y + 19); ctx.lineTo(laneX[item.lane] + 19, item.y + 19); ctx.closePath(); ctx.fill();
            ctx.fillStyle = "#fff"; ctx.fillRect(laneX[item.lane] - 9, item.y + 3, 18, 5);
          }
          if (Math.abs(item.y - (H - 105)) < 42 && item.lane === playerLane.current) {
            item.y = H + 100;
            livesRef.current -= 1;
            setLives(livesRef.current);
            if (livesRef.current <= 0) {
              setStatus("over");
              const finalScore = Math.floor(scoreRef.current);
              setScore(finalScore);
              setBest((old) => {
                const next = Math.max(old, finalScore);
                try { localStorage.setItem(BEST_KEY, String(next)); } catch { /* Ignore storage errors. */ }
                return next;
              });
            }
          }
        }
        scoreRef.current += dt * 0.018;
        const nextScore = Math.floor(scoreRef.current);
        if (nextScore !== shownScoreRef.current) { shownScoreRef.current = nextScore; setScore(nextScore); }
        const nextLevel = Math.floor(nextScore / 150) + 1;
        if (nextLevel !== level) { setLevel(nextLevel); speedRef.current = Math.min(9, 4 + nextLevel * 0.55); }
      }
      drawCar(laneX[playerLane.current], H - 105, "#45d6b5", true);
      if (status !== "ready" && status !== "over") {
        ctx.fillStyle = "rgba(255,255,255,.9)";
        ctx.font = "bold 15px system-ui";
        ctx.textAlign = "center";
        ctx.fillText("لمّة • سباق الشوارع", W / 2, 28);
      }
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [status, level]);

  return (
    <section className="racing-game" dir="rtl">
      <div className="racing-hud">
        <div><Gauge size={17} /><span>النقاط</span><b>{score.toLocaleString("ar")}</b></div>
        <div><Heart size={17} /><span>المحاولات</span><b>{"♥".repeat(Math.max(0, lives))}</b></div>
        <div><Trophy size={17} /><span>الأفضل</span><b>{best.toLocaleString("ar")}</b></div>
      </div>
      <div className="racing-stage">
        <canvas ref={canvasRef} width={W} height={H} aria-label="طريق سباق السيارات" />
        {status === "ready" && <div className="racing-overlay"><span>🏁</span><h3>جاهز للانطلاق؟</h3><p>تفادى السيارات والحواجز واجمع أكبر عدد من النقاط.</p><button onClick={start}><Play size={18} fill="currentColor" /> ابدأ السباق</button></div>}
        {status === "paused" && <div className="racing-overlay"><span>⏸️</span><h3>اللعبة متوقفة</h3><button onClick={() => setStatus("playing")}><Play size={18} /> تابع اللعب</button></div>}
        {status === "over" && <div className="racing-overlay"><span>🏆</span><h3>انتهى السباق!</h3><p>نتيجتك {score.toLocaleString("ar")} نقطة</p><button onClick={start}><RotateCcw size={18} /> العب مرة أخرى</button></div>}
      </div>
      <div className="racing-controls">
        <button aria-label="تحرك لليسار" onPointerDown={() => move(-1)}>◀</button>
        <span>استخدم ← → أو الأزرار للتحرك</span>
        <button aria-label="تحرك لليمين" onPointerDown={() => move(1)}>▶</button>
      </div>
      <div className="racing-actions">
        <span>المرحلة {level}</span>
        <button disabled={status === "ready" || status === "over"} onClick={() => setStatus(status === "paused" ? "playing" : "paused")}>
          {status === "paused" ? <Play size={16} /> : <Pause size={16} />} {status === "paused" ? "متابعة" : "إيقاف مؤقت"}
        </button>
        <button onClick={start}><RotateCcw size={16} /> إعادة</button>
      </div>
    </section>
  );
}
