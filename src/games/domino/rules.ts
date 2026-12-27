export type DominoTile = {
  id: number;
  a: number;
  b: number;
};

export type BoardTile = {
  id: number;
  a: number;
  b: number;
  isDouble: boolean;
};

export type BoardSide = "left" | "right";
export type BoardEnds = { left: number; right: number };

export function createDominoDeck(): DominoTile[] {
  const deck: DominoTile[] = [];
  let id = 0;
  for (let a = 0; a <= 6; a += 1) {
    for (let b = a; b <= 6; b += 1) {
      deck.push({ id, a, b });
      id += 1;
    }
  }
  return deck;
}

export function shuffleDominoDeck(deck: DominoTile[], rng: () => number = Math.random): DominoTile[] {
  const copy = [...deck];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const current = copy[i];
    const target = copy[j];
    if (current && target) {
      copy[i] = target;
      copy[j] = current;
    }
  }
  return copy;
}

export function tilePips(tile: DominoTile): number {
  return tile.a + tile.b;
}

export function isDoubleTile(tile: DominoTile): boolean {
  return tile.a === tile.b;
}

export function handTotal(hand: DominoTile[]): number {
  return hand.reduce((sum, tile) => sum + tilePips(tile), 0);
}

export function getPlayableSides(tile: DominoTile, ends: BoardEnds | null): BoardSide[] {
  if (!ends) return ["right"];
  const sides: BoardSide[] = [];
  if (tile.a === ends.left || tile.b === ends.left) sides.push("left");
  if (tile.a === ends.right || tile.b === ends.right) sides.push("right");
  return sides;
}

export function canPlayHand(hand: DominoTile[], ends: BoardEnds | null): boolean {
  return hand.some((tile) => getPlayableSides(tile, ends).length > 0);
}

export function placeTile(
  tile: DominoTile,
  side: BoardSide,
  ends: BoardEnds | null,
): { boardTile: BoardTile; nextEnds: BoardEnds } | null {
  const double = isDoubleTile(tile);
  if (!ends) {
    return {
      boardTile: { id: tile.id, a: tile.a, b: tile.b, isDouble: double },
      nextEnds: { left: tile.a, right: tile.b },
    };
  }

  if (side === "left") {
    if (tile.b === ends.left) {
      return {
        boardTile: { id: tile.id, a: tile.a, b: tile.b, isDouble: double },
        nextEnds: { left: tile.a, right: ends.right },
      };
    }
    if (tile.a === ends.left) {
      return {
        boardTile: { id: tile.id, a: tile.b, b: tile.a, isDouble: double },
        nextEnds: { left: tile.b, right: ends.right },
      };
    }
    return null;
  }

  if (tile.a === ends.right) {
    return {
      boardTile: { id: tile.id, a: tile.a, b: tile.b, isDouble: double },
      nextEnds: { left: ends.left, right: tile.b },
    };
  }
  if (tile.b === ends.right) {
    return {
      boardTile: { id: tile.id, a: tile.b, b: tile.a, isDouble: double },
      nextEnds: { left: ends.left, right: tile.a },
    };
  }
  return null;
}

export function findOpeningPlayer(hands: readonly [DominoTile[], DominoTile[]]): 0 | 1 {
  let bestPlayer: 0 | 1 = 0;
  let bestDouble = -1;
  let bestTotal = -1;

  for (const player of [0, 1] as const) {
    for (const tile of hands[player]) {
      if (isDoubleTile(tile) && tile.a > bestDouble) {
        bestDouble = tile.a;
        bestPlayer = player;
      }
      const total = tilePips(tile);
      if (bestDouble === -1 && total > bestTotal) {
        bestTotal = total;
        bestPlayer = player;
      }
    }
  }
  return bestPlayer;
}

export function chooseComputerMove(
  hand: DominoTile[],
  ends: BoardEnds | null,
): { tile: DominoTile; side: BoardSide } | null {
  let best: { tile: DominoTile; side: BoardSide; score: number } | null = null;

  for (const tile of hand) {
    const sides = getPlayableSides(tile, ends);
    for (const side of sides) {
      const placed = placeTile(tile, side, ends);
      if (!placed) continue;

      const remaining = hand.filter((candidate) => candidate.id !== tile.id);
      const futureMoves = remaining.filter(
        (candidate) => getPlayableSides(candidate, placed.nextEnds).length > 0,
      ).length;
      const pipPressure = tilePips(tile);
      const doubleBonus = isDoubleTile(tile) ? 3 : 0;
      const flexibilityBonus = sides.length > 1 ? 1 : 0;

      // Shed high-value tiles, but avoid leaving the computer with a dead hand.
      const score = pipPressure * 1.4 + doubleBonus + futureMoves * 2 + flexibilityBonus;
      if (!best || score > best.score) {
        best = { tile, side, score };
      }
    }
  }

  return best ? { tile: best.tile, side: best.side } : null;
}
