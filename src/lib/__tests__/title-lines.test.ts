import { describe, expect, it } from "vitest";
import { isLongTitle, longestWord, titleLines } from "@/lib/title-lines";

describe("заголовок в две строки", () => {
  it("делится посередине, предлог не висит в конце строки", () => {
    expect(titleLines("Вопросы перед поездкой")).toEqual(["Вопросы перед", "поездкой"]);
    expect(titleLines("Ресторан и отдых на день")).toEqual(["Ресторан и отдых", "на день"]);
    expect(titleLines("Публичная оферта")).toEqual(["Публичная", "оферта"]);
    expect(titleLines("Шале в Чимгане")).toEqual(["Шале", "в Чимгане"]);
  });

  it("тире и двоеточие остаются в первой строке", () => {
    expect(titleLines("Проживание: шале, глэмпинг и юрта")).toEqual(["Проживание:", "шале, глэмпинг и юрта"]);
    expect(titleLines("Скидки — по условиям акции")).toEqual(["Скидки —", "по условиям акции"]);
  });

  it("предлог не остаётся в первой строке один", () => {
    expect(titleLines("О курорте")).toEqual(["О курорте"]);
  });

  it("одно слово и длинное предложение не делятся", () => {
    expect(titleLines("Фотогалерея")).toEqual(["Фотогалерея"]);
    const long = "Политика отмены бронирования и возврата денежных средств";
    expect(titleLines(long)).toEqual([long]);
    expect(isLongTitle(long)).toBe(true);
  });

  it("разрыв, поставленный руками, главнее", () => {
    expect(titleLines("Один день\nв горах")).toEqual(["Один день", "в горах"]);
  });

  it("длина слова считается и через дефис", () => {
    expect(longestWord("Политика конфиденциальности")).toBe(18);
    expect(longestWord("Электро-санки «Снежок»")).toBe(8);
  });
});
