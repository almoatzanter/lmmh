import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { playSound } from "../../lib/game-audio";
import { useResultSound } from "../../hooks/use-game-sound";
import { rent } from "./rules";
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
const MAX_ROUNDS = 30;
const INITIAL_CASH = 1500;
const UPGRADE_COST = 80;
const propertyGroup = (index:number) => Math.floor(index / 6);
const groupMembers = (index:number) => names.map((_,i)=>i).filter(i=>!NON_PROPERTY_CELLS.includes(i)&&propertyGroup(i)===propertyGroup(index));
const ownsCompleteGroup = (index:number,owner:number,owned:Record<number,Property>) => {
  const members=groupMembers(index);
  return members.length>1&&members.every(member=>owned[member]?.owner===owner);
};

type Property = { owner: number; level: number };

export function PropertyGame({ mode }: { mode: Mode }) {
  const [positions, setPositions] = useState<[number, number]>([0, 0]);
  const [cash, setCash] = useState<[number, number]>([INITIAL_CASH, INITIAL_CASH]);
  const [properties, setProperties] = useState<Record<number, Property>>({});
  const [turn, setTurn] = useState(0);
  const [dice, setDice] = useState(0);
  const [rollCount, setRollCount] = useState(0);
  const [rolled, setRolled] = useState(false);
  const [round, setRound] = useState(0);
  const [selectedCell, setSelectedCell] = useState<number>(0);
  const [message, setMessage] = useState("ارمِ النرد لبدء رحلتك!");

  const aiTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const pos = positions[turn] ?? 0;
  const price = 100 + pos * 15;
  const isProperty = !NON_PROPERTY_CELLS.includes(pos);
  const prop = properties[pos];
  const isAiTurn = mode === "computer" && turn === 1;

  const worths = useMemo(() => {
    const calc = (player: number) =>
      (cash[player] ?? 0) +
      Object.entries(properties)
        .filter(([, v]) => v.owner === player)
        .reduce((sum, [k, v]) => sum + (100 + Number(k) * 15) + v.level * UPGRADE_COST, 0);
    return [calc(0), calc(1)] as const;
  }, [cash, properties]);

  const over = cash.some((v) => v <= 0) || round >= MAX_ROUNDS;
  const winner = worths[0] >= worths[1] ? 0 : 1;
  useResultSound(over, mode === "computer" && winner === 1);

  const resetGame = useCallback(() => {
    if (aiTimer.current) {
      clearTimeout(aiTimer.current);
      aiTimer.current = null;
    }
    setPositions([0, 0]);
    setCash([INITIAL_CASH, INITIAL_CASH]);
    setProperties({});
    setTurn(0);
    setDice(0);
    setRollCount(0);
    setRolled(false);
    setRound(0);
    setSelectedCell(0);
    setMessage("ارمِ النرد لبدء رحلتك!");
  }, []);

  useEffect(() => {
    resetGame();
  }, [mode, resetGame]);

  const rollTurn = useCallback(
    (activeTurn: number, currentPositions: [number, number], currentProps: Record<number, Property>) => {
      playSound("dice");
      const d = 1 + Math.floor(Math.random() * 6);
      const old = currentPositions[activeTurn] ?? 0;
      const nextPos = (old + d) % names.length;
      const nextPositions: [number, number] =
        activeTurn === 0 ? [nextPos, currentPositions[1]] : [currentPositions[0], nextPos];

      let delta = old + d >= names.length ? 200 : 0;
      let text = `وصلت إلى ${names[nextPos]}.`;

      if (nextPos === 4 || nextPos === 14) {
        delta -= 100;
        text += " ضريبة ١٠٠.";
      }
      if (nextPos === 2 || nextPos === 10 || nextPos === 16 || nextPos === 22) {
        const bonus = Math.random() > 0.35 ? 120 : -80;
        delta += bonus;
        text += bonus > 0 ? " بطاقة حظ: +١٢٠!" : " صيانة: −٨٠.";
      }

      const owned = currentProps[nextPos];
      let rentPaid = 0;
      if (owned && owned.owner !== activeTurn) {
        rentPaid = rent(100 + nextPos * 15, owned.level);
        text += ` الإيجار: ${rentPaid}.`;
      }

      setDice(d);
      setRollCount((n) => n + 1);
      setPositions(nextPositions);
      setSelectedCell(nextPos);
      setRolled(true);
            setCash((prev) => {
        const nextCash: [number, number] = [prev[0], prev[1]];
        if (activeTurn === 0) {
          nextCash[0] = Math.max(0, nextCash[0] + delta - rentPaid);
          if (rentPaid > 0) nextCash[1] += rentPaid;
        } else {
          nextCash[1] = Math.max(0, nextCash[1] + delta - rentPaid);
          if (rentPaid > 0) nextCash[0] += rentPaid;
        }
        return nextCash;
      });
      setMessage(text);
    },
    [],
  );

  const buyCurrent = useCallback(
    (
      activeTurn: number,
      currentPos: number,
      currentCash: [number, number],
      currentProps: Record<number, Property>,
    ) => {
      const cellPrice = 100 + currentPos * 15;
      const balance = currentCash[activeTurn] ?? 0;
      if (NON_PROPERTY_CELLS.includes(currentPos) || currentProps[currentPos] || balance < cellPrice) {
        return false;
      }
      playSound("buy");
      setCash((prev) =>
        activeTurn === 0
          ? [Math.max(0, prev[0] - cellPrice), prev[1]]
          : [prev[0], Math.max(0, prev[1] - cellPrice)],
      );
      setProperties((prev) => ({
        ...prev,
        [currentPos]: { owner: activeTurn, level: 0 },
      }));
      setMessage(`اشتريت ${names[currentPos]}!`);
      return true;
    },
    [],
  );

  const upgradeCurrent = useCallback(() => {
    if (!rolled || !prop || prop.owner !== turn || prop.level >= 3 || (cash[turn] ?? 0) < UPGRADE_COST) return;
    if (!ownsCompleteGroup(pos,turn,properties)) {
      setMessage("للتطوير يجب أن تمتلك جميع عقارات المجموعة اللونية نفسها أولاً.");
      return;
    }
    playSound("buy");
    setCash((prev) =>
      turn === 0
        ? [Math.max(0, prev[0] - UPGRADE_COST), prev[1]]
        : [prev[0], Math.max(0, prev[1] - UPGRADE_COST)],
    );
    setProperties((prev) => ({
      ...prev,
      [pos]: { owner: turn, level: prop.level + 1 },
    }));
    setMessage(`طوّرت ${names[pos]} إلى المستوى ${prop.level + 1}!`);
  }, [cash, pos, prop, properties, rolled, turn]);


  const endTurn = useCallback(() => {
    setRolled(false);
    setTurn((t) => 1 - t);
    setRound((r) => (turn === 1 ? r + 1 : r));
  }, [turn]);

  useEffect(() => {
    if (!isAiTurn || over) return;
    aiTimer.current = setTimeout(() => {
      if (!rolled) {
        rollTurn(1, positions, properties);
      } else {
        if (prop?.owner === 1 && canDevelopCurrent && prop.level < 3 && cash[1] >= UPGRADE_COST) {
          upgradeCurrent();
        } else {
          buyCurrent(1, pos, cash, properties);
        }
        endTurn();
      }
    }, 900);

    return () => {
      if (aiTimer.current) {
        clearTimeout(aiTimer.current);
        aiTimer.current = null;
      }
    };
  }, [buyCurrent, canDevelopCurrent, cash, endTurn, isAiTurn, over, pos, positions, prop, properties, rollTurn, rolled, upgradeCurrent]);

  const progress = Math.min(100, ((round + 1) / MAX_ROUNDS) * 100);
  const canDevelopCurrent=Boolean(prop&&prop.owner===turn&&ownsCompleteGroup(pos,turn,properties));
  const handleKeyboard=(event:ReactKeyboardEvent<HTMLDivElement>)=>{
    const target=event.target as HTMLElement;
    if(target.closest("input,textarea,select"))return;
    if(event.key==="ArrowRight"||event.key==="ArrowDown"){event.preventDefault();setSelectedCell(v=>(v+1)%names.length);return;}
    if(event.key==="ArrowLeft"||event.key==="ArrowUp"){event.preventDefault();setSelectedCell(v=>(v-1+names.length)%names.length);return;}
    if(target.closest("button")&&(event.key===" "||event.key==="Enter"))return;
    if(event.key===" "&&!rolled&&!isAiTurn&&!over){event.preventDefault();rollTurn(turn,positions,properties);}
    else if(event.key.toLowerCase()==="b"&&rolled&&isProperty&&!prop&&!isAiTurn&&(cash[turn]??0)>=price){event.preventDefault();buyCurrent(turn,pos,cash,properties);}
    else if(event.key.toLowerCase()==="u"&&rolled&&canDevelopCurrent&&prop&&prop.level<3&&(cash[turn]??0)>=UPGRADE_COST&&!isAiTurn){event.preventDefault();upgradeCurrent();}
    else if(event.key.toLowerCase()==="e"&&rolled&&!isAiTurn){event.preventDefault();endTurn();}
  };
  const inspectedIsProp = !NON_PROPERTY_CELLS.includes(selectedCell);
  const inspectedPrice = 100 + selectedCell * 15;
  const inspectedProp = properties[selectedCell];

  return (
    <div className="property-game" tabIndex={0} onKeyDown={handleKeyboard} aria-label="لعبة مدينة الأحلام. الأسهم لاختيار الخانة، المسافة لرمي النرد، B للشراء، U للتطوير، E لإنهاء الدور.">
      <div className="score-row property-scores">
        <span className={turn === 0 && !over ? "active-player player-one-card" : "player-one-card"}>
          <span className="player-meta">
            <span className="player-label">🚙 اللاعب الأول</span>
            <span className="player-worth">الثروة: {worths[0]} 🪙</span>
          </span>
          <b>{cash[0]} 🪙</b>
        </span>
        <span className={turn === 1 && !over ? "active-player player-two-card" : "player-two-card"}>
          <span className="player-meta">
            <span className="player-label">
              🚕 {mode === "computer" ? "الكمبيوتر" : "اللاعب الثاني"}
            </span>
            <span className="player-worth">الثروة: {worths[1]} 🪙</span>
          </span>
          <b>{cash[1]} 🪙</b>
        </span>
      </div>

      <div className="property-board" role="grid" aria-label="لوحة لعبة العقارات">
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
            selectedCell === i ? "is-selected" : "",
          ]
            .filter(Boolean)
            .join(" ");

          return (
            <button
              type="button"
              key={i}
              className={cellClasses}
              style={{ gridRow: r, gridColumn: c }}
              onClick={() => setSelectedCell(i)}
              aria-label={`${n}${!special ? `، السعر ${100 + i * 15}` : ""}${cellProp ? `، مملوك للاعب ${cellProp.owner + 1} مستوى ${cellProp.level}` : ""}`}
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
            </button>
          );
        })}

        <div className="property-center">
          <div className="center-badge" aria-hidden="true">
            🏘️
          </div>
          <div className="city-kicker">رحلتك نحو الثراء تبدأ هنا</div>
          <h3>مدينة الأحلام</h3>
          <p>اشترِ أرضك، ابنِ إمبراطوريتك، وتفوّق على منافسك.</p>
          <div className={`turn-ribbon ${turn === 0 ? "turn-player-one" : "turn-player-two"}`}>
            <span className="turn-live-dot" />
            {over ? "انتهت المباراة" : isAiTurn ? "دور الكمبيوتر" : `الدور على ${turn === 0 ? "اللاعب الأول" : "اللاعب الثاني"}`}
          </div>
          <div
            key={rollCount}
            className="dice-cube-wrap"
            aria-label={dice ? `نتيجة النرد ${dice}` : "النرد"}
          >
            <div className={`dice-cube ${rollCount ? "dice-roll" : ""}`}>
              <span className="dice-face dice-front">⚀</span>
              <span className="dice-face dice-back">⚅</span>
              <span className="dice-face dice-right">⚁</span>
              <span className="dice-face dice-left">⚄</span>
              <span className="dice-face dice-top">⚂</span>
              <span className="dice-face dice-bottom">⚃</span>
            </div>
          </div>
          <button
            type="button"
            className="primary-button center-roll-button"
            onClick={() => rollTurn(turn, positions, properties)}
            disabled={rolled || isAiTurn || over}
          >
            ارمِ النرد
          </button>
          <div className="round-progress" aria-hidden="true">
            <span style={{ width: `${progress}%` }} />
          </div>
          <small>
            الجولة {Math.min(MAX_ROUNDS, round + 1)} / ٣٠
          </small>
          <div className="property-inspector" aria-live="polite">
            <div className="inspector-heading"><strong>{names[selectedCell]}</strong><span>{inspectedIsProp ? "عقار" : "موقع خاص"}</span></div>
            {inspectedIsProp ? (
              <div>
                السعر: {inspectedPrice} 🪙 ·{" "}
                {inspectedProp
                  ? `المالك: ${inspectedProp.owner === 0 ? "الأول" : mode === "computer" ? "الكمبيوتر" : "الثاني"} (مستوى ${inspectedProp.level}) · الإيجار: ${rent(inspectedPrice, inspectedProp.level)} 🪙`
                  : "متاح للشراء"}
              </div>
            ) : (
              <div>خانة خاصة</div>
            )}
          </div>
        </div>
      </div>

      <div className="city-board-legend" aria-label="دليل رموز اللاعبين">
        <span><i className="legend-dot legend-one" /> اللاعب الأول</span>
        <span><i className="legend-dot legend-two" /> {mode === "computer" ? "الكمبيوتر" : "اللاعب الثاني"}</span>
        <span><i className="legend-house">⌂</i> عقار مطوّر</span>
      </div>

      <p className="game-status" role="status" aria-live="polite">
        {over
          ? `🏆 الفائز: ${winner === 0 ? "اللاعب الأول" : mode === "computer" ? "الكمبيوتر" : "اللاعب الثاني"} · الثروة ${worths[winner]} 🪙`
          : message}
      </p>

      <div className="game-actions">
        {over ? (
          <button type="button" className="primary-button" onClick={resetGame}>
            إعادة اللعب 🔄
          </button>
        ) : (
          <>
            {rolled && isProperty && !prop && (
              <button
                type="button"
                onClick={() => buyCurrent(turn, pos, cash, properties)}
                disabled={(cash[turn] ?? 0) < price || isAiTurn}
              >
                شراء · {price}
              </button>
            )}
            {rolled && prop?.owner === turn && prop.level < 3 && (
              <button
                type="button"
                disabled={(cash[turn] ?? 0) < UPGRADE_COST || isAiTurn || !canDevelopCurrent}
                onClick={upgradeCurrent}
                title={!canDevelopCurrent ? "يجب امتلاك جميع عقارات المجموعة نفسها" : "تطوير العقار"}
              >
                تطوير · {UPGRADE_COST}
              </button>
            )}
            {rolled && prop?.owner === turn && prop.level < 3 && !canDevelopCurrent && <small className="property-upgrade-hint">اجمع بقية عقارات المجموعة نفسها لفتح التطوير.</small>}
            {rolled && (
              <button type="button" onClick={endTurn} disabled={isAiTurn}>
                إنهاء الدور ←
              </button>
            )}
          </>
        )}
      </div>

      <details className="rules-info">
        <summary aria-label="عرض قواعد اللعبة" title="قواعد اللعبة">i</summary>
        <div className="rules-popover" role="note">
          <strong>قواعد مدينة الأحلام</strong>
          <p>مرور البداية يمنحك +٢٠٠. اشترِ أي عقار متاح عند الوقوف عليه. لفتح التطوير يجب امتلاك جميع عقارات المجموعة اللونية نفسها، ثم يمكنك تطوير كل عقار حتى ٣ مرات. يفوز الأغنى بعد ٣٠ دوراً أو عند إفلاس المنافس.</p>
        </div>
      </details>
    </div>
  );
}
