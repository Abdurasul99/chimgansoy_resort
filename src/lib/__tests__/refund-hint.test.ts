import { describe, expect, it } from "vitest";
import { hoursBefore, refundHint, refundStep } from "@/lib/refund-hint";

/**
 * Ступень отмены по сроку из вопроса — считает код.
 *
 * 04.12.2026 «Kirishdan 6 kun oldin bekor qilsam pul qaytadimi?» на коротком
 * рассуждении получил «50 % ushlab qolinadi» — а 6 дней это полный возврат.
 * С оферты ред. № 4 (05.12.2026) итог по сроку: 15+ дней — раннее
 * бронирование (без возврата), 5–15 дней — зависит от даты брони, меньше 5
 * суток — без возврата.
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
    ["Если отменю за месяц до заезда, вернёте?", 720],
    ["Хотим отменить накануне", 24],
    // Срока нет — «день рождения» не срок.
    ["Можно ли вернуть деньги, если у меня день рождения?", null],
    ["Bronni qanday bekor qilaman?", null],
  ];
  for (const [text, hours] of cases) {
    it(text, () => expect(hoursBefore(text)).toBe(hours));
  }
});

describe("refundStep — итог по правилам оферты ред. № 4", () => {
  it("15+ дней — раннее бронирование, от 5 суток — зависит от даты брони, меньше — ничего", () => {
    expect(refundStep(720)).toBe("early");
    expect(refundStep(360)).toBe("early");
    expect(refundStep(359)).toBe("depends");
    expect(refundStep(144)).toBe("depends");
    expect(refundStep(120)).toBe("depends");
    expect(refundStep(119)).toBe("none");
    expect(refundStep(48)).toBe("none");
    expect(refundStep(0)).toBe("none");
  });
});

describe("refundHint — готовый вывод модели", () => {
  it("6 дней — полный возврат, только если бронь оформлена менее чем за 15 дней", () => {
    const hint = refundHint("Kirishdan 6 kun oldin bekor qilsam pul qaytadimi?")!;
    expect(hint).toMatch(/возвращается ПОЛНОСТЬЮ/);
    expect(hint).toMatch(/зависит от того, КОГДА оформлена бронь/);
    expect(hint).toMatch(/раннее бронирование/);
  });

  it("за месяц — это раннее бронирование: без возврата, только перенос", () => {
    const hint = refundHint("Если отменю за месяц до заезда, вернёте?")!;
    expect(hint).toMatch(/РАННЕЕ БРОНИРОВАНИЕ/);
    expect(hint).toMatch(/предоплата НЕ возвращается/);
    expect(hint).toMatch(/ПЕРЕНЕСТИ даты/);
    expect(hint).not.toMatch(/возвращается ПОЛНОСТЬЮ/);
  });

  it("за сутки и за 3 дня — предоплата не возвращается, частичного удержания нет", () => {
    expect(refundHint("Отменяю за сутки до заезда, что вернут?")).toMatch(/меньше 5 суток: предоплата \(50 % стоимости проживания\) НЕ возвращается/);
    const hint = refundHint("If I cancel 3 days before, what do I get back?")!;
    expect(hint).toMatch(/НЕ возвращается — ни полностью, ни частично/);
    expect(hint).not.toMatch(/48|ПЕРВОЙ ночи/);
  });

  it("праздничная ночь — не возвращается при любом сроке, даже за 10 дней", () => {
    const hint = refundHint("У нас бронь на новогоднюю ночь. Если отменим за 10 дней, деньги вернут?")!;
    expect(hint).toMatch(/НЕ возвращается при ЛЮБОМ сроке/);
    expect(hint).not.toMatch(/ПОЛНОСТЬЮ/);
  });

  it("ночь с субботы на воскресенье — общее правило, а не исключение", () => {
    const hint = refundHint("Мы забронировали ночь с субботы на воскресенье. Если отменим за 10 дней, деньги вернут?")!;
    expect(hint).not.toMatch(/НЕ возвращается при ЛЮБОМ сроке/);
    expect(hint).toMatch(/зависит от того, КОГДА оформлена бронь/);
    expect(hint).toMatch(/не называй её невозвратной/);
  });

  it("гость назвал раннее бронирование — без возврата, только перенос", () => {
    const hint = refundHint("Я брал по акции раннее бронирование, можно отменить и вернуть деньги?")!;
    expect(hint).toMatch(/предоплата НЕ возвращается/);
    expect(hint).toMatch(/ПЕРЕНЕСТИ/);
  });

  it("без срока — все три случая, как отменить и куда подать заявление", () => {
    const hint = refundHint("Bronni qanday bekor qilaman?")!;
    expect(hint).toMatch(/ВСЕ три случая/);
    expect(hint).toMatch(/полностью.*раннее бронирование.*не возвращается/);
    expect(hint).toMatch(/письменно: Telegram, WhatsApp или форма/);
    expect(hint).toMatch(/лично в офисе в Ташкенте/);
  });

  it("не про отмену и дневные услуги — ничего не добавляет", () => {
    expect(refundHint("Какие сейчас у вас акции?")).toBeNull();
    expect(refundHint("Во сколько заезд?")).toBeNull();
    // У дневных услуг своё правило — невозвратны и не переносятся.
    expect(refundHint("Можно отменить тюбинг за день?")).toBeNull();
  });
});

// 07.12.2026: узбекский сайт — новой латиницей, и гость может писать так же.
describe("вопрос новой латиницей (ö ğ ş ç)", () => {
  it.each([
    ["Kirişdan beş kun oldin", 120],
    ["tört kun oldin bekor qilsam", 96],
    ["ön kun oldin", 240],
  ] as const)("%s → %i ч", (text, hours) => expect(hoursBefore(text)).toBe(hours));

  it("видит отмену, дневные услуги и ночь Сб→Вс в новом написании", () => {
    expect(refundHint("Kirişdan 6 kun oldin bekor qilsam pul qaytadimi?")).toMatch(/СРОК ОТМЕНЫ В ВОПРОСЕ ГОСТЯ — 6 сут\./);
    expect(refundHint("Topçanni bekor qilsam pul qaytadimi?")).toBeNull();
    expect(refundHint("Şanbadan yakşanbaga ötar keçani 10 kun oldin bekor qilsam?")).toMatch(/Ночь с субботы на воскресенье/);
  });
});
