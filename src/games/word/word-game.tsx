import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { playSound } from "../../lib/game-audio";
import { useResultSound } from "../../hooks/use-game-sound";
import {
  gradeWord,
  normalizeWord,
  isWordValid,
  keyboardMarks,
  type WordLength,
} from "./rules";
import type { Mode } from "../types";
import { DIFFICULTY_LABELS, dailyWord, wordsForDifficulty, nextHint, roundScore, recordWordResult, shareWordResult, readWordStore, writeWordStore, emptyStore, type WordStore, type Difficulty } from "./challenge";

export function WordGame({ mode, length = 6 }: { mode: Mode; length?: WordLength }) {
  const [difficulty, setDifficulty] = useState<Difficulty>("easy");
  const [daily, setDaily] = useState(false);
  const [session, setSession] = useState(0);
  return <div className="word-experience">
    <div className="word-intro"><span className="word-eyebrow">تحدّ عقلك · كلمة وراء كلمة</span><h2>كل حرف يقرّبك</h2><p>ست محاولات لاكتشاف الكلمة. اختر تحدّيك وابدأ.</p></div>
    {mode === "computer" && <div className="word-options">
      <div role="group" aria-label="نوع التحدي">{[false, true].map(value => <button key={String(value)} aria-pressed={daily === value} onClick={() => { setDaily(value); setSession(s => s + 1); }}>{value ? "تحدي اليوم" : "لعب حر"}</button>)}</div>
      {!daily && <div role="group" aria-label="مستوى الصعوبة">{(["easy", "medium", "hard"] as const).map(value => <button key={value} aria-pressed={difficulty === value} onClick={() => { setDifficulty(value); setSession(s => s + 1); }}>{DIFFICULTY_LABELS[value]}</button>)}</div>}
      {daily && <p>كلمة مشتركة حسب التاريخ العالمي وعدد الأحرف · محاولة يومية واحدة، ويمكن متابعة الجولة بعد العودة.</p>}
    </div>}
    <WordSession key={`${mode}-${length}-${session}`} mode={mode} length={length} difficulty={daily ? "medium" : difficulty} daily={daily && mode === "computer"} onFreePlay={() => { setDaily(false); setSession(s => s + 1); }} />
  </div>;
}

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

function WordSession({ mode, length, difficulty, daily, onFreePlay }: { mode: Mode; length: WordLength; difficulty: Difficulty; daily: boolean; onFreePlay: () => void }) {
  const [answer, setAnswer] = useState("");
  const [secret, setSecret] = useState("");
  const [showSecret, setShowSecret] = useState(false);
  const [rows, setRows] = useState<string[]>([]);
  const [input, setInput] = useState("");
  const [message, setMessage] = useState("");
  const [shakeRow, setShakeRow] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Keep the active word-game field reachable when the phone's native keyboard opens.
  useEffect(() => {
    const screen = inputRef.current?.closest<HTMLElement>(".game-screen");
    if (!screen) return;

    const viewport = window.visualViewport;
    let frame = 0;
    const syncViewport = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (viewport) {
          screen.style.setProperty("--word-visual-height", `${viewport.height}px`);
          screen.style.setProperty("--word-visual-top", `${viewport.offsetTop}px`);
        }
        const active = document.activeElement;
        if (active instanceof HTMLElement && screen.contains(active) &&
            (active.tagName === "INPUT" || active.tagName === "TEXTAREA")) {
          const visibleBottom = (viewport?.offsetTop ?? 0) + (viewport?.height ?? window.innerHeight);
          const rect = active.getBoundingClientRect();
          if (rect.bottom > visibleBottom - 18) {
            screen.scrollBy({ top: rect.bottom - visibleBottom + 28, behavior: "smooth" });
          } else if (rect.top < (viewport?.offsetTop ?? 0) + 12) {
            screen.scrollBy({ top: rect.top - (viewport?.offsetTop ?? 0) - 18, behavior: "smooth" });
          }
        }
      });
    };

    viewport?.addEventListener("resize", syncViewport);
    viewport?.addEventListener("scroll", syncViewport);
    window.addEventListener("resize", syncViewport);
    screen.addEventListener("focusin", syncViewport);
    syncViewport();
    return () => {
      cancelAnimationFrame(frame);
      viewport?.removeEventListener("resize", syncViewport);
      viewport?.removeEventListener("scroll", syncViewport);
      window.removeEventListener("resize", syncViewport);
      screen.removeEventListener("focusin", syncViewport);
      screen.style.removeProperty("--word-visual-height");
      screen.style.removeProperty("--word-visual-top");
    };
  }, []);

  const [hintUsed, setHintUsed] = useState(false);
  const [hintText, setHintText] = useState("");
  const [score, setScore] = useState(0);
  const [statsVisible, setStatsVisible] = useState(false);
  const [store, setStore] = useState<WordStore>(emptyStore);
  const [storageWarning, setStorageWarning] = useState(false);
  const [dailyKey, setDailyKey] = useState("");
  const startedAt = useRef(0);
  const recorded = useRef(false);
  const ready = useRef(false);
  const storeRef = useRef<WordStore>(emptyStore());
  const label = length === 5 ? "٥" : "٦";

  // إعادة ضبط الحالة بالكامل عند تغيير النمط أو عدد الأحرف
  useEffect(() => {
    setRows([]);
    setInput("");
    setMessage("");
    setSecret("");
    setShowSecret(false);
    setShakeRow(null);

    const saved = readWordStore();
    setStore(saved);
    storeRef.current = saved;
    startedAt.current = Date.now();
    const date = new Date().toISOString().slice(0, 10);
    const key = `${date}-${length}`;
    setDailyKey(key);
    if (mode === "computer") {
      const words = wordsForDifficulty(length, difficulty);
      setAnswer(daily ? dailyWord(date, length) : words[Math.floor(Math.random() * words.length)] ?? "");
      const round = daily ? saved.daily[key] : undefined;
      if (round) {
        setRows(round.rows); setHintUsed(round.hint); setHintText(typeof round.hintText === "string" ? round.hintText : ""); setScore(round.score);
        startedAt.current = round.startedAt; recorded.current = round.completed;
      }
    } else {
      setAnswer("");
    }
    ready.current = true;
  }, [mode, length, difficulty, daily]);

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

  useEffect(() => {
    if (!ready.current || !answer) return;
    let updated = storeRef.current;
    let earned = score;
    if (over && !recorded.current) {
      earned = roundScore(won, rows.length, difficulty, Number(hintUsed), (Date.now() - startedAt.current) / 1000);
      updated = { ...updated, stats: recordWordResult(updated.stats, won, rows.length, earned) };
      recorded.current = true;
      setScore(earned);
    }
    if (daily) updated = { ...updated, daily: { ...updated.daily, [dailyKey]: { rows, hint: hintUsed, hintText, startedAt: startedAt.current, completed: over, score: earned } } };
    if (daily || over) {
      setStorageWarning(!writeWordStore(updated));
      storeRef.current = updated;
      setStore(updated);
    }
  }, [answer, rows, hintUsed, over, won, difficulty, daily, dailyKey, score, hintText]);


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
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "BUTTON")) {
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

      <div className="word-round-tools">
        <span>{daily ? "تحدي اليوم" : mode === "local" ? "كلمة صديق" : DIFFICULTY_LABELS[difficulty]} · {label} أحرف</span>
        <button type="button" onClick={() => setStatsVisible(v => !v)} aria-expanded={statsVisible}>إحصائياتي</button>
        {!over && <button type="button" disabled={hintUsed || !nextHint(answer, rows)} onClick={() => {
          const revealed = nextHint(answer, rows);
          if (!revealed || hintUsed) return;
          setHintUsed(true); setHintText(`الحرف رقم ${revealed.index + 1} هو «${revealed.letter}»`); playSound("key");
        }}>تلميح −١٠٠ نقطة</button>}
      </div>
      {hintUsed && <p className="word-hint" role="status">{hintText || "استخدمت تلميح الجولة قبل العودة."} · تلميح واحد لكل جولة</p>}
      {storageWarning && <p className="word-hint">الحفظ غير متاح على هذا الجهاز؛ يمكنك مواصلة اللعب، لكن التقدم لن يبقى بعد الإغلاق.</p>}
      {(statsVisible || over) && <section className="word-statistics" aria-label="إحصائيات تخمين الكلمات">
        <div className="word-stat-numbers">{[["جولات", store.stats.played], ["نسبة الفوز", `${store.stats.played ? Math.round(store.stats.wins / store.stats.played * 100) : 0}%`], ["السلسلة الحالية", store.stats.streak], ["أطول سلسلة", store.stats.bestStreak], ["أفضل نتيجة", store.stats.bestScore]].map(([title, value]) => <div key={title}><strong>{value}</strong><small>{title}</small></div>)}</div>
        <h3>توزيع محاولات الفوز</h3><div className="word-distribution">{store.stats.distribution.map((count, i) => <div key={i}><span>{i + 1}</span><div><span style={{ width: `${count ? Math.max(8, count / Math.max(1, ...store.stats.distribution) * 100) : 0}%` }} /></div><b>{count}</b></div>)}</div>
        <small>محفوظة على هذا الجهاز فقط · السلسلة هي جولات الفوز المتتالية</small>
      </section>}
      {over && <section className="word-result" aria-label="نتيجة الجولة"><h3>{won ? "كلمة واحدة… وانتصار جديد!" : "كل محاولة تعلّمك شيئاً"}</h3><strong>{score} <small>نقطة</small></strong><p>النقاط حسب المحاولات والصعوبة والوقت؛ التلميح يقللها.</p>
        <button type="button" className="primary-button" onClick={async () => {
          const text = shareWordResult(rows, answer, won, daily ? `تحدي ${dailyKey.slice(0, 10)}` : "تخمين الكلمات", score);
          try { await navigator.clipboard.writeText(text); setMessage("تم نسخ النتيجة دون كشف الكلمة."); }
          catch { setMessage("النسخ غير متاح؛ حدّد النتيجة أدناه وانسخها يدوياً."); }
        }}>نسخ النتيجة</button>
        <details><summary>عرض نص المشاركة</summary><pre dir="auto">{shareWordResult(rows, answer, won, daily ? `تحدي ${dailyKey.slice(0, 10)}` : "تخمين الكلمات", score)}</pre></details>
        {daily && <button type="button" onClick={onFreePlay}>تابع بجولة حرة</button>}
      </section>}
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
