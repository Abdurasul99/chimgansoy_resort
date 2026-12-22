import { describe, expect, it } from "vitest";
import { journalName } from "@/lib/journal-name";

describe("journalName", () => {
  it("убирает гигантские знаки и логотип Apple", () => {
    expect(journalName("\u{1242B}".repeat(40) + " Ali")).toBe("Ali");
    expect(journalName("Test \uF8FF")).toBe("Test");
    expect(journalName("\u{1242B}\uFFFD")).toBe("");
  });

  it("обычные имена, эмодзи и другие алфавиты не трогает", () => {
    for (const n of ["Гость 🌸", "Oʻgʻiloy", "محمد", "𝓐𝓵𝓲", "❤️ Anna"]) expect(journalName(n)).toBe(n);
  });
});
