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


export type TankAim = { angle: number; power: number; distance: number };

/** Search the actual projectile model for the closest landing point to the opponent. */
export function bestTankAim(player: 0 | 1): TankAim {
  const targetX = player === 0 ? 720 : 80;
  let best: TankAim = { angle: 45, power: 43, distance: Number.POSITIVE_INFINITY };

  for (let angle = 10; angle <= 80; angle += 1) {
    for (let power = 15; power <= 100; power += 1) {
      const path = tankTrajectory(angle, power, player);
      const landing = path[path.length - 1];
      if (!landing) continue;
      const distance = Math.hypot(landing.x - targetX, landing.y - 335);
      if (distance < best.distance) best = { angle, power, distance };
    }
  }
  return best;
}
