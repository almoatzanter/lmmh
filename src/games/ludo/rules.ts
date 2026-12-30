// Ludo rules for the Lamma game. Progress is measured from each player's
// own start: -1 = yard, 0..51 = shared track, 52..56 = home lane, 57 = home.
export const LUDO_FINISH = 57;
export const LUDO_TRACK_LENGTH = 52;
export const LUDO_STARTS = [0, 13, 26, 39] as const;
export const LUDO_SAFE_SQUARES = [0, 8, 13, 21, 26, 34, 39, 47] as const;

export type LudoToken = number;
export type LudoCapture = { player: number; token: number };
export type LudoMoveResult = {
  tokens: number[][];
  captured: LudoCapture[];
  finished: boolean;
  won: boolean;
  safe: boolean;
};

export function ludoMove(position: number, dice: number) {
  if (position === -1) return dice === 6 ? 0 : -1;
  return position + dice <= 28 ? position + dice : position;
}

export function ludoCanMove(position: number, dice: number): boolean {
  if (!Number.isInteger(dice) || dice < 1 || dice > 6) return false;
  if (position === -1) return dice === 6;
  return Number.isInteger(position) && position >= 0 && position < LUDO_FINISH && position + dice <= LUDO_FINISH;
}

export function ludoAdvance(position: number, dice: number): number {
  if (!ludoCanMove(position, dice)) return position;
  return position === -1 ? 0 : position + dice;
}

export function ludoWorldPosition(player: number, progress: number): number {
  const start = LUDO_STARTS[player as 0 | 1 | 2 | 3];
  if (start === undefined || !Number.isInteger(progress) || progress < 0 || progress >= LUDO_TRACK_LENGTH) {
    throw new RangeError("Invalid Ludo player or track progress");
  }
  return (start + progress) % LUDO_TRACK_LENGTH;
}

export function ludoIsSafe(player: number, progress: number): boolean {
  if (progress < 0 || progress >= LUDO_TRACK_LENGTH) return false;
  return LUDO_SAFE_SQUARES.includes(ludoWorldPosition(player, progress) as (typeof LUDO_SAFE_SQUARES)[number]);
}

export function ludoGetLegalMoves(tokens: number[], dice: number): number[] {
  return tokens.flatMap((position, index) => ludoCanMove(position, dice) ? [index] : []);
}

export function ludoApplyMove(tokens: number[][], player: number, token: number, dice: number): LudoMoveResult {
  if (!tokens[player] || !Number.isInteger(token) || token < 0 || token >= tokens[player].length) {
    throw new RangeError("Invalid Ludo token");
  }
  const current = tokens[player][token]!;
  if (!ludoCanMove(current, dice)) throw new Error("Illegal Ludo move");

  const next = tokens.map((row) => [...row]);
  const position = ludoAdvance(current, dice);
  next[player]![token] = position;
  const captured: LudoCapture[] = [];

  if (position >= 0 && position < LUDO_TRACK_LENGTH && !ludoIsSafe(player, position)) {
    const destination = ludoWorldPosition(player, position);
    next.forEach((row, opponent) => {
      if (opponent === player) return;
      row.forEach((progress, index) => {
        if (progress >= 0 && progress < LUDO_TRACK_LENGTH &&
            ludoWorldPosition(opponent, progress) === destination) {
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
    won: next[player]!.every((value) => value === LUDO_FINISH),
    safe: ludoIsSafe(player, position),
  };
}

export function ludoThreeSixes(streak: number, dice: number): boolean {
  return dice === 6 && streak + 1 >= 3;
}

export function ludoHasWon(tokens: number[], tokenCount = 4): boolean {
  return tokens.length === tokenCount && tokens.every((position) => position === LUDO_FINISH);
}

// Tactical bot: finish, capture, leave the yard, reach safety,
// escape immediate danger, then prefer forward progress.
export function chooseLudoAiMove(tokens: number[][], player: number, dice: number, legal: number[]): number | undefined {
  const score = (index: number): number => {
    const position = tokens[player]?.[index];
    if (position === undefined || !ludoCanMove(position, dice)) return Number.NEGATIVE_INFINITY;
    const next = ludoAdvance(position, dice);
    if (next === LUDO_FINISH) return 100_000;

    if (next >= 0 && next < LUDO_TRACK_LENGTH) {
      const destination = ludoWorldPosition(player, next);
      const canCapture = tokens.some((row, opponent) =>
        opponent !== player && row.some((enemyProgress) =>
          enemyProgress >= 0 && enemyProgress < LUDO_TRACK_LENGTH &&
          ludoWorldPosition(opponent, enemyProgress) === destination,
        ),
      );
      if (canCapture && !ludoIsSafe(player, next)) return 80_000;
    }

    if (position === -1) return 60_000;
    if (ludoIsSafe(player, next)) return 50_000 + next;

    const threatened = (progress: number): boolean => {
      if (progress < 0 || progress >= LUDO_TRACK_LENGTH || ludoIsSafe(player, progress)) return false;
      const square = ludoWorldPosition(player, progress);
      return tokens.some((row, opponent) => opponent !== player &&
        row.some((enemyProgress) => {
          if (enemyProgress < 0 || enemyProgress >= LUDO_TRACK_LENGTH || ludoIsSafe(opponent, enemyProgress)) return false;
          const enemySquare = ludoWorldPosition(opponent, enemyProgress);
          const distance = (square - enemySquare + LUDO_TRACK_LENGTH) % LUDO_TRACK_LENGTH;
          return distance >= 1 && distance <= 6;
        }),
      );
    };

    const wasThreatened = threatened(position);
    const remainsThreatened = threatened(next);
    if (wasThreatened && !remainsThreatened) return 40_000 + next;
    if (remainsThreatened) return 1_000 + next;
    return 10_000 + next;
  };

  return [...legal].filter((index) => ludoCanMove(tokens[player]?.[index] ?? -2, dice))
    .sort((a, b) => score(b) - score(a))[0];
}
