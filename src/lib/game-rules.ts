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
export const POCKETS = [
  { x: 22, y: 22 },
  { x: 350, y: 18 },
  { x: 678, y: 22 },
  { x: 22, y: 378 },
  { x: 350, y: 382 },
  { x: 678, y: 378 },
];
export function physicsStep(balls: Ball[]) {
  for (const b of balls) {
    if (!b.active) continue;
    b.x += b.vx;
    b.y += b.vy;
    b.vx *= 0.987;
    b.vy *= 0.987;
    if (Math.hypot(b.vx, b.vy) < 0.08) {
      b.vx = 0;
      b.vy = 0;
    }
    if (POCKETS.some((p) => Math.hypot(b.x - p.x, b.y - p.y) < 23)) {
      b.active = false;
      continue;
    }
    if (b.x < 30 || b.x > 670) {
      b.x = Math.max(30, Math.min(670, b.x));
      b.vx *= -0.9;
    }
    if (b.y < 30 || b.y > 370) {
      b.y = Math.max(30, Math.min(370, b.y));
      b.vy *= -0.9;
    }
  }
  for (let i = 0; i < balls.length; i++)
    for (let j = i + 1; j < balls.length; j++) {
      const a = balls[i],
        b = balls[j];
      if (!a || !b || !a.active || !b.active) continue;
      const dx = b.x - a.x,
        dy = b.y - a.y,
        d = Math.hypot(dx, dy);
      if (d > 0 && d < 22) {
        const nx = dx / d,
          ny = dy / d,
          over = (22 - d) / 2;
        a.x -= nx * over;
        a.y -= ny * over;
        b.x += nx * over;
        b.y += ny * over;
        const v = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        if (v > 0) {
          a.vx -= v * nx;
          a.vy -= v * ny;
          b.vx += v * nx;
          b.vy += v * ny;
        }
      }
    }
  return balls;
}
export function initialBalls(): Ball[] {
  return [
    { id: 0, x: 180, y: 200, vx: 0, vy: 0, active: true },
    ...Array.from({ length: 7 }, (_, i) => ({
      id: i + 1,
      x: 440 + Math.floor(i / 3) * 24,
      y: 170 + (i % 3) * 25,
      vx: 0,
      vy: 0,
      active: true,
    })),
  ];
}

export function poolGuide(balls: Ball[], target: { x: number; y: number }) {
  const cue = balls.find((b) => b.id === 0 && b.active);
  if (!cue) return null;
  const dx = target.x - cue.x,
    dy = target.y - cue.y,
    distance = Math.hypot(dx, dy);
  if (distance < 1) return null;
  const ux = dx / distance,
    uy = dy / distance;
  const tx = ux > 0 ? (670 - cue.x) / ux : ux < 0 ? (30 - cue.x) / ux : Infinity;
  const ty = uy > 0 ? (370 - cue.y) / uy : uy < 0 ? (30 - cue.y) / uy : Infinity;
  let travel = Math.max(0, Math.min(tx, ty));
  let hit: Ball | undefined;
  for (const ball of balls) {
    if (!ball.active || ball.id === 0) continue;
    const bx = ball.x - cue.x,
      by = ball.y - cue.y;
    const along = bx * ux + by * uy,
      lateral = bx * uy - by * ux;
    if (along <= 0 || Math.abs(lateral) > 22) continue;
    const contact = along - Math.sqrt(22 * 22 - lateral * lateral);
    if (contact >= 0 && contact < travel) {
      travel = contact;
      hit = ball;
    }
  }
  const end = { x: cue.x + ux * travel, y: cue.y + uy * travel };
  const nx = hit ? (hit.x - end.x) / 22 : 0,
    ny = hit ? (hit.y - end.y) / 22 : 0;
  return { end, hit, objectEnd: hit ? { x: hit.x + nx * 90, y: hit.y + ny * 90 } : null };
}
