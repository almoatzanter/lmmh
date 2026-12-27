import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { WordGame } from "../games/word/word-game";
afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.useRealTimers();
  vi.restoreAllMocks();
});
describe("Word guessing sessions", () => {
  it("allows only one hint and retains a completed daily result without counting it twice", () => {
    let view = render(<WordGame mode="computer" length={5} />);
    fireEvent.click(screen.getByRole("button", {name: "تحدي اليوم"}));
    fireEvent.click(screen.getByRole("button", {name: "تلميح −١٠٠ نقطة"}));
    expect(screen.getByRole("button", {name: "تلميح −١٠٠ نقطة"})).toBeDisabled();
    const input = screen.getByRole("textbox", {name: "تخمين الكلمة"});
    for (const word of ["مدرسة", "حديقة", "مدينة", "سفينة", "حقيبة", "مزرعة"]) {
      if (!input.isConnected) break;
      fireEvent.change(input, {target: {value: word}});
      fireEvent.submit(input.closest("form")!);
    }
    expect(screen.getByRole("region", {name: "نتيجة الجولة"})).toBeInTheDocument();
    const saved = JSON.parse(localStorage.getItem("lamma-word-v1")!);
    expect(saved.stats.played).toBe(1);
    view.unmount();
    view = render(<WordGame mode="computer" length={5} />);
    fireEvent.click(screen.getByRole("button", {name: "تحدي اليوم"}));
    expect(screen.queryByRole("textbox", {name: "تخمين الكلمة"})).not.toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem("lamma-word-v1")!).stats.played).toBe(1);
  });
  it("keeps friend gameplay and current result when storage is blocked", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw Error("blocked"); });
    render(<WordGame mode="local" length={5} />);
    const secret = screen.getByLabelText("الكلمة السرية");
    fireEvent.change(secret, {target: {value: "مدرسة"}});
    fireEvent.submit(secret.closest("form")!);
    const input = screen.getByRole("textbox", {name: "تخمين الكلمة"});
    fireEvent.change(input, {target: {value: "مدرسة"}});
    fireEvent.submit(input.closest("form")!);
    expect(screen.getByText("🎉 أحسنت! خمّنت الكلمة.")).toBeInTheDocument();
    expect(screen.getByText(/الحفظ غير متاح/)).toBeInTheDocument();
    expect(screen.getByRole("region", {name: "إحصائيات تخمين الكلمات"})).toHaveTextContent("100%");
  });
  it("lets the player make all six attempts without a computer taking turns", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const { container } = render(<WordGame mode="computer" length={6} />);
    const input = screen.getByRole("textbox", { name: "تخمين الكلمة" });
    for (const word of ["سيارات", "طائرات", "برتقال", "فراشات", "مفاتيح", "مغامرة"]) {
      fireEvent.change(input, { target: { value: word } });
      fireEvent.submit(input.closest("form")!);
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
      const secret = screen.getByLabelText("الكلمة السرية");
      fireEvent.change(secret, { target: { value: length === 5 ? "مكتبات" : "مدرسة" } });
      fireEvent.submit(secret.closest("form")!);
      expect(screen.getByLabelText("الكلمة السرية")).toBeInTheDocument();
      const word = length === 5 ? "مدرسة" : "مكتبات";
      fireEvent.change(secret, { target: { value: word } });
      fireEvent.submit(secret.closest("form")!);
      expect(screen.queryByLabelText("الكلمة السرية")).not.toBeInTheDocument();
      const input = screen.getByRole("textbox", { name: "تخمين الكلمة" });
      expect(input).toHaveFocus();
      expect(container.querySelectorAll(".letter")).toHaveLength(length * 6);
      fireEvent.change(input, { target: { value: word } });
      fireEvent.submit(input.closest("form")!);
      expect(screen.getByText("🎉 أحسنت! خمّنت الكلمة.")).toBeInTheDocument();
      expect(container.querySelectorAll(".letter.correct")).toHaveLength(length);
    },
  );
});
