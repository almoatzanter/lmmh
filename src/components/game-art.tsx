import word from "../assets/word-clay.webp.asset.json";
import property from "../assets/property-clay.webp.asset.json";
import pool from "../assets/pool-clay.webp.asset.json";
import ludo from "../assets/ludo-clay.webp.asset.json";
import tanks from "../assets/tanks-clay.webp.asset.json";

const illustrations: Record<string, { url: string }> = { word, property, pool, ludo, tanks };
export const gameArtUrls = Object.values(illustrations).map((image) => image.url);

export function GameArt({ game }: { game: string }) {
  const image = illustrations[game];
  if (image) return (
    <div className={`game-art art-${game} illustrated-game`} aria-hidden="true">
      <img src={image.url} alt="" width={768} height={512} loading="lazy" />
    </div>
  );
  return null;
}
