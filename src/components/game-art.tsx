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
  if (game === "reflex") {
    return (
      <div className="game-art art-reflex" aria-hidden="true" style={{ background: "linear-gradient(135deg, #d8f5e5, #b7ebd0)", fontSize: "3.2rem" }}>
        ⚡
      </div>
    );
  }
    if (game === "racing") {
    return (
      <div className="game-art art-racing" aria-hidden="true" style={{ background: "linear-gradient(135deg, #fde8cc, #f9d09c)", fontSize: "3.2rem" }}>
        🏎️
      </div>
    );
  }
  if (game === "domino") {
    return (
      <div className="game-art art-domino" aria-hidden="true" style={{ background: "linear-gradient(135deg, #ebe5ff, #d4c8ff)", fontSize: "3.2rem" }}>
        🁣
      </div>
    );
  }
  return null;
}
