import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { WordGame } from "../games/word/word-game";

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function enterGuess(word: string) {
  const keyboard = screen.getByRole("group", { name: "لوحة المفاتيح العربية" });
  for (const letter of word) {
    const key = Array.from(keyboard.querySelectorAll("button")).find(
      (button) => button.textContent?.trim() === letter,
    );
    if (!key) throw new Error(`Arabic keyboard is missing the "${letter}" key`);
    fireEvent.click(key);
  }
  fireEvent.click(screen.getByRole("button", { name: "إرسال التخمين" }));
}

function chooseSecret(word: string) {
  const secret = screen.getByLabelText("الكلمة السرية");
  fireEvent.change(secret, { target: { value: word } });
  fireEvent.submit(secret.closest("form")!);
}

describe("Word guessing sessions", () => {
  it("allows only one hint and retains a completed daily result without counting it twice", () => {
    const view = render(<WordGame mode="computer" length={5} />);
    fireEvent.click(screen.getByRole("button", { name: "تحدي اليوم" }));
    fireEvent.click(screen.getByRole("button", { name: "تلميح −١٠٠ نقطة" }));
    expect(screen.getByRole("button", { name: "تلميح −١٠٠ نقطة" })).toBeDisabled();

    for (const word of ["مدرسة", "حديقة", "مدينة", "سفينة", "حقيبة", "مزرعة"]) {
      if (!screen.queryByRole("group", { name: "لوحة المفاتيح العربية" })) break;
      enterGuess(word);
    }

    expect(screen.getByRole("region", { name: "نتيجة الجولة" })).toBeInTheDocument();
    const saved = JSON.parse(localStorage.getItem("lamma-word-v1")!);
    expect(saved.stats.played).toBe(1);

    view.unmount();
    render(<WordGame mode="computer" length={5} />);
    fireEvent.click(screen.getByRole("button", { name: "تحدي اليوم" }));
    expect(screen.queryByRole("textbox", { name: "تخمين الكلمة" })).not.toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem("lamma-word-v1")!).stats.played).toBe(1);
  });

  it("keeps friend gameplay available when storage is blocked", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw Error("blocked");
    });
    render(<WordGame mode="local" length={5} />);
    chooseSecret("مدرسة");
    expect(screen.queryByLabelText("الكلمة السرية")).not.toBeInTheDocument();

    enterGuess("مدرسة");
    expect(screen.getByText("🎉 أحسنت! خمّنت الكلمة.")).toBeInTheDocument();
    expect(screen.getByText(/الحفظ غير متاح/)).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "إحصائيات تخمين الكلمات" })).toHaveTextContent("100%");
  });

  it("lets the player make all six attempts without a computer taking turns", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const { container } = render(<WordGame mode="computer" length={6} />);
    for (const word of ["سيارات", "طائرات", "برتقال", "فراشات", "مفاتيح", "مغامرة"]) {
      enterGuess(word);
    }
    expect(screen.getByText("انتهت المحاولات! الكلمة: مكتبات")).toBeInTheDocument();
    expect(
      container.querySelectorAll(".letter.correct, .letter.present, .letter.absent"),
    ).toHaveLength(36);
  });

  it.each([5, 6] as const)(
    "hides a friend's %i-letter secret and accepts the correct guess",
    (length) => {
      const { container } = render(<WordGame mode="local" length={length} />);
      const secretWord = length === 5 ? "مدرسة" : "مكتبات";
      chooseSecret(secretWord);
      expect(screen.queryByLabelText("الكلمة السرية")).not.toBeInTheDocument();
      expect(screen.getByRole("textbox", { name: "تخمين الكلمة" })).toHaveAttribute("readonly");

      enterGuess(secretWord);
      expect(screen.getByText("🎉 أحسنت! خمّنت الكلمة.")).toBeInTheDocument();
      expect(container.querySelectorAll(".letter.correct")).toHaveLength(length);
    },
  );
});
