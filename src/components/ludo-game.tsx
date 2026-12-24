import { useEffect, useState } from "react";
import { playSound } from "../lib/game-audio";
import { useResultSound } from "../hooks/use-game-sound";
import { ludoMove } from "../lib/game-rules";
import type { Mode } from "./word-game";
const track = Array.from({ length: 28 }, (_, i) => {
  const a = (i * Math.PI * 2) / 28 - Math.PI / 2;
  return { x: 50 + 39 * Math.cos(a), y: 50 + 39 * Math.sin(a) };
});
export function LudoGame({ mode }: { mode: Mode }) {
  const [tokens, setTokens] = useState<number[][]>([
      [-1, -1, -1, -1],
      [-1, -1, -1, -1],
    ]),
    [turn, setTurn] = useState(0),
    [dice, setDice] = useState(0),
    [rolled, setRolled] = useState(false),
    [message, setMessage] = useState("ارمِ ٦ لإخراج قطعة من البيت.");
  const winner = tokens.findIndex((a) => a.every((p) => p === 28));
  useResultSound(winner >= 0, mode === "computer" && winner === 1);
  const movable = (tokens[turn] ?? [])
    .map((p, i) => (ludoMove(p, dice) !== p ? i : -1))
    .filter((i) => i >= 0);
  function end() {
    setRolled(false);
    if (dice !== 6) setTurn((t) => 1 - t);
  }
  function roll() {
    if (rolled || winner >= 0) return;
    playSound("dice");
    const d = 1 + Math.floor(Math.random() * 6);
    setDice(d);
    setRolled(true);
    const can = (tokens[turn] ?? []).some((p) => ludoMove(p, d) !== p);
    setMessage(can ? "اختر القطعة التي تريد تحريكها." : "لا توجد حركة متاحة.");
    if (!can && d !== 6) {
      setRolled(false);
      setTurn((t) => 1 - t);
    }
  }
  function move(i: number) {
    if (!rolled || !movable.includes(i) || winner >= 0) return;
    playSound("move");
    const position = ludoMove(tokens[turn]?.[i] ?? -1, dice);
    setTokens((old) =>
      old.map((a, p) =>
        a.map((v, j) => {
          if (p === turn && j === i) return position;
          const world = (position + turn * 14) % 28;
          return p !== turn &&
            position >= 0 &&
            position < 28 &&
            world % 7 !== 0 &&
            v >= 0 &&
            v < 28 &&
            (v + p * 14) % 28 === world
            ? -1
            : v;
        }),
      ),
    );
    setMessage(position === 28 ? "وصلت قطعة للنهاية!" : "حركة جميلة!");
    setRolled(false);
    if (dice !== 6) setTurn((t) => 1 - t);
  }
  useEffect(() => {
    if (mode !== "computer" || turn !== 1 || winner >= 0) return;
    const t = setTimeout(() => {
      if (!rolled) roll();
      else {
        const best = [...movable].sort(
          (a, b) => (tokens[1]?.[b] ?? -1) - (tokens[1]?.[a] ?? -1),
        )[0];
        if (best !== undefined) move(best);
        else end();
      }
    }, 850);
    return () => clearTimeout(t);
  }, [turn, rolled, dice, tokens, mode, winner]);
  return (
    <div>
      <div className="score-row">
        <span className={turn === 0 ? "active-player" : ""}>
          🟣 الأول · {tokens[0]?.filter((p) => p === 28).length}/٤
        </span>
        <span className={turn === 1 ? "active-player" : ""}>
          🟠 {mode === "computer" ? "الكمبيوتر" : "الثاني"} ·{" "}
          {tokens[1]?.filter((p) => p === 28).length}/٤
        </span>
      </div>
      <div className="ludo-board">
        <div className="ludo-home purple-home">
          {tokens[0]?.map((p, i) =>
            p === -1 ? (
              <button
                aria-label={`قطعة الأول ${i + 1}`}
                key={i}
                disabled={turn !== 0 || !rolled || !movable.includes(i)}
                onClick={() => move(i)}
              >
                ♟
              </button>
            ) : null,
          )}
        </div>
        <div className="ludo-home orange-home">
          {tokens[1]?.map((p, i) =>
            p === -1 ? (
              <button
                aria-label={`قطعة الثاني ${i + 1}`}
                key={i}
                disabled={turn !== 1 || !rolled || !movable.includes(i) || mode === "computer"}
                onClick={() => move(i)}
              >
                ♟
              </button>
            ) : null,
          )}
        </div>
        {track.map((p, i) => (
          <div
            className={`ludo-square ${i % 7 === 0 ? "safe" : ""}`}
            style={{ left: p.x + "%", top: p.y + "%" }}
            key={i}
          >
            {i % 7 === 0 ? "★" : ""}
          </div>
        ))}
        {tokens.map((a, p) =>
          a.map((v, i) => {
            if (v < 0 || v === 28) return null;
            const spot = track[(v + p * 14) % 28]!;
            return (
              <button
                key={`${p}-${i}`}
                className={`ludo-token token-${p}`}
                style={{
                  left: `calc(${spot.x}% + ${(i % 2) * 9 - 4}px)`,
                  top: `calc(${spot.y}% + ${Math.floor(i / 2) * 8 - 4}px)`,
                }}
                aria-label={`تحريك قطعة ${p + 1} ${i + 1}`}
                disabled={
                  turn !== p ||
                  !rolled ||
                  !movable.includes(i) ||
                  (mode === "computer" && turn === 1)
                }
                onClick={() => move(i)}
              >
                ♟
              </button>
            );
          }),
        )}
        <div className="ludo-center">
          <span>🏆</span>
          <b>{dice ? ["", "⚀", "⚁", "⚂", "⚃", "⚄", "⚅"][dice] : "🎲"}</b>
          <small>الطريق إلى الفوز</small>
        </div>
      </div>
      <p className="game-status" role="status">
        {winner >= 0
          ? `🎉 فاز ${winner === 0 ? "اللاعب الأول" : mode === "computer" ? "الكمبيوتر" : "اللاعب الثاني"}!`
          : message}
      </p>
      <div className="game-actions">
        <button
          className="primary-button"
          disabled={rolled || winner >= 0 || (mode === "computer" && turn === 1)}
          onClick={roll}
        >
          ارمِ النرد
        </button>
        {rolled && movable.length === 0 && (
          <button onClick={end} disabled={mode === "computer" && turn === 1}>
            دور إضافي
          </button>
        )}
      </div>
      <p className="rules-note">
        ٤ قطع لكل لاعب. ٦ تُخرج قطعة وتمنح دوراً إضافياً. أكمل ٢٨ خطوة بالعدد الدقيق؛ التقط قطع
        المنافس، والنجوم آمنة.
      </p>
    </div>
  );
}
