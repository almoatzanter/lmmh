export function ludoMove(position: number, dice: number) {
  if (position === -1) return dice === 6 ? 0 : -1;
  return position + dice <= 28 ? position + dice : position;
}

// Classic Ludo rules. A token is -1 at home, 0..56 on the route, and 57 finished.
export const LUDO_FINISH = 57;
export const LUDO_STARTS = [0, 13, 26, 39] as const;
export const LUDO_SAFE_SQUARES = [0, 8, 13, 21, 26, 34, 39, 47] as const;
export type LudoToken = number;
export type LudoMoveResult = {
  tokens: number[][];
  captured: { player: number; token: number }[];
  finished: boolean;
  won: boolean;
  safe: boolean;
};
export function ludoCanMove(position: number, dice: number) {
  if (position === -1) return dice === 6;
  return position < LUDO_FINISH && position + dice <= LUDO_FINISH;
}
export function ludoAdvance(position: number, dice: number) {
  if (!ludoCanMove(position, dice)) return position;
  return position === -1 ? 0 : position + dice;
}
export function ludoWorldPosition(player: number, progress: number) {
  return (LUDO_STARTS[player]! + progress) % 52;
}
export function ludoIsSafe(player: number, progress: number) {
  return progress >= 0 && progress < 52 && LUDO_SAFE_SQUARES.includes(ludoWorldPosition(player, progress) as never);
}
export function ludoApplyMove(tokens: number[][], player: number, token: number, dice: number): LudoMoveResult {
  const next = tokens.map((row) => [...row]);
  const position = ludoAdvance(next[player]![token]!, dice);
  next[player]![token] = position;
  const captured: { player: number; token: number }[] = [];
  if (position >= 0 && position < 52 && !ludoIsSafe(player, position)) {
    const world = ludoWorldPosition(player, position);
    next.forEach((row, opponent) => {
      if (opponent === player) return;
      row.forEach((progress, index) => {
        if (progress >= 0 && progress < 52 && ludoWorldPosition(opponent, progress) === world) {
          row[index] = -1;
          captured.push({ player: opponent, token: index });
        }
      });
    });
  }
  return {
    tokens: next,
    captured,
    finished: position === LUDO_FINISH,
    won: next[player]!.every((p) => p === LUDO_FINISH),
    safe: ludoIsSafe(player, position),
  };
}
export function ludoThreeSixes(streak: number, dice: number) {
  return dice === 6 && streak + 1 >= 3;
}
export function ludoHasWon(tokens: number[], tokenCount = 4) {
  return tokens.length === tokenCount && tokens.every((p) => p === LUDO_FINISH);
}
export function chooseLudoAiMove(tokens: number[][], player: number, dice: number, legal: number[]) {
  const score = (index: number) => {
    const position = tokens[player]![index]!;
    const next = ludoAdvance(position, dice);
    if (next === LUDO_FINISH) return 10000;
    if (next >= 52) return 8000 + next;
    const world = ludoWorldPosition(player, next);
    const captures = tokens.some((row, opponent) => opponent !== player && row.some((p) => p >= 0 && p < 52 && ludoWorldPosition(opponent, p) === world));
    if (captures && !LUDO_SAFE_SQUARES.includes(world as never)) return 7000;
    if (position === -1) return 6000;
    if (LUDO_SAFE_SQUARES.includes(world as never)) return 5000 + next;
    const threatenedAt = (square: number, progress: number) => tokens.some((row, opponent) =>
      opponent !== player && row.some((p) => p >= 0 && p < 52 &&
        !ludoIsSafe(player, progress) && (square - ludoWorldPosition(opponent, p) + 52) % 52 <= 6),
    );
    const wasThreatened = position >= 0 && position < 52 && threatenedAt(ludoWorldPosition(player, position), position);
    const remainsThreatened = threatenedAt(world, next);
    if (wasThreatened && !remainsThreatened) return 4500 + next;
    return next;
  };
  return [...legal].sort((a, b) => score(b) - score(a))[0];
}
