import { useEffect, useState } from "react";
import type { Mode } from "../types";
import { playSound } from "../../lib/game-audio";
import { useResultSound } from "../../hooks/use-game-sound";
import {
  canPlayHand,
  chooseComputerMove,
  createDominoDeck,
  findOpeningPlayer,
  getPlayableSides,
  handTotal,
  placeTile,
  shuffleDominoDeck,
  type BoardEnds,
  type BoardSide,
  type BoardTile,
  type DominoTile,
} from "./rules";

const PIP_POSITIONS: Record<number, readonly number[]> = {
  0: [],
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

function PipFace({ value }: { value: number }) {
  const pips = PIP_POSITIONS[value] ?? [];
  return (
    <span className="domino-face" aria-hidden="true">
      {Array.from({ length: 9 }, (_, index) => (
        <span key={index} className={pips.includes(index) ? "domino-pip on" : "domino-pip"} />
      ))}
    </span>
  );
}

type RoundState = {
  hands: [DominoTile[], DominoTile[]];
  boneyard: DominoTile[];
  board: BoardTile[];
  ends: BoardEnds | null;
  turn: 0 | 1;
  passes: number;
  status: string;
  winner: 0 | 1 | "draw" | null;
  privacyLocked: boolean;
  selectedId: number | null;
};

function createInitialRound(mode: Mode): RoundState {
  const deck = shuffleDominoDeck(createDominoDeck());
  const hands: [DominoTile[], DominoTile[]] = [deck.slice(0, 7), deck.slice(7, 14)];
  const boneyard = deck.slice(14);
  const opening = findOpeningPlayer(hands);
  const label = opening === 0 ? "اللاعب ١" : mode === "computer" ? "الكمبيوتر" : "اللاعب ٢";

  return {
    hands,
    boneyard,
    board: [],
    ends: null,
    turn: opening,
    passes: 0,
    status: `يبدأ ${label} بأعلى حجر`,
    winner: null,
    privacyLocked: false,
    selectedId: null,
  };
}

export function DominoGame({ mode }: { mode: Mode }) {
  const [state, setState] = useState<RoundState>(() => createInitialRound(mode));
  const [scores, setScores] = useState<[number, number]>([0, 0]);

  const outcome =
    state.winner === null
      ? null
      : state.winner === 0
        ? "win"
        : state.winner === 1
          ? mode === "computer"
            ? "lose"
            : "win"
          : "draw";

  useResultSound(outcome === "win" || outcome === "lose" ? outcome : null);

  function playerName(player: 0 | 1) {
    if (player === 0) return "اللاعب ١";
    return mode === "computer" ? "الكمبيوتر" : "اللاعب ٢";
  }

  function applyMove(player: 0 | 1, tile: DominoTile, side: BoardSide) {
    const placed = placeTile(tile, side, state.ends);
    if (!placed) return;

    playSound("move");
    const nextHand = state.hands[player].filter((item) => item.id !== tile.id);
    const nextHands: [DominoTile[], DominoTile[]] =
      player === 0 ? [nextHand, state.hands[1]] : [state.hands[0], nextHand];
    const nextBoard =
      side === "left" ? [placed.boardTile, ...state.board] : [...state.board, placed.boardTile];

    if (nextHand.length === 0) {
      setScores((prev) => (player === 0 ? [prev[0] + 1, prev[1]] : [prev[0], prev[1] + 1]));
      setState({
        ...state,
        hands: nextHands,
        board: nextBoard,
        ends: placed.nextEnds,
        passes: 0,
        winner: player,
        status: `فاز ${playerName(player)}! أنهى جميع أحجاره 🎉`,
        privacyLocked: false,
        selectedId: null,
      });
      return;
    }

    const nextTurn: 0 | 1 = player === 0 ? 1 : 0;
    setState({
      ...state,
      hands: nextHands,
      board: nextBoard,
      ends: placed.nextEnds,
      turn: nextTurn,
      passes: 0,
      status: `دور ${playerName(nextTurn)}`,
      privacyLocked: mode === "local",
      selectedId: null,
    });
  }

  function drawTile(player: 0 | 1) {
    if (state.winner !== null || state.boneyard.length === 0) return;
    const drawn = state.boneyard[0];
    if (!drawn) return;

    playSound("key");
    const nextBoneyard = state.boneyard.slice(1);
    const nextHand = [...state.hands[player], drawn];
    const nextHands: [DominoTile[], DominoTile[]] =
      player === 0 ? [nextHand, state.hands[1]] : [state.hands[0], nextHand];

    setState({
      ...state,
      hands: nextHands,
      boneyard: nextBoneyard,
      status: `${playerName(player)} سحب حجراً من السوق (${nextBoneyard.length} متبقٍ)`,
      selectedId: null,
    });
  }

  function passTurn(player: 0 | 1) {
    if (state.winner !== null) return;
    const nextPasses = state.passes + 1;

    if (nextPasses >= 2) {
      const p0 = handTotal(state.hands[0]);
      const p1 = handTotal(state.hands[1]);
      if (p0 < p1) {
        setScores((prev) => [prev[0] + 1, prev[1]]);
        setState({
          ...state,
          passes: nextPasses,
          winner: 0,
          privacyLocked: false,
          selectedId: null,
          status: `أُغلقت الجولة! فاز ${playerName(0)} (${p0} مقابل ${p1} نقطة)`,
        });
      } else if (p1 < p0) {
        setScores((prev) => [prev[0], prev[1] + 1]);
        setState({
          ...state,
          passes: nextPasses,
          winner: 1,
          privacyLocked: false,
          selectedId: null,
          status: `أُغلقت الجولة! فاز ${playerName(1)} (${p1} مقابل ${p0} نقطة)`,
        });
      } else {
        setState({
          ...state,
          passes: nextPasses,
          winner: "draw",
          privacyLocked: false,
          selectedId: null,
          status: `أُغلقت الجولة! تعادل (${p0} نقطة لكل لاعب)`,
        });
      }
      return;
    }

    playSound("error");
    const nextTurn: 0 | 1 = player === 0 ? 1 : 0;
    setState({
      ...state,
      turn: nextTurn,
      passes: nextPasses,
      privacyLocked: mode === "local",
      selectedId: null,
      status: `لا توجد نقلة عند ${playerName(player)} — دور ${playerName(nextTurn)}`,
    });
  }

  useEffect(() => {
    if (mode !== "computer" || state.turn !== 1 || state.winner !== null) return;

    const timer = window.setTimeout(() => {
      const move = chooseComputerMove(state.hands[1], state.ends);
      if (move) {
        applyMove(1, move.tile, move.side);
      } else if (state.boneyard.length > 0) {
        drawTile(1);
      } else {
        passTurn(1);
      }
    }, 650);

    return () => window.clearTimeout(timer);
  });

  function restart() {
    playSound("start");
    setState(createInitialRound(mode));
  }

  const activeHand = state.hands[state.turn];
  const canAct = state.winner === null && !state.privacyLocked && (mode === "local" || state.turn === 0);
  const hasMove = canPlayHand(activeHand, state.ends);
  const selectedTile = activeHand.find((tile) => tile.id === state.selectedId) ?? null;
  const selectedSides = selectedTile ? getPlayableSides(selectedTile, state.ends) : [];

  function handleTileClick(tile: DominoTile) {
    if (!canAct) return;
    const sides = getPlayableSides(tile, state.ends);
    if (sides.length === 0) {
      playSound("error");
      return;
    }
    if (sides.length === 1 && sides[0]) {
      applyMove(state.turn, tile, sides[0]);
      return;
    }
    setState((prev) => ({
      ...prev,
      selectedId: prev.selectedId === tile.id ? null : tile.id,
    }));
  }

  return (
    <div className="domino-game" dir="rtl">
      <div className="domino-hud">
        <div className={state.turn === 0 ? "domino-score active" : "domino-score"}>
          <span>اللاعب ١</span>
          <strong>{scores[0]}</strong>
          <small>{state.hands[0].length} حجر</small>
        </div>
        <div className="domino-center-info">
          <div className="domino-boneyard">السوق: {state.boneyard.length}</div>
          {state.ends ? (
            <div className="domino-ends">
              <span>يسار: {state.ends.left}</span>
              <span>يمين: {state.ends.right}</span>
            </div>
          ) : null}
        </div>
        <div className={state.turn === 1 ? "domino-score active" : "domino-score"}>
          <span>{playerName(1)}</span>
          <strong>{scores[1]}</strong>
          <small>{state.hands[1].length} حجر</small>
        </div>
      </div>

      <div className="domino-status" role="status">
        {state.status}
      </div>

      <div className="domino-board" aria-label="طاولة الدومينو">
        {state.board.length === 0 ? (
          <p className="domino-empty">اختر أول حجر لبدء الطاولة</p>
        ) : (
          <div className="domino-chain">
            {state.board.map((tile) => (
              <div
                key={tile.id}
                className={tile.isDouble ? "domino-tile board vertical" : "domino-tile board"}
                aria-label={`${tile.a} - ${tile.b}`}
              >
                <PipFace value={tile.a} />
                <span className="domino-divider" />
                <PipFace value={tile.b} />
              </div>
            ))}
          </div>
        )}
      </div>

      {state.privacyLocked && state.winner === null ? (
        <div className="domino-privacy">
          <p>مرّر الجهاز إلى <strong>{playerName(state.turn)}</strong></p>
          <button
            type="button"
            className="domino-btn primary"
            onClick={() => setState((prev) => ({ ...prev, privacyLocked: false }))}
          >
            جاهز، أظهر أحجاري
          </button>
        </div>
      ) : (
        <div className="domino-hand-area">
          {selectedTile && selectedSides.length === 2 ? (
            <div className="domino-side-picker">
              <span>أين تضع ({selectedTile.a} | {selectedTile.b})؟</span>
              <button
                type="button"
                className="domino-btn primary"
                onClick={() => applyMove(state.turn, selectedTile, "right")}
              >
                يمين ({state.ends?.right})
              </button>
              <button
                type="button"
                className="domino-btn primary"
                onClick={() => applyMove(state.turn, selectedTile, "left")}
              >
                يسار ({state.ends?.left})
              </button>
            </div>
          ) : null}

          <div className="domino-hand">
            {(mode === "computer" ? state.hands[0] : activeHand).map((tile) => {
              const sides = canAct ? getPlayableSides(tile, state.ends) : [];
              const playable = sides.length > 0;
              const selected = state.selectedId === tile.id;
              return (
                <button
                  key={tile.id}
                  type="button"
                  disabled={!canAct}
                  onClick={() => handleTileClick(tile)}
                  className={[
                    "domino-tile",
                    "hand",
                    playable ? "playable" : "",
                    selected ? "selected" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  aria-label={`حجر ${tile.a} و ${tile.b}`}
                >
                  <PipFace value={tile.a} />
                  <span className="domino-divider" />
                  <PipFace value={tile.b} />
                </button>
              );
            })}
          </div>

          <div className="domino-actions">
            {state.winner === null && canAct && !hasMove ? (
              state.boneyard.length > 0 ? (
                <button
                  type="button"
                  className="domino-btn primary"
                  onClick={() => drawTile(state.turn)}
                >
                  اسحب من السوق ({state.boneyard.length})
                </button>
              ) : (
                <button
                  type="button"
                  className="domino-btn"
                  onClick={() => passTurn(state.turn)}
                >
                  تمرير الدور
                </button>
              )
            ) : null}

            <button type="button" className="domino-btn" onClick={restart}>
              جولة جديدة
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
