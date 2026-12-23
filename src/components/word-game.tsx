import { useEffect, useState } from "react";
import { WORDS, gradeWord, normalizeWord } from "../lib/game-rules";
export type Mode = "computer" | "local";
export function WordGame({ mode }: { mode: Mode }) {
  const [answer, setAnswer] = useState(""),
    [secret, setSecret] = useState(""),
    [rows, setRows] = useState<string[]>([]),
    [input, setInput] = useState(""),
    [message, setMessage] = useState(""),
    [turn, setTurn] = useState(0);
  const won = rows.some((w) => normalizeWord(w) === normalizeWord(answer)),
    over = won || rows.length >= 6;
  useEffect(() => {
    if (mode === "computer") setAnswer(WORDS[Math.floor(Math.random() * WORDS.length)] ?? "مكتبات");
  }, [mode]);
  useEffect(() => {
    if (mode !== "computer" || turn !== 1 || over || !answer) return;
    const timer = setTimeout(() => {
      const candidates = WORDS.filter((w) =>
        rows.every((g) => JSON.stringify(gradeWord(g, w)) === JSON.stringify(gradeWord(g, answer))),
      );
      const guess = candidates[Math.floor(Math.random() * candidates.length)] ?? answer;
      setRows((r) => [...r, guess]);
      setTurn(0);
      setMessage("الآن دورك!");
    }, 1100);
    return () => clearTimeout(timer);
  }, [turn, mode, over, answer, rows]);
  function submit() {
    const w = normalizeWord(input);
    if (!/^[ء-ي]{6}$/.test(w)) {
      setMessage("اكتب كلمة عربية من ٦ أحرف، دون مسافات.");
      return;
    }
    if (rows.includes(w)) {
      setMessage("جرّب كلمة أخرى، هذه الكلمة سبق استخدامها.");
      return;
    }
    setRows((r) => [...r, w]);
    setInput("");
    setTurn(1 - turn);
    setMessage("");
  }
  if (!answer)
    return (
      <div className="secret-panel">
        <span className="big-emoji">🤫</span>
        <h3>اللاعب الأول يختار الكلمة</h3>
        <p>اكتب كلمة من ٦ أحرف، ثم مرّر الجهاز للاعب الثاني.</p>
        <input
          type="password"
          aria-label="الكلمة السرية"
          value={secret}
          onChange={(e) => setSecret(e.target.value)}
          maxLength={12}
        />
        <button
          className="primary-button"
          onClick={() => {
            const w = normalizeWord(secret);
            if (/^[ء-ي]{6}$/.test(w)) setAnswer(w);
            else setMessage("الكلمة يجب أن تتكون من ٦ أحرف عربية.");
          }}
        >
          إخفاء الكلمة وابدأ
        </button>
        <p role="status">{message}</p>
      </div>
    );
  return (
    <div className="word-game">
      <div className="game-status" role="status">
        {over
          ? won
            ? mode === "local"
              ? "🎉 أحسنت! خمّنت كلمة صديقك."
              : `🎉 ${turn === 1 ? "أنت" : "الكمبيوتر"} خمّن الكلمة!`
            : `انتهت المحاولات! الكلمة: ${answer}`
          : mode === "computer"
            ? turn === 0
              ? "دورك · خمن الكلمة"
              : "الكمبيوتر يفكر…"
            : "خمن كلمة صديقك"}
        <small>٦ أحرف · ٦ محاولات</small>
      </div>
      <div className="word-grid">
        {Array.from({ length: 6 }, (_, r) => (
          <div className="word-row" key={r}>
            {Array.from({ length: 6 }, (_, c) => {
              const w = rows[r];
              return (
                <span className={`letter ${w ? gradeWord(w, answer)[c] : ""}`} key={c}>
                  {w?.[c] ?? (r === rows.length ? input[c] : "")}
                </span>
              );
            })}
          </div>
        ))}
      </div>
      <div className="word-legend">
        <span>
          <i className="correct" />
          حرف ومكان صحيح
        </span>
        <span>
          <i className="present" />
          حرف صحيح بمكان آخر
        </span>
        <span>
          <i className="absent" />
          غير موجود
        </span>
      </div>
      {!over && (
        <form
          className="word-form"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <input
            aria-label="تخمين الكلمة"
            placeholder="اكتب كلمة من ٦ أحرف"
            value={input}
            maxLength={12}
            disabled={mode === "computer" && turn === 1}
            onChange={(e) => setInput(e.target.value)}
          />
          <button className="primary-button" disabled={mode === "computer" && turn === 1}>
            تحقق ↵
          </button>
        </form>
      )}
      <p className="feedback" role="status">
        {message}
      </p>
      {!over && (
        <div className="arabic-keys">
          {[..."ضصثقفغعهخحجدشسيبلاتنمكطئءؤرلاىةوزظ"]
            .filter((c, i, a) => a.indexOf(c) === i)
            .map((c) => (
              <button
                key={c}
                disabled={mode === "computer" && turn === 1}
                onClick={() => setInput((v) => (v.length < 6 ? v + c : v))}
              >
                {c}
              </button>
            ))}
          <button onClick={() => setInput((v) => v.slice(0, -1))}>⌫</button>
        </div>
      )}
    </div>
  );
}
