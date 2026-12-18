import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { checkStay, freeNights, resetExelyCache } from "@/lib/exely";
import { birthdayNight, bookingMeta, calendarHint, childExtraPerNight, quoteFreeNights, quoteStay, termsFor } from "@/lib/stay-quote";
import { resolvePricing } from "@/lib/pricing-resolve";

/**
 * Ответ движка Exely в том виде, в каком он приходит (сверено 08.12.2026 на
 * hotel_availability): квоты по шахматке отдельным списком, тарифы — по
 * одному на room_stay, раннее бронирование — свои коды тарифов.
 */
type Plan = { type: string; plan: string; price: number; nights?: [string, number][] };
function exelyResponse(plans: Plan[], quotas: Record<string, number>) {
  return {
    room_stays: plans.map((p) => ({
      room_types: [{ code: p.type, room_type_quota_rph: `q${p.type}`, placements: [{ price_after_tax: p.price }] }],
      rate_plans: [{ code: p.plan }],
      placement_rates: p.nights
        ? [{ room_type_code: p.type, rate_plan_code: p.plan, rates: p.nights.map(([date, price]) => ({ date, price_after_tax: price })) }]
        : [],
    })),
    room_type_quotas: Object.entries(quotas).map(([type, quantity]) => ({ rph: `q${type}`, quantity })),
  };
}

const GLAMP = "5075760";
const CHALET = "5075761";
const YURT = "5085311";
const live = resolvePricing();

let respond: (url: string) => unknown;
beforeEach(() => {
  resetExelyCache();
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => new Response(JSON.stringify(respond(String(url))))),
  );
});
afterEach(() => vi.unstubAllGlobals());

describe("checkStay — шахматка и тарифы движка", () => {
  it("свободные домики — из квот, раннее бронирование — отдельно от стандартного", async () => {
    respond = () =>
      exelyResponse(
        [
          { type: GLAMP, plan: "10181190", price: 2_550_000 },
          { type: GLAMP, plan: "10181189", price: 2_700_000 },
          { type: GLAMP, plan: "10162788", price: 3_000_000, nights: [["2027-02-12", 1_500_000], ["2027-02-13", 1_500_000]] },
          { type: CHALET, plan: "10162790", price: 6_000_000 },
        ],
        { [GLAMP]: 7, [CHALET]: 1 },
      );
    const r = await checkStay({ checkin: "2027-02-12", checkout: "2027-02-14", adults: 2 });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const g = r.offers.find((o) => o.slug === "glamping")!;
    expect(g).toMatchObject({ free: 7, standard: 3_000_000, early: { percent: 15, total: 2_550_000 } });
    expect(g.nights).toHaveLength(2);
    expect(r.offers.find((o) => o.slug === "cottage")).toMatchObject({ free: 1, standard: 6_000_000 });
  });

  it("«раннее» по той же цене — не скидка (так заведена юрта в Exely)", async () => {
    respond = () =>
      exelyResponse(
        [
          { type: YURT, plan: "10162788", price: 1_700_000 },
          { type: YURT, plan: "10181190", price: 1_700_000 },
        ],
        { [YURT]: 2 },
      );
    const r = await checkStay({ checkin: "2027-02-10" });
    expect(r.ok && r.offers[0].early).toBeUndefined();
  });

  it("пустой ответ без квот — даты закрыты для онлайн-продажи", async () => {
    respond = () => exelyResponse([], {});
    const r = await checkStay({ checkin: "2026-12-31", checkout: "2027-01-02" });
    expect(r).toMatchObject({ ok: true, offers: [], quotas: false });
  });

  it("дети в движок не передаются — он считает их не по правилам курорта", async () => {
    const urls: string[] = [];
    respond = (url) => {
      urls.push(url);
      return exelyResponse([{ type: CHALET, plan: "10162790", price: 3_000_000 }], { [CHALET]: 5 });
    };
    await quoteStay({ checkin: "2027-02-10", adults: 2, children_ages: [6, 8] }, live, "2026-12-08");
    expect(urls.every((u) => !u.includes("children"))).toBe(true);
  });
});

describe("доплата за детей по правилам курорта", () => {
  it("шале: 2 взрослых + дети 6 и 8 — в пределах стандарта 4, доплаты нет", () => {
    expect(childExtraPerNight("cottage", 2, [6, 8], live)).toMatchObject({ perNight: 0, fits: true });
  });

  it("шале: 4 взрослых + ребёнок 6 лет — одно детское место", () => {
    expect(childExtraPerNight("cottage", 4, [6], live)).toMatchObject({ perNight: live.extraGuest.child, charged: [6] });
  });

  it("глэмпинг: 2 взрослых + ребёнок 3 лет — бесплатно, места не занимает", () => {
    expect(childExtraPerNight("glamping", 2, [3], live)).toMatchObject({ perNight: 0, fits: true });
  });

  it("глэмпинг: 2 взрослых + дети 6 и 7 — не помещается (максимум 3)", () => {
    expect(childExtraPerNight("glamping", 2, [6, 7], live).fits).toBe(false);
  });
});

describe("условия отмены — по оферте, по сроку брони", () => {
  it("15+ дней до заезда — раннее бронирование, без возврата, только перенос", () => {
    expect(termsFor("2027-02-12", "2026-12-08")).toBe(
      "Это раннее бронирование (бронь за 15+ дней до заезда): бесплатной отмены нет — и при отмене, и при неявке удерживается 100% внесённой суммы (предоплаты через администратора или всей оплаты при брони на сайте). Даты можно один раз перенести (в пределах 3 месяцев), если написать до 07.02 15:00.",
    );
  });
  it("меньше 15 дней — полный возврат до готовой даты, потом 50 % до 48 часов (прод 09.12.2026: «менее 5 суток — возвращается»)", () => {
    expect(termsFor("2026-12-15", "2026-12-09")).toBe(
      "Отмена до 10.12 15:00 (за 5 суток до заезда) — внесённая сумма (предоплаты через администратора или всей оплаты при брони на сайте) возвращается полностью или переносится на другие даты. С 10.12 15:00 до 13.12 15:00 — удерживается 50%, остальное возвращается. Позже 13.12 15:00 или неявка — удерживается 100%.",
    );
    // Двух чисел подряд («менее чем за 15 дней… за 5 суток») больше нет — их модель и склеила.
    expect(termsFor("2026-12-18", "2026-12-08")).not.toMatch(/15 дней/);
    // «Номера на завтра»: меньше 48 часов — удерживается всё, раннего бронирования нет.
    expect(termsFor("2026-12-09", "2026-12-08")).toBe(
      "До заезда меньше 48 часов: если бронь отменить или не приехать, удерживается 100% внесённой суммы (предоплаты через администратора или всей оплаты при брони на сайте). Раннего бронирования здесь нет.",
    );
    // За 3 дня: полного возврата уже нет, до 48 часов — удерживается 50 %.
    expect(termsFor("2026-12-11", "2026-12-08")).toBe(
      "До заезда меньше 5 суток: отмена до 09.12 15:00 (за 48 часов до заезда) — удерживается 50% внесённой суммы (предоплаты через администратора или всей оплаты при брони на сайте), остальное возвращается; позже или при неявке — удерживается 100%. Раннего бронирования здесь нет.",
    );
    // Ровно 5 суток: срок — сегодня до 15:00.
    expect(termsFor("2026-12-13", "2026-12-08")).toMatch(/^Отмена до 08\.12 15:00 \(за 5 суток до заезда\) — внесённая сумма .* возвращается полностью/);
  });
  it("праздничный период 31.12–10.01 — без возврата и переноса, главнее раннего бронирования", () => {
    expect(termsFor("2027-01-05", "2026-12-11", "2027-01-07")).toBe(
      "Даты попадают на праздничный период 31.12–10.01: при любом сроке отмены и при неявке удерживается 100% внесённой суммы (предоплаты через администратора или всей оплаты при брони на сайте), перенос не производится; на праздничные ночи скидки не действуют.",
    );
    // Выезд 11.01 — ночь 10.01 праздничная; заезд 11.01 — уже нет.
    expect(termsFor("2027-01-10", "2026-12-11", "2027-01-11")).toMatch(/праздничный период/);
    expect(termsFor("2027-01-11", "2026-12-11", "2027-01-12")).toMatch(/раннее бронирование/);
  });
  it("ступень «48 часов» (Политика ред. № 2) — только там, где бронь не ранняя и не праздничная", () => {
    expect(termsFor("2026-12-20", "2026-12-08")).toMatch(/С 15\.12 15:00 до 18\.12 15:00 — удерживается 50%/);
    expect(termsFor("2027-03-01", "2026-12-08")).not.toMatch(/48|50%/);
    expect(termsFor("2027-01-05", "2026-12-30", "2027-01-06")).not.toMatch(/48|50%/);
  });
});

describe("календарь к вопросу — дни недели считает код", () => {
  it("вторник 08.12.2026: «на выходные» — сб 12.12 → вс 13.12, с пятницы — пт 11.12", () => {
    const h = calendarHint("а на выходные есть шале?", "2026-12-08")!;
    expect(h).toMatch(/сегодня вт 08\.12\.2026; дальше ср 09\.12, чт 10\.12, пт 11\.12, сб 12\.12, вс 13\.12,/);
    expect(h).toMatch(/Ближайшие выходные — заезд сб 12\.12, выезд вс 13\.12 \(с пятницы — заезд пт 11\.12\)/);
    expect(h).toMatch(/вт 29\.12\. /); // три недели вперёд
  });

  it("в субботу выходные — сегодня; в воскресенье — следующие", () => {
    expect(calendarHint("this weekend?", "2026-12-12")).toMatch(/заезд сб 12\.12, выезд вс 13\.12/);
    expect(calendarHint("на субботу", "2026-12-13")).toMatch(/заезд сб 19\.12, выезд вс 20\.12/);
  });

  it("день словом на трёх языках — календарь есть; дата числом — нет", () => {
    for (const q of ["а на субботу?", "завтра", "в пятницу", "this weekend", "ertaga", "shanbaga joy bormi", "dam olish kunlari"]) {
      expect(calendarHint(q, "2026-12-08"), q).not.toBeNull();
    }
    for (const q of ["на 15 декабря", "шале на 19-20 декабря", "среди домиков есть юрта?"]) expect(calendarHint(q, "2026-12-08"), q).toBeNull();
  });
});

describe("quoteStay — то, что читает модель", () => {
  beforeEach(() => {
    respond = () =>
      exelyResponse(
        [
          { type: GLAMP, plan: "10181190", price: 2_550_000 },
          { type: GLAMP, plan: "10162788", price: 3_000_000, nights: [["2027-02-12", 1_400_000], ["2027-02-13", 1_600_000]] },
          { type: CHALET, plan: "10162790", price: 6_000_000 },
        ],
        { [GLAMP]: 2, [CHALET]: 6 },
      );
  });

  it("готовые суммы: цена со скидкой, предоплата, остаток домиков", async () => {
    const q = (await quoteStay({ checkin: "2027-02-12", checkout: "2027-02-14", adults: 2 }, live, "2026-12-08")) as Record<string, unknown>;
    const rooms = q.rooms as Record<string, string | number>[];
    const g = rooms.find((r) => r.room === "Глэмпинг A-frame")!;
    // Бронь за 66 дней — −15 %, но не на ночь Сб→Вс (Роман, 10.12.2026):
    // 1 400 000 × 0,85 + 1 600 000 = 2 790 000. Итог — без разбивки и без цены до скидки.
    expect(g.price_total).toBe("2 790 000 сум за 2 ночи — уже со скидкой раннего бронирования");
    expect(g.price_without_discount).toBeUndefined();
    expect(g.per_night).toBeUndefined();
    // Заявка в боте — с той же суммой, что видел гость; модели эти данные не уходят.
    expect(JSON.stringify(q)).not.toMatch(/booking|options/);
    const meta = bookingMeta(q)!;
    expect(meta).toMatchObject({ checkin: "2027-02-12", checkout: "2027-02-14", nights: 2, adults: 2 });
    expect(meta.options.find((o) => o.slug === "glamping")).toEqual({ slug: "glamping", houses: 1, amount: 2_790_000, approx: false, package: false });
    // Предоплата — одной фразой на весь ответ, не строкой под каждым домиком.
    expect(g.prepay_50).toBeUndefined();
    // Онлайн на /bron списывается вся сумма (владелец, 09.12.2026) — 50 % только через администратора.
    expect(q.prepay).toMatch(/^Через администратора домик закрепляет предоплата 50% от общей суммы \(вносится в течение от 1 до 24 часов после брони\): Глэмпинг A-frame — 1 395 000 сум, /);
    // Политика возврата ред. № 2, п. 1.2: онлайн вся сумма — предоплата. Правило
    // Романа от 10.12.2026 («удерживается только 50 %») этой редакцией снято.
    expect(q.prepay).toMatch(/Онлайн на странице бронирования сразу оплачивается вся сумма, и вся она считается предоплатой: удержания при отмене считаются от неё\.$/);
    expect(q.prepay).not.toMatch(/только 50%/);
    expect(g.free_units).toBe(2);
    // «Свободно 6» гостю не пишем — только «осталось всего N», когда мало.
    expect(rooms.find((r) => r.room === "Шале")!.free_units).toBeUndefined();
    expect(q.not_available).toEqual(["Юрта — на эти даты свободных нет"]);
    expect(String(q.terms)).toMatch(/раннее бронирование/);
  });

  it("шале на семью 4 взрослых + ребёнок 6 лет — доплата в цене и названа", async () => {
    const q = (await quoteStay({ checkin: "2027-02-12", checkout: "2027-02-14", adults: 4, children_ages: [6] }, live, "2026-12-08")) as Record<string, unknown>;
    const c = (q.rooms as Record<string, string>[]).find((r) => r.room === "Шале")!;
    expect(c.price_total).toBe("6 800 000 сум за 2 ночи");
    expect(c.children).toBe("6 лет — 400 000 сум за ночь (сверх стандарта 4 места). Доплата за детей уже в цене: 800 000 сум за 2 ночи.");
  });

  it("стоимость детей названа всегда — и когда она нулевая", async () => {
    const q = (await quoteStay({ checkin: "2027-02-12", checkout: "2027-02-14", adults: 2, children_ages: [3, 6] }, live, "2026-12-08")) as Record<string, unknown>;
    const rooms = q.rooms as Record<string, string>[];
    expect(rooms.find((r) => r.room === "Шале")!.children).toBe(
      "3 года — бесплатно, отдельное место не нужно; 6 лет — без доплаты (в пределах стандарта 4 места). Доплаты за детей нет.",
    );
    expect(rooms.find((r) => r.room === "Глэмпинг A-frame")!.children).toMatch(/6 лет — 400 000 сум за ночь \(сверх стандарта 2 места\)/);
    expect(q.children_rules).toBeUndefined();
  });

  it("про детей не сказано — консьерж спрашивает и знает детские цены", async () => {
    const q = (await quoteStay({ checkin: "2027-02-12", checkout: "2027-02-14", adults: 2 }, live, "2026-12-08")) as Record<string, unknown>;
    expect(String(q.children_rules)).toMatch(/спроси, сколько им лет/);
    expect(String(q.children_rules)).toMatch(/до 4 лет — бесплатно.*5–11 лет.*400 000 сум за ночь.*с 12 лет — как взрослый.*600 000/);
  });

  it("подросток в списке детей — назван и посчитан взрослым", async () => {
    const q = (await quoteStay({ checkin: "2027-02-12", adults: 2, children_ages: [13] }, live, "2026-12-08")) as Record<string, unknown>;
    expect(q.guests).toBe("3 взр. (в т.ч. 13 лет — с 12 лет по взрослой цене)");
  });

  it("подросток 12+ считается взрослым", async () => {
    const urls: string[] = [];
    const base = respond;
    respond = (url) => {
      urls.push(url);
      return base(url);
    };
    await quoteStay({ checkin: "2027-02-12", adults: 2, children_ages: [13] }, live, "2026-12-08");
    expect(urls[0]).toContain("criterions%5B0%5D.adults=3");
  });

  it("группа больше шести — несколько шале; больше 10 — обычными бронями (Роман, 09.12.2026)", async () => {
    const q = (await quoteStay({ checkin: "2027-02-12", checkout: "2027-02-14", adults: 12 }, live, "2026-12-08")) as Record<string, unknown>;
    expect(String(q.group)).toMatch(/нужно 2 шале/);
    expect(String(q.group)).toMatch(/больше 10 человек бронируется как обычные брони по домикам — без отдельного договора и писем/);
    expect(String(q.group)).not.toMatch(/по отдельному договору/);
  });

  it("группа — итог за все шале посчитан кодом", async () => {
    const q = (await quoteStay({ checkin: "2027-02-12", checkout: "2027-02-14", adults: 12 }, live, "2026-12-08")) as Record<string, unknown>;
    const [c] = q.rooms as Record<string, string>[];
    expect(c.all_houses).toBe("12 000 000 сум за 2 шале, при брони через администратора предоплата 50% — 6 000 000 сум");
  });

  // Шале по цене движка: 4 взрослых — 3 400 000, каждый следующий +600 000.
  const chaletFor = (url: string) => {
    const a = Number(/adults=(\d+)/.exec(url)?.[1] ?? 2);
    return exelyResponse([{ type: CHALET, plan: "10162790", price: 3_400_000 + Math.max(0, a - 4) * 600_000 }], { [CHALET]: 6 });
  };

  it("9 взрослых — шале на 5 и на 4, а не два по 5 (09.12.2026)", async () => {
    respond = chaletFor;
    const q = (await quoteStay({ checkin: "2026-12-15", checkout: "2026-12-16", adults: 9 }, live, "2026-12-09")) as Record<string, unknown>;
    expect(String(q.group)).toMatch(/нужно 2 шале \(5 взр\.; 4 взр\.\)/);
    const [c] = q.rooms as Record<string, string>[];
    expect(c.houses).toBe("5 взр. — 4 000 000 сум за 1 ночь; 4 взр. — 3 400 000 сум за 1 ночь");
    expect(c.all_houses).toBe("7 400 000 сум за 2 шале, при брони через администратора предоплата 50% — 3 700 000 сум");
  });

  it("дети группы — каждый посчитан один раз и туда, где есть место в стандарте", async () => {
    respond = chaletFor;
    const q = (await quoteStay({ checkin: "2026-12-15", checkout: "2026-12-16", adults: 4, children_ages: [7, 8, 9] }, live, "2026-12-09")) as Record<string, unknown>;
    const [c] = q.rooms as Record<string, string>[];
    // 2 взр. + 9 и 7 лет и 2 взр. + 8 лет — все в пределах стандарта 4 мест.
    expect(c.houses).toBe("2 взр. + дети 9 лет, 7 лет — 3 400 000 сум за 1 ночь; 2 взр. + дети 8 лет — 3 400 000 сум за 1 ночь");
    expect(c.all_houses).toBe("6 800 000 сум за 2 шале, при брони через администратора предоплата 50% — 3 400 000 сум");
  });

  it("движок не ответил на второй состав — итог «около» и не меньше настоящего", async () => {
    respond = (url) => (/adults=4/.test(url) ? exelyResponse([], {}) : chaletFor(url));
    const q = (await quoteStay({ checkin: "2026-12-15", checkout: "2026-12-16", adults: 9 }, live, "2026-12-09")) as Record<string, unknown>;
    const [c] = q.rooms as Record<string, string>[];
    expect(c.all_houses).toBe("около 8 000 000 сум за 2 шале, при брони через администратора предоплата 50% — около 4 000 000 сум");
  });

  it("возраст ребёнка — по-русски: «3 года», «6 лет»", async () => {
    const q = (await quoteStay({ checkin: "2027-02-12", adults: 2, children_ages: [3, 6] }, live, "2026-12-08")) as Record<string, unknown>;
    expect(q.guests).toBe("2 взр., дети: 3 года, 6 лет");
  });

  it("новогодние ночи — пакет, а не «мест нет»", async () => {
    respond = () => exelyResponse([], {});
    const q = (await quoteStay({ checkin: "2026-12-31", checkout: "2027-01-02" }, live, "2026-12-08")) as Record<string, unknown>;
    expect(String(q.new_year)).toMatch(/только новогодним пакетом/);
    expect(String(q.new_year)).toMatch(/юрта на 2 — 14 000 000 сум/);
    expect(String(q.new_year)).toMatch(/дети 5–11 лет — 2 500 000 сум, с 12 лет — 4 000 000 сум, до 4 лет — бесплатно/);
    // Кнопок под ответами нет с 08.12.2026 — «кнопка ниже» вела в никуда.
    expect(String(q.new_year)).not.toMatch(/кнопк/);
    expect(String(q.new_year)).toMatch(/Telegram @chimgandarbaza или \+998 70 176 00 11\./);
    expect(String(q.children_rules)).toMatch(/спроси, сколько им лет/);
    expect(q.rooms).toBeUndefined();
    // Заявка на пакет — цены пакета на двоих.
    expect(bookingMeta(q)!.options.map((o) => [o.slug, o.amount, o.package])).toEqual([
      ["glamping", 14_000_000, true],
      ["cottage", 28_000_000, true],
      ["yurt", 14_000_000, true],
    ]);
  });

  it("скидку раннего бронирования считает код: без ночи Сб→Вс и праздников (Роман, 10.12.2026)", async () => {
    // Exely на брони с субботней ночью раннего тарифа не даёт — только стандарт.
    const PRICES: Record<string, number> = {
      "2027-01-09": 3_300_000,
      "2027-01-10": 3_300_000,
      "2027-01-11": 2_100_000,
      "2027-01-15": 2_300_000,
      "2027-01-16": 2_500_000,
      "2027-02-14": 1_500_000,
      "2027-02-15": 1_500_000,
    };
    respond = (url) => {
      const m = /dates=([\d-]+);([\d-]+)/.exec(decodeURIComponent(url));
      const nights = Object.entries(PRICES).filter(([d]) => m && d >= m[1] && d < m[2]) as [string, number][];
      const total = nights.reduce((s, [, p]) => s + p, 0);
      return exelyResponse([{ type: GLAMP, plan: "10162788", price: total, nights }], { [GLAMP]: 10 });
    };
    // Пример из рабочего контекста Романа (раздел 12): 15–17.01, бронь 20.12 —
    // за 26 дней, −10 % только на ночь Пт→Сб: 2 070 000 + 2 500 000 = 4 570 000.
    const jan = (await quoteStay({ checkin: "2027-01-15", checkout: "2027-01-17", adults: 2 }, live, "2026-12-20")) as Record<string, unknown>;
    const g = (jan.rooms as Record<string, string>[])[0];
    expect(g.price_total).toBe("4 570 000 сум за 2 ночи — уже со скидкой раннего бронирования");
    expect(bookingMeta(jan)!.options[0].amount).toBe(4_570_000);
    // Онлайн-модуль возьмёт полную цену — гостю сказано, что скидку оформляет администратор.
    expect(String(jan.early_booking)).toMatch(/через администратора/);
    // Будни, бронь за 62 дня — −15 % на обе ночи: 1 275 000 × 2.
    const feb = (await quoteStay({ checkin: "2027-02-14", checkout: "2027-02-16", adults: 2 }, live, "2026-12-14")) as Record<string, unknown>;
    expect((feb.rooms as Record<string, string>[])[0].price_total).toBe("2 550 000 сум за 2 ночи — уже со скидкой раннего бронирования");
    // Меньше 15 дней — скидки нет, цена движка как есть.
    const soon = (await quoteStay({ checkin: "2027-02-14", checkout: "2027-02-16", adults: 2 }, live, "2027-02-08")) as Record<string, unknown>;
    expect((soon.rooms as Record<string, string>[])[0].price_total).toBe("3 000 000 сум за 2 ночи");
    expect(soon.early_booking).toBeUndefined();
    // Праздничный период 31.12–10.01: на праздничные ночи скидки нет, на 11.01
    // (пн) — есть (−15 %, бронь за 32 дня): 3 300 000 × 2 + 1 785 000. Возврата и переноса нет.
    const hol = (await quoteStay({ checkin: "2027-01-09", checkout: "2027-01-12", adults: 2 }, live, "2026-12-08")) as Record<string, unknown>;
    expect((hol.rooms as Record<string, string>[])[0].price_total).toBe("8 385 000 сум за 3 ночи — уже со скидкой раннего бронирования");
    // Только праздничные ночи — цена движка как есть.
    const only = (await quoteStay({ checkin: "2027-01-09", checkout: "2027-01-11", adults: 2 }, live, "2026-12-08")) as Record<string, unknown>;
    expect((only.rooms as Record<string, string>[])[0].price_total).toBe("6 600 000 сум за 2 ночи");
    expect(String(hol.terms)).toMatch(/праздничный период 31\.12–10\.01: при любом сроке отмены и при неявке удерживается 100% внесённой суммы .*, перенос не производится/);
  });

  it("заезд после 31.03.2027 — код скидку не придумывает, берёт тариф движка", async () => {
    respond = () =>
      exelyResponse(
        [
          { type: GLAMP, plan: "10162788", price: 3_000_000, nights: [["2027-04-12", 1_500_000], ["2027-04-13", 1_500_000]] },
        ],
        { [GLAMP]: 10 },
      );
    const q = (await quoteStay({ checkin: "2027-04-12", checkout: "2027-04-14", adults: 2 }, live, "2026-12-20")) as Record<string, unknown>;
    expect((q.rooms as Record<string, string>[])[0].price_total).toBe("3 000 000 сум за 2 ночи");
  });

  it("дата в прошлом — ошибка, а не пустая шахматка", async () => {
    expect(await quoteStay({ checkin: "2026-12-05" }, live, "2026-12-08")).toMatchObject({ ok: false, error: "date_in_past" });
  });

  // Проверка 09.12.2026: «20 декабря» строкой меньше «2026-12-09» — гость получил бы «дата прошла».
  it("дата не по формату или несуществующая — «не понял дату», а не «прошла»", async () => {
    for (const checkin of ["20 декабря", "2027-02-30", "20.12.2026"]) {
      expect(await quoteStay({ checkin }, live, "2026-12-08"), checkin).toMatchObject({ ok: false, error: "bad_dates" });
    }
  });

  it("«20 января» в декабре с текущим годом — тот же день через год, и модель об этом знает", async () => {
    respond = () => exelyResponse([{ type: GLAMP, plan: "10162788", price: 3_000_000 }], { [GLAMP]: 5 });
    const q = (await quoteStay({ checkin: "2026-01-20", checkout: "2026-01-22" }, live, "2026-12-08")) as Record<string, unknown>;
    expect(q.dates).toBe("20.01 ср → 22.01 пт 2027, 2 ночи");
    expect(q.year).toMatch(/20\.01\.2027/);
  });

  it("30.12–03.01: пакет на 31.12–02.01 и цены ночей 30.12 и 02.01 отдельно", async () => {
    respond = (url) => {
      const [from, to] = /dates=([\d-]+);([\d-]+)/.exec(decodeURIComponent(url))!.slice(1);
      // Новогодние ночи онлайн не продаются: в диапазоне с ними — пусто.
      if (from <= "2027-01-01" && to > "2026-12-31") return exelyResponse([], {});
      return exelyResponse(
        [
          { type: GLAMP, plan: "10162788", price: 2_000_000 },
          { type: CHALET, plan: "10162790", price: 4_000_000 },
        ],
        { [GLAMP]: 4, [CHALET]: 6 },
      );
    };
    const q = (await quoteStay({ checkin: "2026-12-30", checkout: "2027-01-03", adults: 2 }, live, "2026-12-08")) as Record<string, unknown>;
    expect(String(q.new_year)).toMatch(/только новогодним пакетом/);
    expect(q.nights_outside_package).toBe(
      "Остальные ночи — по обычному тарифу, отдельно от пакета (всё вместе оформит администратор): " +
        "30.12 ср → 31.12 чт 2026, 1 ночь: Глэмпинг A-frame — 2 000 000 сум за 1 ночь; Шале — 4 000 000 сум за 1 ночь; Юрта — на эти даты свободных нет | " +
        "02.01 сб → 03.01 вс 2027, 1 ночь: Глэмпинг A-frame — 2 000 000 сум за 1 ночь; Шале — 4 000 000 сум за 1 ночь; Юрта — на эти даты свободных нет",
    );
    // Только пакет — других ночей нет, и строки нет.
    const only = (await quoteStay({ checkin: "2026-12-31", checkout: "2027-01-02" }, live, "2026-12-08")) as Record<string, unknown>;
    expect(only.nights_outside_package).toBeUndefined();
  });
});

describe("свободные ночи за период", () => {
  it("склеивает подряд идущие ночи и пропускает распроданные", async () => {
    respond = (url) => {
      const d = /dates=([\d-]+)/.exec(decodeURIComponent(url))![1];
      // 14.01 шале распродано
      return exelyResponse(
        [
          { type: GLAMP, plan: "10162788", price: 1_500_000 },
          ...(d === "2027-01-14" ? [] : [{ type: CHALET, plan: "10162790", price: 3_000_000 }]),
        ],
        { [GLAMP]: 10, [CHALET]: d === "2027-01-13" ? 2 : 8 },
      );
    };
    const r = await freeNights({ from: "2027-01-11", to: "2027-01-17" });
    expect(r.ok && r.byType.cottage.map((n) => n.date)).toEqual(["2027-01-11", "2027-01-12", "2027-01-13", "2027-01-15", "2027-01-16"]);
    const q = (await quoteFreeNights({ from: "2027-01-11", to: "2027-01-17", room: "chalet" }, "2026-12-08")) as Record<string, string>;
    // Число домиков — только когда мало (до 3): «свободно 8» гостю не пишем.
    expect(q["Шале"]).toBe("11.01–13.01 (осталось 2 шт., от 3 000 000); 15.01–16.01 (от 3 000 000)");
    expect(q["Глэмпинг A-frame"]).toBeUndefined();
    // Модель передаёт тип по-русски — раньше ответ приходил без единого домика.
    const ru = (await quoteFreeNights({ from: "2027-01-11", to: "2027-01-17", room: "шале" }, "2026-12-08")) as Record<string, string>;
    expect(ru["Шале"]).toBe(q["Шале"]);
    // «Что свободно в январе?» в декабре с текущим годом — январь следующего года.
    const jan = (await quoteFreeNights({ from: "2026-01-11", to: "2026-01-17", room: "шале" }, "2026-12-08")) as Record<string, string>;
    expect(jan["Шале"]).toBe(q["Шале"]);
    // «Что свободно в декабре?» 08.12 — с сегодняшнего дня, а не декабрь через год.
    const dec = (await quoteFreeNights({ from: "2026-12-01", to: "2026-12-12" }, "2026-12-08")) as Record<string, string>;
    expect(dec.period).toBe("ночи с 08.12 по 11.12");
    expect(await quoteFreeNights({ from: "в январе" }, "2026-12-08")).toMatchObject({ ok: false, error: "bad_dates" });
  });

  it("на даты гостя шале распроданы — не «онлайн закрыто», а «свободных нет» и ближайшие свободные ночи", async () => {
    // 26.12 сб: на 4 взрослых движок отвечает пусто; на двоих — только глэмпинг.
    respond = (url) => {
      const u = decodeURIComponent(url);
      const d = /dates=([\d-]+)/.exec(u)![1];
      const adults = Number(/adults=(\d+)/.exec(u)![1]);
      const chalet = d !== "2026-12-26";
      if (adults > 3 && !chalet) return {};
      return exelyResponse(
        [
          { type: GLAMP, plan: "10162788", price: 2_200_000 },
          ...(chalet ? [{ type: CHALET, plan: "10162790", price: 3_800_000 }] : []),
        ],
        { [GLAMP]: 6, ...(chalet ? { [CHALET]: 7 } : {}) },
      );
    };
    const q = (await quoteStay({ checkin: "2026-12-26", checkout: "2026-12-27", adults: 4, children_ages: [7] }, live, "2026-12-09")) as Record<string, unknown>;
    expect(q.no_free).toBeUndefined();
    expect(q.rooms).toEqual([]);
    expect(q.not_available).toContain("Шале — на эти даты свободных нет");
    expect(q.nearby_free).toBe(
      "Рядом свободно (ночи заезда, цена за ночь на 2 гостей) — предложи гостю: Шале — 22.12–25.12 (от 3 800 000); 27.12–02.01 (от 3 800 000)",
    );
  });

  it("движок пуст и на двоих — «свободных домиков нет», без «онлайн-продажа закрыта» (владелец, 12.12.2026)", async () => {
    respond = () => ({});
    const q = (await quoteStay({ checkin: "2026-12-26", checkout: "2026-12-27", adults: 4 }, live, "2026-12-09")) as Record<string, unknown>;
    expect(q.no_free).toBe("На 26.12–27.12 свободных домиков нет.");
    expect(JSON.stringify(q)).not.toMatch(/онлайн-продажа|онлайн не продаётся/);
    expect(q.nearby_free).toBeUndefined();
    const today = (await quoteStay({ checkin: "2026-12-09", adults: 2 }, live, "2026-12-09")) as Record<string, unknown>;
    expect(today.no_free).toBe("На сегодня свободных домиков нет.");
  });
});

describe("скидка на день рождения — памятка владельца «Скидки: когда действуют», 12.12.2026", () => {
  const PRICES: Record<string, number> = {
    "2027-01-09": 3_300_000,
    "2027-01-10": 3_300_000,
    "2027-01-11": 2_100_000,
    "2027-01-15": 2_300_000,
    "2027-01-16": 2_500_000,
    "2027-02-14": 1_500_000,
    "2027-02-15": 1_500_000,
  };
  const priced = (type: string) => (url: string) => {
    const m = /dates=([\d-]+);([\d-]+)/.exec(decodeURIComponent(url));
    const nights = Object.entries(PRICES).filter(([d]) => m && d >= m[1] && d < m[2]) as [string, number][];
    const total = nights.reduce((s, [, p]) => s + p, 0);
    return exelyResponse([{ type, plan: "10162788", price: total, nights }], { [type]: 10 });
  };
  const room = (q: Record<string, unknown>) => (q.rooms as Record<string, string>[])[0];

  it("какая ночь: ночь дня рождения, иначе первая в окне ±3 дня; пакетные 31.12 и 01.01 не в счёт", () => {
    expect(birthdayNight("12-18", "2026-12-17", "2026-12-19")).toEqual({ birthday: "2026-12-18", night: "2026-12-18" });
    expect(birthdayNight("22.12", "2026-12-17", "2026-12-20")).toEqual({ birthday: "2026-12-22", night: "2026-12-19" });
    expect(birthdayNight("1990-12-25", "2026-12-20", "2026-12-22")).toEqual({ birthday: "2026-12-25" });
    expect(birthdayNight("01-01", "2026-12-30", "2027-01-03")).toEqual({ birthday: "2027-01-01", night: "2026-12-30" });
    expect(birthdayNight("не помню", "2026-12-17", "2026-12-19")).toBeNull();
  });

  it("пример из памятки: 2 ночи, одна — ночь дня рождения: 15% на неё, раннее бронирование не добавляется", async () => {
    respond = priced(GLAMP);
    // 15–17.01, бронь за 26 дней: ранняя дала бы −10% на ночь Пт→Сб (4 570 000),
    // день рождения 16.01 — −15% на ночь 16.01: 2 300 000 + 2 125 000.
    const q = (await quoteStay({ checkin: "2027-01-15", checkout: "2027-01-17", adults: 2, birthday: "01-16" }, live, "2026-12-20")) as Record<string, unknown>;
    expect(room(q).price_total).toBe("4 425 000 сум за 2 ночи — уже со скидкой на день рождения");
    expect(bookingMeta(q)!.options[0].amount).toBe(4_425_000);
    expect(bookingMeta(q)!.note).toMatch(/на ночь 16\.01/);
    expect(String(q.birthday)).toMatch(/уже в цене/);
    // Не путаем с ранним бронированием.
    expect(q.early_booking).toBeUndefined();
  });

  it("ранняя выгоднее — в цене ранняя, скидки не суммируются", async () => {
    respond = priced(GLAMP);
    // 14–16.02, бронь за 62 дня: −15% на обе ночи (2 550 000) больше, чем −15% на одну.
    const q = (await quoteStay({ checkin: "2027-02-14", checkout: "2027-02-16", adults: 2, birthday: "02-15" }, live, "2026-12-14")) as Record<string, unknown>;
    expect(room(q).price_total).toBe("2 550 000 сум за 2 ночи — уже со скидкой раннего бронирования");
    expect(String(q.birthday)).toMatch(/в цене раннее/);
  });

  it("без ранней: −15% на одну ночь; вне окна — скидки нет", async () => {
    respond = priced(GLAMP);
    const q = (await quoteStay({ checkin: "2027-02-14", checkout: "2027-02-16", adults: 2, birthday: "02-15" }, live, "2027-02-08")) as Record<string, unknown>;
    expect(room(q).price_total).toBe("2 775 000 сум за 2 ночи — уже со скидкой на день рождения");
    const far = (await quoteStay({ checkin: "2027-02-14", checkout: "2027-02-16", adults: 2, birthday: "03-01" }, live, "2027-02-08")) as Record<string, unknown>;
    expect(room(far).price_total).toBe("3 000 000 сум за 2 ночи");
    expect(String(far.birthday)).toMatch(/не попадает в окно/);
  });

  it("действует и в праздники 2–10 января", async () => {
    respond = priced(GLAMP);
    // 09–12.01, бронь за 32 дня: ранняя — только на 11.01 (8 385 000); день
    // рождения 10.01 — −15% на праздничную ночь: 3 300 000 + 2 805 000 + 2 100 000.
    const q = (await quoteStay({ checkin: "2027-01-09", checkout: "2027-01-12", adults: 2, birthday: "01-10" }, live, "2026-12-08")) as Record<string, unknown>;
    expect(room(q).price_total).toBe("8 205 000 сум за 3 ночи — уже со скидкой на день рождения");
  });

  it("группа в несколько шале — скидка только на один домик", async () => {
    respond = priced(CHALET);
    // 7 взрослых — 2 шале по 3 000 000 за 2 ночи; −15% на ночь 15.02 в одном шале.
    const q = (await quoteStay({ checkin: "2027-02-14", checkout: "2027-02-16", adults: 7, birthday: "02-15" }, live, "2027-02-08")) as Record<string, unknown>;
    expect(room(q).all_houses).toMatch(/^5 775 000 сум за 2 шале \(уже со скидкой на день рождения\)/);
    expect(bookingMeta(q)!.options[0].amount).toBe(5_775_000);
  });
});

describe("шале раскуплены — компания в двух домиках (проверка шахматки 14.12.2026)", () => {
  // Суббота 13.02.2027, одна ночь Сб→Вс: ранняя скидка на неё не действует — цены ровные.
  const SAT = { checkin: "2027-02-13", checkout: "2027-02-14" };
  const glampFor2 = (quota: number) =>
    exelyResponse([{ type: GLAMP, plan: "10162788", price: 2_200_000, nights: [["2027-02-13", 2_200_000]] }], { [GLAMP]: quota });
  // Третьего взрослого движок считает сам: цена на троих уже с доп. местом.
  const glampFor3 = (quota: number) =>
    exelyResponse([{ type: GLAMP, plan: "10162788", price: 2_800_000, nights: [["2027-02-13", 2_800_000]] }], { [GLAMP]: quota });

  it("4 взрослых: шале нет, глэмпинг свободен — «2 глэмпинга» с итогом и вариантом для заявки", async () => {
    respond = (url) => (/adults=4/.test(url) ? exelyResponse([], { [GLAMP]: 4 }) : glampFor2(4));
    const q = (await quoteStay({ ...SAT, adults: 4 }, live, "2026-12-08")) as Record<string, unknown>;
    expect(q.two_houses).toBe(
      "В один домик компания не помещается, шале на эти даты нет — предложи разместиться в двух домиках: 2 × Глэмпинг A-frame (2 взр.; 2 взр.) — 4 400 000 сум за 1 ночь, предоплата 50% — 2 200 000 сум",
    );
    // «Глэмпинг не помещается» рядом с «два глэмпинга» звучало бы отказом.
    expect(q.not_available).toEqual(["Юрта — не помещается (максимум 3)", "Шале — на эти даты свободных нет"]);
    expect(bookingMeta(q)!.options).toEqual([{ slug: "glamping", houses: 2, amount: 4_400_000, approx: false, package: false }]);
  });

  it("5 взрослых — 3 + 2: доплата за третьего взрослого в его домике", async () => {
    respond = (url) => (/adults=5/.test(url) ? exelyResponse([], { [GLAMP]: 4 }) : /adults=3/.test(url) ? glampFor3(4) : glampFor2(4));
    const q = (await quoteStay({ ...SAT, adults: 5 }, live, "2026-12-08")) as Record<string, unknown>;
    // Цена движка на троих (2 800 000, с доп. местом) + на двоих (2 200 000).
    expect(String(q.two_houses)).toContain("2 × Глэмпинг A-frame (3 взр.; 2 взр.) — 5 000 000 сум за 1 ночь");
  });

  it("свободен один глэмпинг — двух домиков не предлагаем", async () => {
    respond = (url) => (/adults=4/.test(url) ? exelyResponse([], { [GLAMP]: 1 }) : glampFor2(1));
    const q = (await quoteStay({ ...SAT, adults: 4 }, live, "2026-12-08")) as Record<string, unknown>;
    expect(q.two_houses).toBeUndefined();
    expect(bookingMeta(q)).toBeUndefined();
  });

  it("шале свободно — его и предлагаем, без двух домиков", async () => {
    respond = () =>
      exelyResponse(
        [
          { type: GLAMP, plan: "10162788", price: 2_200_000, nights: [["2027-02-13", 2_200_000]] },
          { type: CHALET, plan: "10162790", price: 4_000_000, nights: [["2027-02-13", 4_000_000]] },
        ],
        { [GLAMP]: 4, [CHALET]: 3 },
      );
    const q = (await quoteStay({ ...SAT, adults: 4 }, live, "2026-12-08")) as Record<string, unknown>;
    expect(q.two_houses).toBeUndefined();
  });

  it("1 взрослый и трое детей — во втором домике не было бы взрослого: не делим", async () => {
    respond = (url) => (/adults=1\b/.test(url) ? exelyResponse([], { [GLAMP]: 4 }) : glampFor2(4));
    const q = (await quoteStay({ ...SAT, adults: 1, children_ages: [7, 8, 9] }, live, "2026-12-08")) as Record<string, unknown>;
    expect(q.two_houses).toBeUndefined();
  });
});
