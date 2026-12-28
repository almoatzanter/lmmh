import React, { useState, useRef, useEffect } from "react";
import { RotateCcw, Trophy, Zap, Timer } from "lucide-react";

type GameState = "idle" | "waiting" | "ready" | "too-early" | "result" | "finished";

const STORAGE_KEY = "lmmh_reflex_best_ms";
const TOTAL_ROUNDS = 3;

export default function ReflexGame() {
  const [gameState, setGameState] = useState<GameState>("idle");
  const [mode, setMode] = useState<"single" | "best3">("single");
  const [currentTime, setCurrentTime] = useState<number | null>(null);
  const [roundTimes, setRoundTimes] = useState<number[]>([]);
  const [bestTime, setBestTime] = useState<number | null>(null);

  const timeoutRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);

  // تحميل أفضل رقم محفوظ
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      const parsed = saved === null ? null : Number(saved);
      if (parsed !== null && Number.isFinite(parsed) && parsed > 0) {
        setBestTime(parsed);
      }
    } catch {
      // Storage can be unavailable in private browsing or restricted contexts.
    }
    return () => clearTimer();
  }, []);

  const clearTimer = () => {
    if (timeoutRef.current) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  };

  const saveBest = (ms: number) => {
    if (bestTime === null || ms < bestTime) {
      setBestTime(ms);
      try {
        localStorage.setItem(STORAGE_KEY, String(ms));
      } catch {
        // Keep the current session playable even when persistence is blocked.
      }
    }
  };

  const startRound = () => {
    clearTimer();
    setGameState("waiting");
    setCurrentTime(null);

    // انتظار عشوائي بين 1.2 و 3.5 ثانية
    const randomDelay = Math.floor(Math.random() * 2300) + 1200;
    timeoutRef.current = window.setTimeout(() => {
      startTimeRef.current = performance.now();
      setGameState("ready");
    }, randomDelay);
  };

  const startGame = (selectedMode = mode) => {
    setMode(selectedMode);
    setRoundTimes([]);
    startRound();
  };

  const handleAreaClick = () => {
    if (gameState === "idle" || gameState === "finished") {
      startGame();
      return;
    }

    if (gameState === "waiting") {
      clearTimer();
      setGameState("too-early");
      return;
    }

    if (gameState === "too-early") {
      startRound();
      return;
    }

    if (gameState === "ready") {
      const elapsed = Math.round(performance.now() - startTimeRef.current);
      setCurrentTime(elapsed);

      if (mode === "single") {
        saveBest(elapsed);
        setGameState("result");
      } else {
        const updatedTimes = [...roundTimes, elapsed];
        setRoundTimes(updatedTimes);

        if (updatedTimes.length >= TOTAL_ROUNDS) {
          const avg = Math.round(
            updatedTimes.reduce((a, b) => a + b, 0) / updatedTimes.length
          );
          saveBest(avg);
          setGameState("finished");
        } else {
          setGameState("result");
        }
      }
      return;
    }

    if (gameState === "result") {
      if (mode === "best3" && roundTimes.length < TOTAL_ROUNDS) {
        startRound();
      } else {
        startGame();
      }
    }
  };

  const averageTime =
    roundTimes.length > 0
      ? Math.round(roundTimes.reduce((a, b) => a + b, 0) / roundTimes.length)
      : null;

  const getRating = (ms: number) => {
    if (ms < 180) return "سرعة خارقة! ⚡";
    if (ms < 230) return "ممتاز جداً 🔥";
    if (ms < 300) return "جيد 👍";
    return "تحتاج تسخين أسرع 👀";
  };

  // تحديد لون ونص منطقة اللعب حسب الحالة
  const getScreenConfig = () => {
    switch (gameState) {
      case "idle":
        return {
          bg: "bg-slate-900 hover:bg-slate-800 border-slate-700",
          title: "اضغط للبدء",
          subtitle: "عندما يتحول اللون إلى الأخضر اضغط بالماوس أو Space / Enter",
        };
      case "waiting":
        return {
          bg: "bg-rose-600 border-rose-500",
          title: "انتظر الأخضر...",
          subtitle: "لا تضغط الآن",
        };
      case "ready":
        return {
          bg: "bg-emerald-500 border-emerald-400 scale-[1.01]",
          title: "اضغط الآن!",
          subtitle: "بأسرع ما يمكنك",
        };
      case "too-early":
        return {
          bg: "bg-amber-600 border-amber-500",
          title: "ضغطت مبكراً!",
          subtitle: "اضغط للمحاولة مجدداً",
        };
      case "result":
        return {
          bg: "bg-sky-700 border-sky-500",
          title: `${currentTime} ms`,
          subtitle:
            mode === "best3" && roundTimes.length < TOTAL_ROUNDS
              ? `الجولة ${roundTimes.length} من ${TOTAL_ROUNDS} — اضغط للجولة التالية`
              : `${getRating(currentTime ?? 0)} — اضغط لإعادة المحاولة`,
        };
      case "finished":
        return {
          bg: "bg-indigo-700 border-indigo-500",
          title: `المتوسط: ${averageTime} ms`,
          subtitle: `${getRating(averageTime ?? 0)} — اضغط لتحدي جديد`,
        };
    }
  };

  const screen = getScreenConfig();

  return (
    <div
      dir="rtl"
      className="w-full max-w-2xl mx-auto p-4 sm:p-6 flex flex-col gap-5 text-white select-none"
    >
      {/* الرأس والإحصائيات */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Zap className="w-6 h-6 text-emerald-400" />
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">نبضة | Reflex</h1>
        </div>

        <div className="flex items-center gap-2 bg-slate-800/80 border border-slate-700 px-3 py-1.5 rounded-xl text-sm">
          <Trophy className="w-4 h-4 text-amber-400" />
          <span className="text-slate-300">أفضل رقم:</span>
          <span className="font-mono font-bold text-amber-300" dir="ltr">
            {bestTime !== null ? `${bestTime} ms` : "--"}
          </span>
        </div>
      </div>

      {/* اختيار الوضع */}
      <div className="flex gap-2 bg-slate-900/70 p-1.5 rounded-xl border border-slate-800 w-fit">
        <button
          onClick={() => startGame("single")}
          className={`px-4 py-1.5 rounded-lg text-sm font-medium transition ${
            mode === "single"
              ? "bg-emerald-600 text-white"
              : "text-slate-400 hover:text-white"
          }`}
        >
          ضغطة واحدة
        </button>
        <button
          onClick={() => startGame("best3")}
          className={`px-4 py-1.5 rounded-lg text-sm font-medium transition ${
            mode === "best3"
              ? "bg-emerald-600 text-white"
              : "text-slate-400 hover:text-white"
          }`}
        >
          تحدي 3 جولات (متوسط)
        </button>
      </div>

      {/* مساحة اللعب الرئيسية */}
      <button
        type="button"
        onClick={handleAreaClick}
        aria-keyshortcuts="Space Enter"
        className={`w-full h-72 sm:h-80 rounded-2xl border-2 transition-all duration-100 flex flex-col items-center justify-center text-center p-6 cursor-pointer shadow-xl active:scale-[0.99] touch-manipulation ${screen.bg}`}
      >
        <span className="text-4xl sm:text-5xl font-extrabold mb-3" dir="ltr">
          {screen.title}
        </span>
        <span className="text-base sm:text-lg text-white/90 font-medium">
          {screen.subtitle}
        </span>
      </button>

      {/* شريط نتائج الجولات في وضع 3 جولات */}
      {mode === "best3" && (
        <div className="grid grid-cols-3 gap-3">
          {Array.from({ length: TOTAL_ROUNDS }).map((_, i) => (
            <div
              key={i}
              className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 flex items-center justify-between text-sm"
            >
              <span className="text-slate-400 flex items-center gap-1">
                <Timer className="w-3.5 h-3.5" /> جولة {i + 1}
              </span>
              <span className="font-mono font-bold text-slate-200" dir="ltr">
                {roundTimes[i] !== undefined ? `${roundTimes[i]} ms` : "--"}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* زر إعادة تعيين */}
      <div className="flex justify-end">
        <button
          onClick={() => {
            clearTimer();
            setRoundTimes([]);
            setCurrentTime(null);
            setGameState("idle");
          }}
          className="inline-flex items-center gap-2 text-xs text-slate-400 hover:text-white transition"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          إعادة تعيين الشاشة
        </button>
      </div>
    </div>
  );
}
