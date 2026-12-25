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
