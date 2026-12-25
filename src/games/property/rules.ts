export function rent(price: number, level: number) {
  return Math.round(price * (0.2 + level * 0.18));
}
