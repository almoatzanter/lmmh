export function GameArt({ game }: { game: string }) {
  return (
    <div className={`game-art art-${game}`} aria-hidden="true">
      {game === "word" ? (
        <div className="art-letters">
          {["م", "غ", "ا", "م", "ر", "ة"].map((c, i) => (
            <span key={i}>{c}</span>
          ))}
        </div>
      ) : game === "property" ? (
        <>
          <div className="toy-house house-one">
            <i />
            <b>▥</b>
          </div>
          <div className="toy-house house-two">
            <i />
            <b>▥</b>
          </div>
          <div className="toy-coin">★</div>
          <span className="toy-dice">⚄</span>
        </>
      ) : game === "pool" ? (
        <>
          <div className="mini-pool">
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
            <b className="ball b8">8</b>
            <b className="ball b3">3</b>
            <b className="ball b1">1</b>
            <b className="ball b0" />
            <em />
          </div>
        </>
      ) : game === "ludo" ? (
        <>
          <div className="mini-ludo">
            <i />
            <i />
            <i />
            <i />
            <div>✦</div>
          </div>
          <span className="art-pawn pawn-one">♟</span>
          <span className="art-pawn pawn-two">♟</span>
          <span className="toy-dice">⚄</span>
        </>
      ) : (
        <>
          <div className="toy-tank">
            <div className="tank-turret" />
            <div className="tank-body" />
            <div className="tank-treads">● ● ●</div>
          </div>
          <span className="tank-star">✦</span>
          <span className="tank-smoke">☁</span>
        </>
      )}
    </div>
  );
}
