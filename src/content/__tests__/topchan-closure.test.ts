/**
 * Выключатель топчанов. 30.12.2026 они снова открыты (прайс на активности,
 * 500 000 сум), поэтому «закрыто» проверяется здесь подменой флага: когда их
 * снова закроют, всё ниже должно сработать само.
 *
 * Топчаны закрыты оператором 12.10.2026 («отключить бассейн и топчан из поля
 * видимости») — проверяем, что их не видно и не продают нигде, где их может
 * встретить гость: меню, подвал, вопросы перед поездкой, брифинги ИИ.
 */
import { describe, expect, it, vi } from "vitest";

vi.mock("@/content/topchan-closure", async (orig) => {
  const real = await orig<typeof import("@/content/topchan-closure")>();
  return { ...real, topchanClosure: { ...real.topchanClosure, closed: true } };
});

import { topchanClosure } from "@/content/topchan-closure";
import { poolClosure } from "@/content/pool-closure";
import { mainNavigation, footerNavigation } from "@/content/navigation";
import { faqItems } from "@/content/faq";
import { activitySlugs } from "@/content/activity-slugs";
import { dayView, heroView, manifestText, stayText, stayViews } from "@/lib/home-scenes";
import { resolvePricing } from "@/lib/pricing-resolve";
import { money, venueFacts, venueCore } from "@/lib/venue-facts";

const flat = (items: unknown): string => JSON.stringify(items);

describe("топчаны закрыты", () => {
  it("флаг включён — остальные проверки имеют смысл только при нём", () => {
    expect(topchanClosure.closed).toBe(true);
  });

  it("ни меню, ни подвал не ведут к топчану, пикник-зоне и мангалу", () => {
    for (const nav of [mainNavigation, footerNavigation]) {
      const s = flat(nav);
      expect(s).not.toContain('"/topchan"');
      expect(s).not.toContain("/services/picnic-zone");
      expect(s).not.toContain("/services/outdoor-cooking");
    }
  });

  it("«можно приехать на день» не продаёт топчан и не называет его цену", () => {
    const patched = resolvePricing({ "topchan.rent": 313_131 });
    const day = faqItems(patched).find((i) => i.question.ru.startsWith("Можно приехать на день"))!;
    for (const locale of ["ru", "uz", "en"] as const) {
      expect(day.answer[locale], locale).not.toContain(money(313_131));
    }
    // «Из поля видимости» (оператор, 12.10.2026): ответ о топчане молчит совсем.
    for (const locale of ["ru", "uz", "en"] as const) {
      expect(day.answer[locale], locale).not.toMatch(/топчан|top(?:ch|ç)an|пикник|piknik|picnic/i);
      expect(day.answer[locale], locale).not.toMatch(/ {2}/);
    }
  });

  it("оба брифинга ИИ знают, что топчаны закрыты, и не зовут к ним", () => {
    for (const text of [venueFacts(), venueCore()]) {
      expect(text).toContain("ТОПЧАНЫ И ПИКНИК-ЗОНА ЗАКРЫТЫ ДО НОВОГО СЕЗОНА");
      // Закрытый бассейн больше не отсылает к закрытым топчанам.
      if (poolClosure.closed) expect(text).not.toMatch(/предлож\S* топчан/i);
    }
  });

  it("сцены главной не зовут к топчану, в пикник-зону и бассейн", () => {
    for (const locale of ["ru", "uz", "en"] as const) {
      const day = dayView(locale, resolvePricing({}), activitySlugs);
      expect(day.stops.map((x) => x.id), locale).not.toContain("topchan");
      const s = JSON.stringify([day, heroView(locale, activitySlugs).copy, manifestText(locale), stayText(locale), stayViews(locale, {})]);
      expect(s, locale).not.toMatch(/топчан|пикник|piknik|picnic/i);
      if (poolClosure.closed) expect(s, locale).not.toMatch(/680 м²|680 m²|бассейн|basseyn|\bpool\b/i);
    }
  });

  it("тексты для гостя есть на всех трёх языках", () => {
    for (const field of [topchanClosure.title, topchanClosure.text, topchanClosure.formError]) {
      for (const locale of ["ru", "uz", "en"] as const) expect(field[locale].length).toBeGreaterThan(10);
    }
  });
});
