import word from "../assets/word-clay.webp";
import property from "../assets/property-clay.webp";
import pool from "../assets/pool-clay.webp";
import ludo from "../assets/ludo-clay.webp";
import tanks from "../assets/tanks-clay.webp";

const illustrations: Record<string, string> = { word, property, pool, ludo, tanks };

export function GameArt({ game }: { game: string }) {
  const image = illustrations[game];
  if (!image) return null;
  return (
    <div className={`game-art illustrated-game art-${game}`} aria-hidden="true">
      <img src={image} alt="" width={900} height={600} loading="lazy" decoding="async" />
    </div>
  );
}
