/**
 * Багги, «Снежок», санки и топчан — «Прайс на активности», цены на 18.12.2026
 * (PDF владельца, 30.12.2026). Цифры прайса, их путь на каждую витрину и то,
 * чего в прайсе нет и что поэтому нельзя обещать.
 */
import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { activities, activitySafety, getActivity } from "@/content/activities";
import { activitySlugs } from "@/content/activity-slugs";
import { faqItems } from "@/content/faq";
import { resortImages } from "@/content/images";
import { footerNavigation } from "@/content/navigation";
import { policies } from "@/content/policies";
import { activityPricing } from "@/content/pricing";
import { services } from "@/content/services";
import { topchanClosure } from "@/content/topchan-closure";
import { buildSystemPrompt } from "@/lib/ai-context";
import { servicePrice } from "@/lib/activity-price";
import { resolvePricing } from "@/lib/pricing-resolve";
import { money as spaced } from "@/lib/tariff";
import { activityBrief, money, openDayServices, venueCore, venueFacts } from "@/lib/venue-facts";
import { hideTopchanPhotos, seasonImage, snowSeason } from "@/lib/winter-photos";

const LOCALES = ["ru", "uz", "en"] as const;

describe("прайс на активности", () => {
  it("цены и время — как в PDF", () => {
    const ride = [
      { minutes: 10, price: 100_000 },
      { minutes: 20, price: 200_000 },
      { minutes: 30, price: 250_000 },
    ];
    expect(activityPricing.buggy).toEqual(ride);
    expect(activityPricing.snezhok).toEqual(ride);
    expect(activityPricing.sanki).toEqual([
      { minutes: 30, price: 50_000 },
      { minutes: 60, price: 100_000 },
    ]);
  });

  it("у каждой активности три языка, две картинки на диске и место в каталоге", () => {
    expect(activities.map((a) => a.slug)).toEqual([...activitySlugs]);
    for (const a of activities) {
      for (const locale of LOCALES) {
        for (const s of [a.title, a.short, a.lead, a.description, a.bestFor, a.priceNote]) {
          expect(s[locale].length, `${a.slug} ${locale}`).toBeGreaterThan(2);
        }
        expect(a.highlights[locale]).toHaveLength(a.highlights.ru.length);
      }
      for (const key of [a.image, a.cardImage]) {
        const src = resortImages[key].src;
        expect(existsSync(path.join(process.cwd(), "public", src)), src).toBe(true);
      }
      expect(services.some((s) => s.slug === a.slug)).toBe(true);
      expect(JSON.stringify(footerNavigation)).toContain(`/services/${a.slug}`);
    }
    for (const locale of LOCALES) expect(activitySafety.items[locale]).toHaveLength(6);
  });

  it("часов работы у активностей нет в прайсе — нет и на сайте", () => {
    expect(JSON.stringify(activities)).not.toMatch(/\d{1,2}:\d{2}/);
  });

  it("полные правила опубликованы документом", () => {
    const doc = policies.find((p) => p.slug === "activity-rules");
    expect(doc).toBeTruthy();
    for (const locale of LOCALES) expect(doc!.title[locale].length).toBeGreaterThan(5);
  });

  it("карточка услуги печатает живую цену, а скрытая активность — ничего", () => {
    const live = resolvePricing({ "activity.sanki.30": 45_000 });
    expect(servicePrice("sanki", live, "ru")).toBe(`от ${spaced(45_000)} сум`);
    expect(servicePrice("sanki", live, "uz")).toBe(`${spaced(45_000)} sömdan`);
    expect(servicePrice("sanki", live, "en")).toBe(`from ${spaced(45_000)} UZS`);
    expect(servicePrice("topchan", live, "ru")).toBe(`${spaced(500_000)} сум`);
    live.activities.sanki = [];
    expect(servicePrice("sanki", live, "ru")).toBeUndefined();
    expect(getActivity("sanki")).toBeTruthy();
  });
});

describe("консьерж знает активности", () => {
  const live = resolvePricing({ "activity.buggy.10": 111_111 });

  it("оба брифинга и справка называют живую цену", () => {
    for (const text of [venueFacts(live), venueCore(live), activityBrief(live)]) {
      expect(text).toContain(money(111_111));
      expect(text).toMatch(/багги/i);
      expect(text).toMatch(/Снежок/);
      expect(text).toMatch(/санки/);
    }
    expect(activityBrief(live, "uz")).toContain("/uz/services");
    expect(openDayServices(live)).toContain("багги");
    expect(buildSystemPrompt("ru", live)).toContain(money(111_111));
  });

  it("часы работы и «с человека» справка отправляет уточнять, а не выдумывает", () => {
    expect(activityBrief(live)).toMatch(/не выдумывай/);
  });

  it("скрытую активность не предлагает", () => {
    const hidden = resolvePricing();
    hidden.activities = { buggy: [], snezhok: [], sanki: [] };
    for (const text of [venueFacts(hidden), venueCore(hidden), openDayServices(hidden)]) {
      expect(text).not.toMatch(/багги|Снежок/i);
    }
    expect(activityBrief(hidden)).toMatch(/не работают/);
    expect(JSON.stringify(faqItems(hidden))).not.toMatch(/багги|baggi|buggy/i);
  });

  it("топчан — одна цена, без «Пн–Чт / Пт–Вс»", () => {
    expect(topchanClosure.closed).toBe(false);
    for (const text of [venueFacts(), venueCore()]) {
      const line = text.split("\n").find((l) => l.startsWith("- ТОПЧАН:"))!;
      expect(line).toContain(money(500_000));
      expect(line).not.toMatch(/Пт–Вс/);
    }
  });
});

describe("зимние шапки меняются сами", () => {
  it("снег — с 1 декабря по конец февраля", () => {
    expect(snowSeason("2026-11-30")).toBe(false);
    expect(snowSeason("2026-12-01")).toBe(true);
    expect(snowSeason("2027-02-28")).toBe(true);
    expect(snowSeason("2027-03-01")).toBe(false);
    expect(seasonImage("winterAframes", "aframeLawnBanner", "2026-12-30")).toBe(resortImages.winterAframes);
    expect(seasonImage("winterAframes", "aframeLawnBanner", "2027-05-01")).toBe(resortImages.aframeLawnBanner);
    expect(typeof hideTopchanPhotos()).toBe("boolean");
  });
});
