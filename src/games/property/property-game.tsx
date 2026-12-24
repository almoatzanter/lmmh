import { useEffect, useState } from "react";
import { playSound } from "../../lib/game-audio";
import { useResultSound } from "../../hooks/use-game-sound";
import { rent } from "../../lib/game-rules";
import type { Mode } from "../types";

const names = [
  "البداية",
  "الورود",
  "حظك",
  "النخيل",
  "ضريبة",
  "الياسمين",
  "استراحة",
  "الواحة",
  "المحطة",
  "البستان",
  "حظك",
  "المدينة",
  "الساحة",
  "الشاطئ",
  "ضريبة",
  "الميناء",
  "حظك",
  "الجبل",
  "مقهى",
  "القصر",
  "المطار",
  "الحديقة",
  "حظك",
  "السماء",
];

const icons = [
  "🚩",
  "🌷",
  "🎁",
  "🌴",
  "💸",
  "🌼",
  "☕",
  "🏝️",
  "🚆",
  "🌳",
  "🎁",
  "🏙️",
  "⛲",
  "🏖️",
  "💸",
  "⚓",
  "🎁",
  "⛰️",
  "🧋",
  "🏰",
  "✈️",
  "🌿",
  "🎁",
  "☁️",
];

const NON_PROPERTY_CELLS = [0, 2, 4, 6, 10, 12, 14, 16, 18, 22];

type Property = { owner: number; level: number };

export function PropertyGame({ mode }: { mode: Mode }) {
  const [positions, setPositions] = useState([0, 0]),
    [cash, setCash] = useState([1500, 1500]),
    [properties, setProperties] = useState<Record<number, Property>>({}),
    [turn, setTurn] = useState(0),
    [dice, setDice] = useState(0),
    [rollCount, setRollCount] = useState(0),
    [rolled, setRolled] = useState(false),
    [round, setRound] = useState(0),
    [message, setMessage] = useState("ارمِ النرد لبدء رحلتك!");

  const pos = positions[turn] ?? 0,
    price = 100 + pos * 15,
    isProperty = !NON_PROPERTY_CELLS.includes(pos),
    prop = properties[pos];

  const worth = (p: number) =>
    (cash[p] ?? 0) +
    Object.entries(properties)
      .filter(([, v]) => v.owner === p)
      .reduce((a, [k, v]) => a + (100 + Number(k) * 15) + v.level * 80, 0);

  const over = cash.some((v) => v <= 0) || round >= 30;
  const winner = worth(0) >= worth(1) ? 0 : 1;
  useResultSound(over, mode === "computer" && winner === 1);

  function roll() {
    if (rolled || over) return;
    playSound("dice");
    const d = 1 + Math.floor(Math.random() * 6),
      old = positions[turn] ?? 0,
      p = (old + d) % 24;
    setDice(d);
    setRollCount((n) => n + 1);
    setPositions((a) => a.map((v, i) => (i === turn ? p : v)));
    setRolled(true);
    let delta = old + d >= 24 ? 200 : 0;
    let text = `وصلت إلى ${names[p]}.`;
    if ([4, 14].includes(p)) {
      delta -= 100;
      text += " ضريبة ١٠٠.";
    }
    if ([2, 10, 16, 22].includes(p)) {
      const bonus = Math.random() > 0.35 ? 120 : -80;
      delta += bonus;
      text += bonus > 0 ? " بطاقة حظ: +١٢٠!" : " صيانة: −٨٠.";
    }
    const owned = properties[p];
    if (owned && owned.owner !== turn) {
      const payment = rent(100 + p * 15, owned.level);
      setCash((c) => c.map((v, i) => v + (i === turn ? delta - payment : payment)));
      text += ` الإيجار: ${payment}.`;
    } else setCash((c) => c.map((v, i) => v + (i === turn ? delta : 0)));
    setMessage(text);
  }

  function buy() {
    if (!rolled || !isProperty || prop || (cash[turn] ?? 0) < price) return;
    playSound("buy");
    setCash((c) => c.map((v, i) => (i === turn ? v - price : v)));
    setProperties((p) => ({ ...p, [pos]: { owner: turn, level: 0 } }));
    setMessage(`اشتريت ${names[pos]}!`);
  }

  function end() {
    setRolled(false);
    setTurn((t) => 1 - t);
    setRound((r) => r + 1);
  }

  useEffect(() => {
    if (mode !== "computer" || turn !== 1 || over) return;
    const t = setTimeout(() => {
      if (!rolled) roll();
      else {
        if (isProperty && !prop && (cash[1] ?? 0) >= price) buy();
        end();
      }
    }, 900);
    return () => clearTimeout(t);
  }, [turn, rolled, mode, over, pos, prop]);

  const progress = Math.min(100, ((round + 1) / 30) * 100);

  return (
    <div>
      <div className="score-row property-scores">
        <span className={turn === 0 ? "active-player player-one-card" : "player-one-card"}>
          <span className="player-label">🚙 اللاعب الأول</span>
          <b>{cash[0]} 🪙</b>
        </span>
        <span className={turn === 1 ? "active-player player-two-card" : "player-two-card"}>
          <span className="player-label">
            🚕 {mode === "computer" ? "الكمبيوتر" : "اللاعب الثاني"}
          </span>
          <b>{cash[1]} 🪙</b>
        </span>
      </div>

      <div className="property-board">
        {names.map((n, i) => {
          const r = i < 7 ? 1 : i < 12 ? i - 5 : i < 19 ? 7 : 25 - i;
          const c = i < 7 ? i + 1 : i < 12 ? 7 : i < 19 ? 19 - i : 1;
          const cellProp = properties[i];
          const special = NON_PROPERTY_CELLS.includes(i);
          const cellClasses = [
            "property-cell",
            `group-${Math.floor(i / 6)}`,
            special ? "special-cell" : "",
            cellProp ? `owned-${cellProp.owner}` : "",
            positions.includes(i) ? "has-token" : "",
          ]
            .filter(Boolean)
            .join(" ");

          return (
            <div
              key={i}
              className={cellClasses}
              style={{ gridRow: r, gridColumn: c }}
            >
              <span className="cell-icon" aria-hidden="true">
                {icons[i] ?? "🏠"}
              </span>
              <small>{n}</small>
              {!special && <span className="cell-price">{100 + i * 15} 🪙</span>}
              {cellProp && (
                <b className="cell-owner" aria-label={`مستوى ${cellProp.level}`}>
                  {cellProp.level > 0 ? "🏠".repeat(cellProp.level) : "●"}
                </b>
              )}
              <div className="cell-tokens">
                {positions.map((p, j) =>
                  p === i ? (
                    <span key={j} className={`token-badge token-${j}`}>
                      {j === 0 ? "🚙" : "🚕"}
                    </span>
                  ) : null,
                )}
              </div>
            </div>
          );
        })}

        <div className="property-center">
          <div className="center-badge" aria-hidden="true">
            🏘️
          </div>
          <h3>مدينة الأحلام</h3>
          <p>اشترِ، طوّر، وكن الأغنى!</p>
          <div key={rollCount} className={`dice ${dice ? "dice-pop" : ""}`}>
            {dice ? ["", "⚀", "⚁", "⚂", "⚃", "⚄", "⚅"][dice] : "🎲"}
          </div>
          <div className="round-progress" aria-hidden="true">
            <span style={{ width: `${progress}%` }} />
          </div>
          <small>الجولة {Math.min(30, round + 1)} / ٣٠</small>
        </div>
      </div>

      <p className="game-status" role="status">
        {over
          ? `🏆 الفائز: ${winner === 0 ? "اللاعب الأول" : mode === "computer" ? "الكمبيوتر" : "اللاعب الثاني"} · أعلى ثروة`
          : message}
      </p>

      {!over && (
        <div className="game-actions">
          <button
            className="primary-button"
            onClick={roll}
            disabled={rolled || (mode === "computer" && turn === 1)}
          >
            ارمِ النرد
          </button>
          {rolled && isProperty && !prop && (
            <button
              onClick={buy}
              disabled={(cash[turn] ?? 0) < price || (mode === "computer" && turn === 1)}
            >
              شراء · {price}
            </button>
          )}
          {rolled && prop?.owner === turn && prop.level < 3 && (
            <button
              disabled={(cash[turn] ?? 0) < 80 || (mode === "computer" && turn === 1)}
              onClick={() => {
                playSound("buy");
                setCash((c) => c.map((v, i) => (i === turn ? v - 80 : v)));
                setProperties((p) => ({
                  ...p,
                  [pos]: { owner: turn, level: prop.level + 1 },
                }));
              }}
            >
              تطوير · ٨٠
            </button>
          )}
          {rolled && (
            <button onClick={end} disabled={mode === "computer" && turn === 1}>
              إنهاء الدور ←
            </button>
          )}
        </div>
      )}

      <p className="rules-note">
        مرور البداية +٢٠٠. اشترِ العقارات واجمع الإيجار؛ طوّر حتى ٣ مرات. يفوز الأغنى بعد ٣٠ دوراً
        أو عند إفلاس المنافس.
      </p>
    </div>
  );
}
