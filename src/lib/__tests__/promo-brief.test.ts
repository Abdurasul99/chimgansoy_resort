import { describe, expect, it } from "vitest";
import { money, promoBrief } from "@/lib/venue-facts";
import { venueTopic } from "@/lib/venue-topics";
import { promotions } from "@/content/promotions";

/**
 * Краткие акции для консьержа на сайте — lookup_facts('promo').
 *
 * 03.12.2026 «Какие сейчас у вас акции?» падал целиком: акции жили только в
 * справке rooms (~2 200 токенов), а она вместе с подсказкой (~6 100) и бюджетом
 * ответа (900) не влезает в минутную квоту Groq (8 000) — 413.
 */
describe("promoBrief — акции коротко", () => {
  const ny = promotions.find((p) => p.slug === "new-year-package")!;

  it("влезает в остаток квоты второго прохода и на узбекской подсказке", () => {
    // Узбекская подсказка ~6 330 токенов: на справку остаётся ~1 500 знаков.
    expect(promoBrief("2026-12-03").length).toBeLessThan(1_500);
  });

  it("до 31.12 — новогодний пакет с ценами за весь пакет", () => {
    const text = promoBrief("2026-12-03");
    expect(text).toContain(ny.title.ru);
    for (const row of ny.packagePrices!) expect(text).toContain(money(row.amount));
    expect(text).toMatch(/Скидки на пакет не действуют/);
  });

  it("после срока пакета его нет", () => {
    expect(promoBrief("2027-01-05")).not.toContain(ny.title.ru);
  });

  it("раннее бронирование и день рождения — с условиями", () => {
    const text = promoBrief("2026-12-03");
    expect(text).toMatch(/−10%.*15–30 дней.*−15%/);
    expect(text).toMatch(/День Рождения.*3 дня до и 3 дня после/);
    // Владелец, 12.12.2026: 15% — на одну ночь брони, остальные — обычный тариф.
    expect(text).toMatch(/День Рождения.*ОДНУ ночь.*остальные ночи — по обычному тарифу/);
  });

  it("снятые акции не предлагает", () => {
    const text = promoBrief("2026-12-03");
    expect(text).not.toMatch(/• «2\+1»/);
    expect(text).toMatch(/Акции «2\+1», «Всё включено», «Выходной без спешки» закончились/);
    // Справку модель пересказывает почти дословно — указаний ей здесь быть не должно
    // (04.12.2026 гость прочитал «…сейчас НЕ действуют — не предлагай»).
    expect(text).not.toMatch(/не предлагай|не называй|не говори/i);
  });

  it("новогодний пакет называет юрту — с 07.12.2026 она продаётся (рабочий контекст Романа, 05.12)", () => {
    // До 07.12 владелец велел юрту не упоминать, и здесь стояло not.toMatch(/юрт/).
    const text = promoBrief("2026-12-08");
    expect(text).toMatch(/юрта на 2 — 14 000 000 сум/);
    expect(text).toMatch(/Без возврата и переноса/);
  });

  it("консьерж получает её по теме promo", () => {
    expect(venueTopic("promo")).toBe(promoBrief());
  });
});
