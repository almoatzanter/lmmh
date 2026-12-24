import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { WordGame } from "../components/word-game";
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});
describe("Word guessing sessions", () => {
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
