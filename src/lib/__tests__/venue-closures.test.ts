import { describe, expect, it } from "vitest";
import { poolClosure } from "@/content/pool-closure";
import { topchanClosure } from "@/content/topchan-closure";
import { amenitiesBrief, promoBrief, venueCore } from "@/lib/venue-facts";
import { venueTopic } from "@/lib/venue-topics";

/*
 * Аудит 09.12.2026: бассейн и топчаны закрыты до сезона, а справки консьержа
 * отдавали их как работающие — «на территории: бассейн… мангал и казан в
 * аренду» строкой ниже «⛔ закрыто», тариф бассейна и ссылку на его заявку,
 * топчан за 300 000 и «бассейн — всем гостям» в том, что входит в проживание.
 */
describe("закрытое до сезона в справках не предлагается", () => {
  it.runIf(poolClosure.closed)("бассейн: тарифа, заявки и «входит в проживание» нет нигде", () => {
    const pool = venueTopic("pool");
    expect(pool).toMatch(/^БАССЕЙН ЗАКРЫТ до летнего сезона/);
    expect(pool).not.toMatch(/nomera\/pool|сум/);
    for (const text of [venueCore(), venueTopic("extras"), venueTopic("rooms")]) {
      expect(text).not.toMatch(/бассейн 680|nomera\/pool|бассейн — всем гостям|БАССЕЙН ВОКРУГ ПРОЖИВАНИЯ|ПРАВИЛА БАССЕЙНА/);
    }
  });

  it.runIf(topchanClosure.closed)("топчан, мангал и казан: цен и заявки нет, в «на территории» их нет", () => {
    for (const text of [venueCore(), venueTopic("extras")]) {
      expect(text).not.toMatch(/\/topchan|Аренда мангала|Аренда казана|мангал и казан в аренду|топчаны с курпачами/);
    }
    expect(venueTopic("extras")).toMatch(/Мангал, казан, дрова и уголь сейчас не предлагаются/);
    expect(venueCore()).toMatch(/- На территории: всесезонная тюбинг-горка, ресторан «Сазанчик»/);
  });

  it("устаревшее «меню летнего ресторана… цен у тебя нет» ушло — цены в lookup_facts('menu')", () => {
    expect(venueTopic("extras")).not.toMatch(/МЕНЮ ЛЕТНЕГО РЕСТОРАНА|ЦЕНЫ НА БЛЮДА/);
    expect(venueTopic("extras")).toMatch(/lookup_facts\('menu'\)/);
  });

  it("документы при заселении и туристский сбор — как в оферте (пп. 4.3, 5.1.5)", () => {
    expect(venueCore()).toMatch(/паспорт или ID-карта каждого \(дети-граждане РУз до 14 лет — свидетельство о рождении\)/);
    expect(venueTopic("rooms")).toMatch(/граждане Узбекистана с 14 лет — паспорт или ID-карту, до 14 лет — свидетельство о рождении/);
    // До 10.12.2026 «дети до 16 лет не платят» не было ни в оферте, ни на сайте —
    // и строку убрали. Источник появился: Роман, сверка консьержа 10.12.2026,
    // п. 1 (рабочий контекст, раздел 8) — дети-иностранцы до 16 лет освобождены.
    for (const text of [venueCore(), venueTopic("rooms")]) expect(text).toMatch(/до 16 лет/i);
    expect(venueCore()).toMatch(/44 000 сум за ночь с человека/);
    expect(venueCore()).not.toMatch(/61 800/);
  });

  it("ранняя бронь: срока «по 31.03.2027» нет, про субботу — как в расчёте цены", () => {
    for (const text of [promoBrief(), venueTopic("promo")]) {
      expect(text).not.toMatch(/31\.03\.2027/);
      // С 10.12.2026 скидку на остальные ночи брони считает код (stay-quote) —
      // справка говорит то же, а не «подтвердит администратор».
      expect(text).toMatch(/на остальные ночи брони действует/);
      expect(text).toMatch(/итоговая сумма со скидкой, без разбивки/);
    }
  });

  it("удобства юрты — по карточке владельца, без кухни", () => {
    expect(amenitiesBrief()).toMatch(/- Юрта: [^\n]*тёплый пол[^\n]*\. Кухни и плиты в списке нет — не обещай\./i);
  });
});
