export type Mark = "correct" | "present" | "absent";
export const WORDS = [
  "مكتبات",
  "مدرسات",
  "طاولات",
  "سيارات",
  "طائرات",
  "برتقال",
  "فراشات",
  "مفاتيح",
  "ملاعبك",
  "مسافرة",
  "مغامرة",
  "مساعدة",
  "مواعيد",
  "تجاربك",
  "رسومات",
  "بنايات",
  "زيارات",
  "صداقات",
  "بطاقات",
  "مقالات",
  "حكايات",
  "وجباتك",
  "صواريخ",
  "قوارير",
  "مشاريع",
  "تلميذة",
].filter((w) => [...w].length === 6);
export type WordLength = 5 | 6;
const EXTRA_WORDS = [
  "مدرسة",
  "حديقة",
  "مدينة",
  "طبيعة",
  "جزيرة",
  "سفينة",
  "حقيبة",
  "نافذة",
  "مكتبة",
  "مزرعة",
  "نجوما",
  "ورودك",
  "سماءك",
  "سعادة",
  "صداقة",
  "مغامر",
  "رسالة",
  "عبارة",
  "لوحات",
  "اشجار",
  "ازهار",
  "احلام",
  "اقلام",
  "اوراق",
  "بحيرة",
  "مطرقة",
  "سحابة",
  "فاكهة",
  "ملابس",
  "تمثال",
  "متحفك",
  "منازل",
  "دراجة",
  "مهندس",
  "ملاعب",
  "مقاعد",
  "حدائق",
  "فنادق",
  "جواهر",
  "شواطئ",
  "ملاعبة",
  "مدارسنا",
  "مزارعك",
  "مدينتك",
  "حديقتك",
  "سفينتك",
  "حقيبتك",
  "نافذتك",
  "مكتبتك",
  "طبيعتك",
  "منازلك",
  "ملابسك",
  "دراجتك",
  "جواهرك",
  "كواكبك",
  "حدائقك",
  "كراسيك",
  "مقاعدك",
  "اشجارك",
  "ازهارك",
  "احلامك",
  "اقلامك",
  "اوراقك",
  "فواكهك",
  "معاركك",
  "ملاعبنا",
  "مزارعنا",
  "مدينتنا",
  "مدرستك",
  "مكتبتي",
  "مدرستي",
  "حديقتي",
  "سعادتي",
  "سفينتي",
  "جزيرتي",
  "حقيبتي",
  "مغامرتك",
  "مسابقة",
  "ملاحظة",
  "محادثة",
  "ممارسة",
  "مشاركة",
  "مقابلة",
  "مراقبة",
  "مراجعة",
  "مراسلة",
  "منافسة",
  "مساهمة",
  "مصادفة",
  "مكافاة",
];
export function wordsForLength(length: WordLength) {
  return [...new Set([...WORDS, ...EXTRA_WORDS].map(normalizeWord))].filter((w) =>
    isWordValid(w, length),
  );
}
export function isWordValid(word: string, length: WordLength) {
  return new RegExp(`^[ء-ي]{${length}}$`).test(normalizeWord(word));
}
export function keyboardMarks(rows: string[], answer: string) {
  const marks: Record<string, Mark> = {};
  const rank = { absent: 0, present: 1, correct: 2 };
  for (const row of rows) {
    const graded = gradeWord(row, answer);
    [...normalizeWord(row)].forEach((letter, i) => {
      const mark = graded[i];
      const old = marks[letter];
      if (mark && (!old || rank[mark] > rank[old])) marks[letter] = mark;
    });
  }
  return marks;
}
export function normalizeWord(w: string) {
  return w.replace(/[\u064B-\u065F\u0670ـ\s]/g, "").replace(/[أإآ]/g, "ا");
}
export function gradeWord(guess: string, answer: string): Mark[] {
  const g = [...normalizeWord(guess)],
    a = [...normalizeWord(answer)];
  const result: Mark[] = g.map((c, i) => (c === a[i] ? "correct" : "absent"));
  const remaining = a.filter((_, i) => result[i] !== "correct");
  g.forEach((c, i) => {
    if (result[i] === "correct") return;
    const j = remaining.indexOf(c);
    if (j >= 0) {
      result[i] = "present";
      remaining.splice(j, 1);
    }
  });
  return result;
}
export function ludoMove(position: number, dice: number) {
  if (position === -1) return dice === 6 ? 0 : -1;
  return position + dice <= 28 ? position + dice : position;
}
export function rent(price: number, level: number) {
  return Math.round(price * (0.2 + level * 0.18));
}
export function tankTrajectory(angle: number, power: number, player: number) {
  const points: { x: number; y: number }[] = [];
  const rad = (angle * Math.PI) / 180;
  for (let t = 0; t < 12; t += 0.045) {
    const x = (player === 0 ? 80 : 720) + (player === 0 ? 1 : -1) * Math.cos(rad) * power * 7 * t;
    const y = 310 - Math.sin(rad) * power * 7 * t + 70 * t * t;
    points.push({ x, y });
    if (y > 335 || x < 0 || x > 800) break;
  }
  return points;
}
export type Ball = { id: number; x: number; y: number; vx: number; vy: number; active: boolean };
export type BallGroup = "solids" | "stripes";
export type PoolState = {
  turn: 0 | 1;
  groups: [BallGroup | null, BallGroup | null];
  pocketed: number[];
  ballInHand: boolean;
  ballInHandBehindHeadString: boolean;
  foul: string | null;
  winner: 0 | 1 | null;
  winReason: string | null;
  breakShot: boolean;
};
export type ShotResult = { firstHit: number | null; pocketed: number[]; scratch: boolean; foulOnEight?: boolean };
export const TABLE = { left: 30, right: 670, top: 30, bottom: 370, headString: 220, footSpot: 500, radius: 10 };
export const POCKETS = [
  { x: 30, y: 30, radius: 25 }, { x: 350, y: 30, radius: 22 }, { x: 670, y: 30, radius: 25 },
  { x: 30, y: 370, radius: 25 }, { x: 350, y: 370, radius: 22 }, { x: 670, y: 370, radius: 25 },
];
export const isSolid = (id: number) => id >= 1 && id <= 7;
export const isStripe = (id: number) => id >= 9 && id <= 15;
export const groupForBall = (id: number): BallGroup | null => isSolid(id) ? "solids" : isStripe(id) ? "stripes" : null;
export const initialPoolState = (): PoolState => ({ turn: 0, groups: [null, null], pocketed: [], ballInHand: false, ballInHandBehindHeadString: false, foul: null, winner: null, winReason: null, breakShot: true });
export function initialBalls(): Ball[] {
  const r = TABLE.radius, rowGap = Math.sqrt(3) * r, balls: Ball[] = [{ id: 0, x: 150, y: 200, vx: 0, vy: 0, active: true }];
  // Apex points right. The 8 is in the middle slot of row three; opposite groups occupy both rear corners.
  const rows = [[1], [9, 2], [10, 8, 3], [4, 11, 5, 12], [6, 13, 14, 7, 15]];
  rows.forEach((row, ri) => row.forEach((id, ci) => balls.push({ id, x: TABLE.footSpot - ri * rowGap, y: 200 + (ci - ri / 2) * (2 * r), vx: 0, vy: 0, active: true })));
  return balls;
}
export function rackHasNoOverlaps(balls: Ball[], epsilon = 1e-6) {
  const objects = balls.filter(b => b.id > 0 && b.active);
  return objects.every((a, i) => objects.slice(i + 1).every(b => Math.hypot(a.x - b.x, a.y - b.y) >= 2 * TABLE.radius - epsilon));
}
export function remainingGroup(state: PoolState, player: 0 | 1) {
  const group = state.groups[player];
  if (!group) return [];
  return Array.from({ length: 7 }, (_, i) => group === "solids" ? i + 1 : i + 9).filter(id => !state.pocketed.includes(id));
}
export function validTargets(state: PoolState, player: 0 | 1, balls: Ball[]) {
  const group = state.groups[player], eightUnlocked = !!group && remainingGroup(state, player).length === 0;
  return balls.filter(b => b.active && b.id > 0 && (state.groups[0] === null ? b.id !== 8 : eightUnlocked ? b.id === 8 : groupForBall(b.id) === group));
}
export function evaluatePoolShot(state: PoolState, shot: ShotResult): PoolState {
  if (state.winner !== null) return state;
  const player = state.turn, opponent = (1 - player) as 0 | 1;
  const newlyPocketed = shot.pocketed.filter(id => id > 0 && !state.pocketed.includes(id));
  const next: PoolState = { ...state, groups: [...state.groups] as PoolState["groups"], pocketed: [...state.pocketed, ...newlyPocketed], foul: null, ballInHand: false, ballInHandBehindHeadString: false, breakShot: false };
  const group = next.groups[player], cleared = group !== null && remainingGroup({ ...next, pocketed: next.pocketed.filter(id => !newlyPocketed.includes(id)) }, player).length === 0;
  const eightPocketed = newlyPocketed.includes(8);
  const eightAttempt = shot.firstHit === 8 || eightPocketed || !!shot.foulOnEight;
  const eightLegal = !!group && cleared;
  if (eightPocketed) {
    if (shot.scratch || shot.foulOnEight || !eightLegal || shot.firstHit !== 8) {
      next.winner = opponent; next.winReason = !eightLegal ? "إدخال الكرة السوداء مبكراً" : "خطأ أثناء إدخال الكرة السوداء";
    } else {
      next.winner = player; next.winReason = "إدخال الكرة السوداء بشكل قانوني";
    }
    return next;
  }
  const firstGroup = shot.firstHit === null ? null : groupForBall(shot.firstHit);
  let foul: string | null = null;
  if (shot.scratch) foul = "خطأ: سقطت الكرة البيضاء";
  else if (shot.foulOnEight) foul = "خطأ أثناء محاولة إدخال الكرة السوداء";
  else if (shot.firstHit === null) foul = "خطأ: لم تلمس الكرة البيضاء أي كرة";
  else if (shot.firstHit === 8 && !eightLegal) foul = "خطأ: اصطدام مبكر بالكرة السوداء";
  else if (group && firstGroup && firstGroup !== group) foul = "خطأ: اصطدمت بكرة الخصم أولاً";
  else if (group && newlyPocketed.some(id => groupForBall(id) !== null && groupForBall(id) !== group) && !newlyPocketed.some(id => groupForBall(id) === group)) foul = "خطأ: أدخلت كرة الخصم دون إدخال كرة من مجموعتك";
  if (foul && eightAttempt && eightLegal) {
    next.winner = opponent; next.winReason = "خطأ أثناء محاولة إدخال الكرة السوداء"; return next;
  }
  if (foul) {
    next.turn = opponent; next.foul = foul; next.ballInHand = true;
    next.ballInHandBehindHeadString = state.breakShot && shot.scratch;
    return next;
  }
  if (!group && !state.breakShot) {
    const assign = newlyPocketed.map(groupForBall).find((g): g is BallGroup => g !== null);
    if (assign) { next.groups[player] = assign; next.groups[opponent] = assign === "solids" ? "stripes" : "solids"; }
  }
  const ownPocketed = newlyPocketed.some(id => groupForBall(id) === next.groups[player]);
  next.turn = ownPocketed ? player : opponent;
  return next;
}
export function placeCueBall(balls: Ball[], x: number, y: number, behindHeadString = false) {
  const cue = balls.find(b => b.id === 0); if (!cue) return false;
  const minX = behindHeadString ? TABLE.left + TABLE.radius : TABLE.left + TABLE.radius;
  const maxX = behindHeadString ? TABLE.headString - TABLE.radius : TABLE.right - TABLE.radius;
  const px = Math.max(minX, Math.min(maxX, x)), py = Math.max(TABLE.top + TABLE.radius, Math.min(TABLE.bottom - TABLE.radius, y));
  if (balls.some(b => b.id !== 0 && b.active && Math.hypot(b.x - px, b.y - py) < 2 * TABLE.radius + 0.5)) return false;
  Object.assign(cue, { x: px, y: py, vx: 0, vy: 0, active: true }); return true;
}
export function physicsStep(balls: Ball[], substeps = 8, onPocket?: (ball: Ball) => void) {
  const dt = 1 / Math.max(1, substeps), friction = Math.pow(0.987, dt), restitution = 0.91;
  for (let step = 0; step < substeps; step++) {
    for (const b of balls) {
      if (!b.active) continue;
      const ox = b.x, oy = b.y; b.x += b.vx * dt; b.y += b.vy * dt;
      // Pocket capture is continuous across each substep and uses a smaller mouth on side pockets.
      if (POCKETS.some(p => Math.hypot(b.x - p.x, b.y - p.y) < p.radius - 1)) { b.active = false; b.vx = b.vy = 0; onPocket?.(b); continue; }
      if (b.x < TABLE.left + TABLE.radius) { b.x = TABLE.left + TABLE.radius; b.vx = Math.abs(b.vx) * restitution; }
      if (b.x > TABLE.right - TABLE.radius) { b.x = TABLE.right - TABLE.radius; b.vx = -Math.abs(b.vx) * restitution; }
      if (b.y < TABLE.top + TABLE.radius) { b.y = TABLE.top + TABLE.radius; b.vy = Math.abs(b.vy) * restitution; }
      if (b.y > TABLE.bottom - TABLE.radius) { b.y = TABLE.bottom - TABLE.radius; b.vy = -Math.abs(b.vy) * restitution; }
      b.vx *= friction; b.vy *= friction;
      if (Math.hypot(b.vx, b.vy) < 0.035) b.vx = b.vy = 0;
      // If a fast ball crossed a pocket mouth during this substep, interpolate its path.
      if (POCKETS.some(p => { const dx=b.x-ox,dy=b.y-oy,l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((p.x-ox)*dx+(p.y-oy)*dy)/l)):0; return Math.hypot(ox+dx*t-p.x,oy+dy*t-p.y)<p.radius-2; })) { b.active=false; b.vx=b.vy=0; onPocket?.(b); }
    }
    for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) {
      const a = balls[i], b = balls[j]; if (!a?.active || !b?.active) continue;
      let dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy); const min=2*TABLE.radius;
      if (d >= min) continue; if (d < 1e-8) { dx=1;dy=0;d=1; }
      const nx=dx/d,ny=dy/d,overlap=min-d;
      a.x-=nx*overlap/2; a.y-=ny*overlap/2; b.x+=nx*overlap/2; b.y+=ny*overlap/2;
      const relative=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;
      if (relative>0) { const impulse=(1+0.97)*relative/2; a.vx-=impulse*nx; a.vy-=impulse*ny; b.vx+=impulse*nx; b.vy+=impulse*ny; }
    }
  }
  return balls;
}
export function poolGuide(balls: Ball[], target: { x: number; y: number }) {
  const cue=balls.find(b=>b.id===0&&b.active); if(!cue)return null;
  const dx=target.x-cue.x,dy=target.y-cue.y,distance=Math.hypot(dx,dy); if(distance<1)return null;
  const ux=dx/distance,uy=dy/distance; let travel=Infinity,hit:Ball|undefined;
  for(const b of balls){if(!b.active||b.id===0)continue;const bx=b.x-cue.x,by=b.y-cue.y,along=bx*ux+by*uy,lateral=bx*uy-by*ux;if(along<=0||Math.abs(lateral)>=2*TABLE.radius)continue;const contact=along-Math.sqrt((2*TABLE.radius)**2-lateral*lateral);if(contact>=0&&contact<travel){travel=contact;hit=b;}}
  const wallX=ux>0?(TABLE.right-TABLE.radius-cue.x)/ux:ux<0?(TABLE.left+TABLE.radius-cue.x)/ux:Infinity;
  const wallY=uy>0?(TABLE.bottom-TABLE.radius-cue.y)/uy:uy<0?(TABLE.top+TABLE.radius-cue.y)/uy:Infinity;
  travel=Math.min(travel,wallX,wallY); const end={x:cue.x+ux*travel,y:cue.y+uy*travel};
  if(!hit||travel>=Math.min(wallX,wallY))return{end,hit:undefined,objectEnd:null,ghost:null,deflection:null};
  const nx=(hit.x-end.x)/(2*TABLE.radius),ny=(hit.y-end.y)/(2*TABLE.radius);
  return{end,hit,objectEnd:{x:hit.x+nx*90,y:hit.y+ny*90},ghost:{x:hit.x-nx*2*TABLE.radius,y:hit.y-ny*2*TABLE.radius},deflection:{x:cue.x-uy*65,y:cue.y+ux*65}};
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
