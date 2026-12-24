import { useEffect, useRef, useState } from "react";
import { playSound } from "../../lib/game-audio";
import { useResultSound } from "../../hooks/use-game-sound";
import {
  gradeWord,
  normalizeWord,
  wordsForLength,
  isWordValid,
  keyboardMarks,
  type WordLength,
} from "../../lib/game-rules";
import type { Mode } from "../types";
export function WordGame({ mode, length = 6 }: { mode: Mode; length?: WordLength }) {
  const [answer, setAnswer] = useState(""),
    [secret, setSecret] = useState(""),
    [rows, setRows] = useState<string[]>([]),
    [input, setInput] = useState(""),
    [message, setMessage] = useState(""),
    inputRef = useRef<HTMLInputElement>(null);
  const label = length === 5 ? "٥" : "٦";
  const marks = keyboardMarks(rows, answer);
  const won = rows.some((w) => normalizeWord(w) === normalizeWord(answer)),
    over = won || rows.length >= 6;
  useResultSound(over, !won);
  useEffect(() => {
    if (mode === "computer") {
      const words = wordsForLength(length);
      setAnswer(words[Math.floor(Math.random() * words.length)] ?? "");
    }
  }, [mode, length]);
  useEffect(() => {
    if (answer) inputRef.current?.focus();
  }, [answer]);
  function submit() {
    if (over || !answer) return;
    const w = normalizeWord(input);
    if (!isWordValid(w, length)) {
      playSound("error");
      setMessage(`اكتب كلمة عربية من ${label} أحرف، دون مسافات.`);
      return;
    }
    if (rows.includes(w)) {
      playSound("error");
      setMessage("جرّب كلمة أخرى، هذه الكلمة سبق استخدامها.");
      return;
    }
    setRows((r) => [...r, w]);
    if (w !== normalizeWord(answer) && rows.length < 5) playSound("guess");
    setInput("");
    setMessage("");
  }
  if (!answer)
    return (
      <form
        className="secret-panel"
        onSubmit={(e) => {
          e.preventDefault();
          const w = normalizeWord(secret);
          if (isWordValid(w, length)) {
            setAnswer(w);
            setSecret("");
            setMessage("");
            playSound("start");
          } else { playSound("error"); setMessage(`الكلمة يجب أن تتكون من ${label} أحرف عربية.`); }
        }}
      >
        <span className="big-emoji">🤫</span>
        <h3>اللاعب الأول يختار الكلمة</h3>
        <p>اكتب كلمة من {label} أحرف، ثم مرّر الجهاز للاعب الثاني.</p>
        <input
          type="password"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          aria-label="الكلمة السرية"
          value={secret}
          onChange={(e) => setSecret(e.target.value)}
          maxLength={12}
        />
        <button className="primary-button" type="submit">
          إخفاء الكلمة وابدأ
        </button>
        <p role="status">{message}</p>
      </form>
    );
  return (
    <div className="word-game">
      <div className="game-status" role="status">
        {over
          ? won
            ? "🎉 أحسنت! خمّنت الكلمة."
            : `انتهت المحاولات! الكلمة: ${answer}`
          : mode === "computer"
            ? "خمن الكلمة · أنت تلعب بمفردك"
            : "خمن كلمة صديقك"}
        <small>
          {label} أحرف · {rows.length} / ٦ محاولات
        </small>
      </div>
      <div className="word-grid">
        {Array.from({ length: 6 }, (_, r) => (
          <div
            className="word-row"
            style={{ gridTemplateColumns: `repeat(${length}, 1fr)` }}
            key={r}
          >
            {Array.from({ length }, (_, c) => {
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
            ref={inputRef}
            type="text"
            inputMode="text"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="done"
            placeholder={`اكتب كلمة من ${label} أحرف`}
            value={input}
            maxLength={12}
            onChange={(e) => { setInput(normalizeWord(e.target.value).slice(0, length)); playSound("key"); }}
          />
          <button className="primary-button" type="submit">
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
                className={marks[c] ?? ""}
                onClick={() => {
                  playSound("key");
                  setInput((v) => (v.length < length ? v + c : v));
                  inputRef.current?.focus();
                }}
              >
                {c}
              </button>
            ))}
          <button
            aria-label="حذف حرف"
            onClick={() => {
              playSound("key");
              setInput((v) => v.slice(0, -1));
              inputRef.current?.focus();
            }}
          >
            ⌫
          </button>
        </div>
      )}
    </div>
  );
}
