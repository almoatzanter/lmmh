import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { playSound } from "../../lib/game-audio";
import { useResultSound } from "../../hooks/use-game-sound";
import {
  gradeWord,
  normalizeWord,
  wordsForLength,
  isWordValid,
  keyboardMarks,
  type WordLength,
} from "./rules";
import type { Mode } from "../types";

const MAX_ATTEMPTS = 6;

const KEYBOARD_ROWS = [
  ["ض", "ص", "ث", "ق", "ف", "غ", "ع", "ه", "خ", "ح", "ج", "د"],
  ["ش", "س", "ي", "ب", "ل", "ا", "ت", "ن", "م", "ك", "ط"],
  ["ئ", "ء", "ؤ", "ر", "ى", "ة", "و", "ز", "ظ"],
] as const;

const MARK_LABELS: Record<string, string> = {
  correct: "حرف صحيح في مكانه",
  present: "حرف موجود في مكان آخر",
  absent: "حرف غير موجود",
};

export function WordGame({ mode, length = 6 }: { mode: Mode; length?: WordLength }) {
  const [answer, setAnswer] = useState("");
  const [secret, setSecret] = useState("");
  const [showSecret, setShowSecret] = useState(false);
  const [rows, setRows] = useState<string[]>([]);
  const [input, setInput] = useState("");
  const [message, setMessage] = useState("");
  const [shakeRow, setShakeRow] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const label = length === 5 ? "٥" : "٦";

  // إعادة ضبط الحالة بالكامل عند تغيير النمط أو عدد الأحرف
  useEffect(() => {
    setRows([]);
    setInput("");
    setMessage("");
    setSecret("");
    setShowSecret(false);
    setShakeRow(null);

    if (mode === "computer") {
      const words = wordsForLength(length);
      setAnswer(words[Math.floor(Math.random() * words.length)] ?? "");
    } else {
      setAnswer("");
    }
  }, [mode, length]);

  useEffect(() => {
    if (answer) inputRef.current?.focus();
  }, [answer]);

  // تخزين نتائج التقييم وعلامات لوحة المفاتيح لتقليل الحسابات
  const gradedRows = useMemo(
    () => rows.map((word) => gradeWord(word, answer)),
    [rows, answer]
  );

  const marks = useMemo(() => keyboardMarks(rows, answer), [rows, answer]);

  const normalizedAnswer = useMemo(() => normalizeWord(answer), [answer]);
  const won = useMemo(
    () => Boolean(normalizedAnswer) && rows.some((w) => normalizeWord(w) === normalizedAnswer),
    [rows, normalizedAnswer]
  );
  const over = won || rows.length >= MAX_ATTEMPTS;

  useResultSound(over, !won);

  const triggerShake = useCallback((rowIndex: number) => {
    setShakeRow(rowIndex);
    window.setTimeout(() => {
      setShakeRow((current) => (current === rowIndex ? null : current));
    }, 400);
  }, []);

  const submit = useCallback(() => {
    if (over || !answer) return;
    const w = normalizeWord(input);

    if (!isWordValid(w, length)) {
      playSound("error");
      setMessage(`اكتب كلمة عربية من ${label} أحرف، دون مسافات.`);
      triggerShake(rows.length);
      return;
    }

    if (rows.some((r) => normalizeWord(r) === w)) {
      playSound("error");
      setMessage("جرّب كلمة أخرى، هذه الكلمة سبق استخدامها.");
      triggerShake(rows.length);
      return;
    }

    setRows((r) => [...r, w]);
    if (w !== normalizedAnswer && rows.length < MAX_ATTEMPTS - 1) {
      playSound("guess");
    }
    setInput("");
    setMessage("");
  }, [over, answer, input, length, label, rows, normalizedAnswer, triggerShake]);

  // دعم اختصارات لوحة المفاتيح الفعلية عندما لا يكون التركيز داخل حقل نصي
  useEffect(() => {
    if (!answer || over) return;

    function handleKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) {
        return;
      }

      if (e.key === "Enter") {
        e.preventDefault();
        submit();
      } else if (e.key === "Backspace") {
        e.preventDefault();
        playSound("key");
        setInput((v) => v.slice(0, -1));
      } else if (/^[\u0621-\u064A]$/.test(e.key)) {
        e.preventDefault();
        const ch = normalizeWord(e.key);
        if (ch) {
          playSound("key");
          setInput((v) => (v.length < length ? v + ch : v));
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [answer, over, length, submit]);

  if (!answer) {
    return (
      <form
        className="secret-panel"
        onSubmit={(e) => {
          e.preventDefault();
          const w = normalizeWord(secret);
          if (isWordValid(w, length)) {
            setAnswer(w);
            setSecret("");
            setShowSecret(false);
            setMessage("");
            playSound("start");
          } else {
            playSound("error");
            setMessage(`الكلمة يجب أن تتكون من ${label} أحرف عربية.`);
          }
        }}
      >
        <span className="big-emoji" aria-hidden="true">
          🤫
        </span>
        <h3>اللاعب الأول يختار الكلمة</h3>
        <p>اكتب كلمة من {label} أحرف، ثم مرّر الجهاز للاعب الثاني.</p>
        <div className="secret-input-wrap">
          <input
            type={showSecret ? "text" : "password"}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            aria-label="الكلمة السرية"
            placeholder={`كلمة من ${label} أحرف`}
            value={secret}
            onChange={(e) => setSecret(e.target.value)}
            maxLength={12}
          />
          <button
            type="button"
            className="secret-toggle"
            aria-label={showSecret ? "إخفاء الكلمة" : "إظهار الكلمة"}
            aria-pressed={showSecret}
            onClick={() => setShowSecret((prev) => !prev)}
          >
            {showSecret ? "إخفاء" : "إظهار"}
          </button>
        </div>
        <button className="primary-button" type="submit">
          إخفاء الكلمة وابدأ
        </button>
        <p role="status" aria-live="polite">
          {message}
        </p>
      </form>
    );
  }

  return (
    <div
      className="word-game"
      style={{ "--word-length": length } as CSSProperties}
    >
      <div className="game-status" role="status" aria-live="polite">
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

      <div className="word-grid" role="grid" aria-label="شبكة تخمين الكلمة">
        {Array.from({ length: MAX_ATTEMPTS }, (_, r) => {
          const w = rows[r];
          const rowGrades = gradedRows[r];
          const isCurrent = r === rows.length && !over;

          return (
            <div
              className={`word-row ${shakeRow === r ? "is-shaking" : ""}`}
              role="row"
              key={r}
            >
              {Array.from({ length }, (_, c) => {
                const char = w?.[c] ?? (isCurrent ? input[c] ?? "" : "");
                const status = rowGrades?.[c] ?? "";
                const ariaLabel = char
                  ? `${char}${status ? ` - ${MARK_LABELS[status] ?? ""}` : ""}`
                  : "خانة فارغة";

                return (
                  <span
                    role="gridcell"
                    aria-label={ariaLabel}
                    className={`letter ${status} ${w ? "is-revealed" : char ? "is-filled" : ""}`}
                    style={
                      w
                        ? ({ "--reveal-delay": `${c * 75}ms` } as CSSProperties)
                        : undefined
                    }
                    key={c}
                  >
                    {char}
                  </span>
                );
              })}
            </div>
          );
        })}
      </div>

      <div className="word-legend" aria-label="دليل الألوان">
        <span>
          <i className="correct" aria-hidden="true" />
          حرف ومكان صحيح
        </span>
        <span>
          <i className="present" aria-hidden="true" />
          حرف صحيح بمكان آخر
        </span>
        <span>
          <i className="absent" aria-hidden="true" />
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
            onChange={(e) => {
              setInput(normalizeWord(e.target.value).slice(0, length));
              playSound("key");
            }}
          />
          <button className="primary-button" type="submit">
            تحقق ↵
          </button>
        </form>
      )}

      <p className="feedback" role="status" aria-live="polite">
        {message}
      </p>

      {!over && (
        <div className="arabic-keys" role="group" aria-label="لوحة المفاتيح العربية">
          {KEYBOARD_ROWS.map((row, rowIndex) => (
            <div className="arabic-key-row" key={rowIndex}>
              {rowIndex === 2 && (
                <button
                  type="button"
                  className="key-action submit"
                  aria-label="إرسال التخمين"
                  onClick={() => {
                    submit();
                    inputRef.current?.focus();
                  }}
                >
                  ↵
                </button>
              )}

              {row.map((c) => {
                const status = marks[c] ?? "";
                return (
                  <button
                    type="button"
                    key={c}
                    className={status}
                    aria-label={
                      status ? `${c} - ${MARK_LABELS[status] ?? ""}` : c
                    }
                    onClick={() => {
                      playSound("key");
                      setInput((v) => (v.length < length ? v + c : v));
                      inputRef.current?.focus();
                    }}
                  >
                    {c}
                  </button>
                );
              })}

              {rowIndex === 2 && (
                <button
                  type="button"
                  className="key-action"
                  aria-label="حذف حرف"
                  onClick={() => {
                    playSound("key");
                    setInput((v) => v.slice(0, -1));
                    inputRef.current?.focus();
                  }}
                >
                  ⌫
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
