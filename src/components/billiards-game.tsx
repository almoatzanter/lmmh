import { useEffect, useRef, useState } from "react";
import { playSound } from "../lib/game-audio";
import { useResultSound } from "../hooks/use-game-sound";
import { initialBalls, physicsStep, poolGuide, POCKETS, type Ball } from "../lib/game-rules";
import type { Mode } from "./word-game";
export function BilliardsGame({ mode }: { mode: Mode }) {
  const canvas = useRef<HTMLCanvasElement>(null),
    balls = useRef<Ball[]>(initialBalls()),
    anim = useRef(0),
    running = useRef(false),
    dragging = useRef<number | null>(null),
    shotOwner = useRef(0),
    sunk = useRef(0),
    [turn, setTurn] = useState(0),
    [scores, setScores] = useState([0, 0]),
    [moving, setMoving] = useState(false),
    [power, setPower] = useState(55),
    [aim, setAim] = useState({ x: 440, y: 200 }),
    [message, setMessage] = useState("وجّه نحو الكرات، واضبط القوة ثم اضرب.");
  const winner = scores.findIndex((s) => s >= 4);
  const over = winner >= 0 || scores.reduce((a, b) => a + b, 0) >= 7;
  useResultSound(over, mode === "computer" && winner === 1);
  function draw() {
    const c = canvas.current?.getContext("2d");
    if (!c) return;
    const css = getComputedStyle(canvas.current!);
    const color = (name: string) => css.getPropertyValue(name).trim();
    c.clearRect(0, 0, 700, 400);
    c.fillStyle = color("--pool-rail");
    c.fillRect(0, 0, 700, 400);
    c.fillStyle = color("--pool-felt");
    c.fillRect(18, 18, 664, 364);
    c.strokeStyle = color("--pool-line");
    c.lineWidth = 2;
    c.strokeRect(29, 29, 642, 342);
    POCKETS.forEach((p) => {
      c.beginPath();
      c.arc(p.x, p.y, 22, 0, Math.PI * 2);
      c.fillStyle = color("--ink");
      c.fill();
    });
    const cue = balls.current[0];
    if (cue?.active && !running.current && !over) {
      const dx = aim.x - cue.x,
        dy = aim.y - cue.y,
        d = Math.hypot(dx, dy) || 1;
      c.setLineDash([7, 7]);
      c.strokeStyle = color("--paper");
      c.beginPath();
      c.moveTo(cue.x, cue.y);
      const guide = poolGuide(balls.current, aim);
      if (guide) c.lineTo(guide.end.x, guide.end.y);
      c.stroke();
      c.setLineDash([]);
      if (guide?.hit && guide.objectEnd) {
        c.beginPath();
        c.arc(guide.end.x, guide.end.y, 11, 0, Math.PI * 2);
        c.stroke();
        c.strokeStyle = color("--sun");
        c.beginPath();
        c.moveTo(guide.hit.x, guide.hit.y);
        c.lineTo(guide.objectEnd.x, guide.objectEnd.y);
        c.stroke();
      }
      c.strokeStyle = color("--cue");
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(cue.x - (dx / d) * (24 + power * 0.45), cue.y - (dy / d) * (24 + power * 0.45));
      c.lineTo(cue.x - (dx / d) * (110 + power * 0.45), cue.y - (dy / d) * (110 + power * 0.45));
      c.stroke();
    }
    balls.current.forEach((b) => {
      if (!b.active) return;
      c.beginPath();
      c.arc(b.x, b.y, 11, 0, Math.PI * 2);
      c.fillStyle =
        b.id === 0
          ? color("--paper")
          : color(
              ["--sun", "--primary", "--coral", "--mint", "--violet", "--sky", "--sun"][b.id - 1] ??
                "--coral",
            );
      c.fill();
      c.shadowBlur = 0;
      if (b.id) {
        c.fillStyle = color("--paper");
        c.beginPath();
        c.arc(b.x, b.y, 6, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = color("--ink");
        c.font = "bold 9px sans-serif";
        c.textAlign = "center";
        c.fillText(String(b.id), b.x, b.y + 3);
      }
    });
  }
  useEffect(() => {
    draw();
  }, [aim, moving, scores, turn, power]);
  useEffect(() => () => cancelAnimationFrame(anim.current), []);
  function shoot(target = aim) {
    if (running.current || over) return;
    const cue = balls.current[0];
    if (!cue) return;
    const dx = target.x - cue.x,
      dy = target.y - cue.y,
      d = Math.hypot(dx, dy);
    if (d < 1) return;
    playSound("hit");
    cue.vx = (dx / d) * (power / 6 + 3);
    cue.vy = (dy / d) * (power / 6 + 3);
    shotOwner.current = turn;
    sunk.current = balls.current.filter((b) => b.id > 0 && !b.active).length;
    running.current = true;
    setMoving(true);
    setMessage("الكرات تتحرك…");
    let frames = 0;
    const step = () => {
      const before = balls.current.map((b) => ({ ...b }));
      physicsStep(balls.current);
      if (balls.current.some((b, i) => before[i]?.active && !b.active)) playSound("pocket");
      else if (balls.current.some((b, i) => {
        const old = before[i];
        return old?.active && b.active && Math.hypot(b.vx - old.vx * .987, b.vy - old.vy * .987) > .8;
      })) playSound("hit");
      draw();
      frames++;
      if (balls.current.some((b) => b.active && Math.hypot(b.vx, b.vy) > 0.08) && frames < 1500) {
        anim.current = requestAnimationFrame(step);
        return;
      }
      const gained = balls.current.filter((b) => b.id > 0 && !b.active).length - sunk.current;
      const foul = !cue.active;
      if (foul) {
        playSound("error");
        cue.active = true;
        cue.x = 180;
        cue.y = 200;
        cue.vx = 0;
        cue.vy = 0;
        while (
          balls.current.some(
            (b) => b.id !== 0 && b.active && Math.hypot(b.x - cue.x, b.y - cue.y) < 24,
          ) &&
          cue.y < 350
        )
          cue.y += 25;
      }
      setScores((s) => s.map((v, i) => (i === shotOwner.current ? v + gained : v)));
      setTurn(foul || gained === 0 ? 1 - shotOwner.current : shotOwner.current);
      running.current = false;
      setMoving(false);
      setMessage(
        foul
          ? "سقطت البيضاء! ينتقل الدور للمنافس."
          : gained
            ? `أحرزت ${gained} كرة، لديك ضربة إضافية!`
            : "انتهت الضربة؛ دور المنافس.",
      );
    };
    anim.current = requestAnimationFrame(step);
  }
  useEffect(() => {
    if (mode !== "computer" || turn !== 1 || moving || over) return;
    const t = setTimeout(() => {
      const cue = balls.current[0];
      if (!cue) return;
      const targets = balls.current.filter((b) => b.id > 0 && b.active);
      const target = targets.sort(
        (a, b) => Math.hypot(a.x - cue.x, a.y - cue.y) - Math.hypot(b.x - cue.x, b.y - cue.y),
      )[0];
      if (target) {
        const p = [...POCKETS].sort(
          (a, b) =>
            Math.hypot(a.x - target.x, a.y - target.y) - Math.hypot(b.x - target.x, b.y - target.y),
        )[0]!;
        const d = Math.hypot(p.x - target.x, p.y - target.y);
        shoot({
          x: target.x - ((p.x - target.x) / d) * 21,
          y: target.y - ((p.y - target.y) / d) * 21,
        });
      }
    }, 1000);
    return () => clearTimeout(t);
  }, [turn, moving, mode, over]);
  return (
    <div>
      <div className="score-row">
        <span className={turn === 0 ? "active-player" : ""}>
          🟣 الأول <b>{scores[0]} / ٤</b>
        </span>
        <span className={turn === 1 ? "active-player" : ""}>
          🟠 {mode === "computer" ? "الكمبيوتر" : "الثاني"} <b>{scores[1]} / ٤</b>
        </span>
      </div>
      <canvas
        className="pool-canvas"
        ref={canvas}
        width={700}
        height={400}
        aria-label="طاولة البلياردو، اضغط أو اسحب لتوجيه العصا"
        onPointerDown={(e) => {
          if (running.current || over || (mode === "computer" && turn === 1)) return;
          dragging.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          const r = e.currentTarget.getBoundingClientRect();
          setAim({
            x: ((e.clientX - r.left) / r.width) * 700,
            y: ((e.clientY - r.top) / r.height) * 400,
          });
        }}
        onPointerMove={(e) => {
          if (
            dragging.current !== e.pointerId ||
            running.current ||
            over ||
            (mode === "computer" && turn === 1)
          )
            return;
          const r = e.currentTarget.getBoundingClientRect();
          setAim({
            x: Math.max(30, Math.min(670, ((e.clientX - r.left) / r.width) * 700)),
            y: Math.max(30, Math.min(370, ((e.clientY - r.top) / r.height) * 400)),
          });
        }}
        onPointerUp={() => {
          dragging.current = null;
        }}
        onPointerCancel={() => {
          dragging.current = null;
        }}
        onLostPointerCapture={() => {
          dragging.current = null;
        }}
      />
      <p className="game-status" role="status">
        {over
          ? `🏆 الفائز: ${winner === 0 ? "اللاعب الأول" : mode === "computer" ? "الكمبيوتر" : "اللاعب الثاني"}`
          : message}
      </p>
      <div className="game-actions">
        <label className="slider-label">
          قوة الضربة {power}%
          <input
            type="range"
            min="10"
            max="100"
            value={power}
            disabled={moving || over || (mode === "computer" && turn === 1)}
            onChange={(e) => setPower(Number(e.target.value))}
          />
        </label>
        <button
          className="primary-button"
          disabled={moving || over || (mode === "computer" && turn === 1)}
          onClick={() => shoot()}
        >
          اضرب الكرة 🎱
        </button>
      </div>
      <p className="rules-note">
        اضغط أو اسحب على الطاولة لتوجيه العصا. الدائرة تحدد أول اصطدام والخط الأصفر يوضح اتجاه الكرة
        المستهدفة. اضبط القوة ثم اضرب. أول من يُدخل ٤ كرات يفوز؛ إدخال كرة يمنح ضربة أخرى، وإدخال
        البيضاء ينهي الدور.
      </p>
    </div>
  );
}
