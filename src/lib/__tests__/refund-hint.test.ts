import { describe, expect, it } from "vitest";
import { hoursBefore, refundHint, refundStep } from "@/lib/refund-hint";

/**
 * Ступень отмены по сроку из вопроса — считает код.
 *
 * 04.12.2026 «Kirishdan 6 kun oldin bekor qilsam pul qaytadimi?» на коротком
 * рассуждении получил «50 % ushlab qolinadi» — а 6 дней это полный возврат.
 */
describe("hoursBefore — срок из вопроса гостя", () => {
  const cases: Array<[string, number | null]> = [
    ["Если отменю бронь за неделю до заезда — вернёте всё?", 168],
    ["Отменяю за сутки до заезда, что вернут?", 24],
    ["Kirishdan 6 kun oldin bekor qilsam pul qaytadimi?", 144],
    ["Если отменить за 3–4 дня, что вернут?", 72],
    ["за две недели до заезда отмена — вернёте?", 336],
    ["Можно отменить за 48 часов?", 48],
    ["If I cancel 3 days before check-in, do I get a refund?", 72],
    ["Cancel a week before — full refund?", 168],
    ["bir hafta oldin bekor qilsam?", 168],
    ["Отменяю в день заезда", 0],
    ["Хотим отменить накануне", 24],
    // Срока нет — «день рождения» не срок.
    ["Можно ли вернуть деньги, если у меня день рождения?", null],
    ["Bronni qanday bekor qilaman?", null],
  ];
  for (const [text, hours] of cases) {
    it(text, () => expect(hoursBefore(text)).toBe(hours));
  }
});

describe("refundStep — ступень по правилам", () => {
  it("5 суток и больше — полностью, от 48 ч — частично, меньше — ничего", () => {
    expect(refundStep(144)).toBe("full");
    expect(refundStep(120)).toBe("full");
    expect(refundStep(119)).toBe("partial");
    expect(refundStep(48)).toBe("partial");
    expect(refundStep(47)).toBe("none");
    expect(refundStep(0)).toBe("none");
  });
});

describe("refundHint — готовый вывод модели", () => {
  it("6 дней — полный возврат, «50 %» итогом не называть", () => {
    const hint = refundHint("Kirishdan 6 kun oldin bekor qilsam pul qaytadimi?")!;
    expect(hint).toMatch(/возвращается ПОЛНОСТЬЮ/);
    expect(hint).toMatch(/Удержание 50 % здесь НЕ применяется/);
  });

  it("за сутки — ничего не возвращается", () => {
    expect(refundHint("Отменяю за сутки до заезда, что вернут?")).toMatch(/меньше 48 часов: предоплата НЕ возвращается/);
  });

  it("за 3 дня — удерживается не более 50 % первой ночи", () => {
    expect(refundHint("If I cancel 3 days before, what do I get back?")).toMatch(
      /удерживается не более 50 % стоимости ПЕРВОЙ ночи/,
    );
  });

  it("ночь с субботы на воскресенье — не возвращается при любом сроке, даже за 10 дней", () => {
    const hint = refundHint("Мы забронировали ночь с субботы на воскресенье. Если отменим за 10 дней, деньги вернут?")!;
    expect(hint).toMatch(/НЕ возвращается при ЛЮБОМ сроке/);
    expect(hint).not.toMatch(/ПОЛНОСТЬЮ/);
  });

  it("без срока — все три ступени и как отменить", () => {
    const hint = refundHint("Bronni qanday bekor qilaman?")!;
    expect(hint).toMatch(/ВСЕ три ступени/);
    expect(hint).toMatch(/полностью.*не более 50 %.*не возвращается/);
    expect(hint).toMatch(/письменно — Telegram, WhatsApp или форма/);
  });

  it("не про отмену и дневные услуги — ничего не добавляет", () => {
    expect(refundHint("Какие сейчас у вас акции?")).toBeNull();
    expect(refundHint("Во сколько заезд?")).toBeNull();
    // У дневных услуг своё правило — фактические расходы.
    expect(refundHint("Можно отменить тюбинг за день?")).toBeNull();
  });
});
