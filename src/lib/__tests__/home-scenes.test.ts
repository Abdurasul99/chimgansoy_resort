import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { activitySlugs } from "@/content/activity-slugs";
import { cabinOccupancy, stayRules } from "@/content/pricing";
import { DAY_STOPS, HERO_SCENES_SUMMER, HERO_SCENES_WINTER, STAY_SCENES } from "@/content/scenes";
import sharp from "sharp";
import { resortImages } from "@/content/images";
import { STAGE_PHONE, bookingView, dayView, heroScenes, heroView, manifestText, stayText, stayViews } from "@/lib/home-scenes";
import { resolvePricing } from "@/lib/pricing-resolve";
import { money } from "@/lib/tariff";

/** Главная «по сценам» (30.12.2026): кадры, живые цены и три языка. */
const locales = ["ru", "uz", "en"] as const;
const live = resolvePricing({});

const strings = (v: unknown): string[] =>
  typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : [];

describe("первый экран", () => {
  it("зимой — заснеженные кадры, с марта — летние", () => {
    expect(heroScenes("2026-12-30")).toBe(HERO_SCENES_WINTER);
    expect(heroScenes("2027-02-28")).toBe(HERO_SCENES_WINTER);
    expect(heroScenes("2027-03-01")).toBe(HERO_SCENES_SUMMER);
  });

  it("вертикальные кадры для телефона лежат в public", () => {
    for (const s of [...HERO_SCENES_WINTER, ...HERO_SCENES_SUMMER]) {
      if (s.phone) expect(existsSync(join(process.cwd(), "public", s.phone)), s.phone).toBe(true);
    }
  });

  it("про багги и санки не обещаем, если их скрыли в панели", () => {
    for (const locale of locales) expect(heroView(locale, []).copy.sub).not.toMatch(/багги|baggi|bugg/i);
  });
});

describe("домики", () => {
  it("у каждого лежачего кадра сцены есть вертикальная вырезка для телефона", async () => {
    const dir = join(process.cwd(), "public");
    const keys = STAY_SCENES.flatMap((s) => [s.inside, ...(s.entry.kind === "door" ? [s.entry.winter.image, s.entry.summer.image] : [])]);
    for (const key of keys) {
      const src = resortImages[key].localSrc ?? resortImages[key].src;
      const { width = 0, height = 0 } = await sharp(join(dir, src)).metadata();
      if (width <= height) continue;
      const name = src.split("/").pop()!.replace(/\.\w+$/, ".jpg");
      expect(STAGE_PHONE.has(name), `${name}: запустите scripts/make-stage-phone.js и впишите в STAGE_PHONE`).toBe(true);
      expect(existsSync(join(dir, "images/resort/stage-phone", name)), name).toBe(true);
    }
  });

  it("три двери, у юрты вместо фасада — купол", () => {
    expect(STAY_SCENES.map((s) => s.slug)).toEqual(["glamping", "cottage", "yurt"]);
    expect(stayViews("ru", {}).map((s) => Boolean(s.door))).toEqual([true, true, false]);
  });

  it("цена из движка попадает на дверь, без неё — запасная из rooms.ts", () => {
    const [glamping, chalet] = stayViews("ru", { glamping: 1_234_000 });
    expect(glamping.price.replace(/\s/g, " ")).toContain("1 234 000");
    expect(chalet.price).not.toBe("");
  });

  it("гостей в календаре — не больше, чем пускают в домик", () => {
    for (const r of bookingView("ru", stayViews("ru", {})).rooms) {
      expect(r.maxGuests).toBe(cabinOccupancy[r.slug].max);
      expect(r.base).toBeLessThanOrEqual(r.maxGuests);
    }
  });
});

describe("один день в горах", () => {
  it("цены активностей — из прайса, а не из текста", () => {
    const patched = resolvePricing({ "topchan.rent": 313_131 });
    const topchan = dayView("ru", patched, activitySlugs).stops.find((s) => s.id === "topchan");
    if (topchan) expect(topchan.gold.join()).toContain(money(313_131));
    for (const slug of activitySlugs) {
      const stop = dayView("ru", live, activitySlugs).stops.find((s) => s.id === slug)!;
      expect(stop.gold).toHaveLength(live.activities[slug].length);
      expect(stop.note, `${slug}: техника показана иллюстрацией`).toBeTruthy();
    }
  });

  it("скрытая активность уходит из ленты", () => {
    const ids = dayView("ru", live, ["sanki"]).stops.map((s) => s.id);
    expect(ids).toContain("sanki");
    expect(ids).not.toContain("buggy");
    expect(ids).not.toContain("snezhok");
  });

  it("время названо только у завтрака: часов активностей владелец не давал", () => {
    for (const s of dayView("ru", live, activitySlugs).stops) {
      expect(s.time, s.id).toBe(s.id === "breakfast" ? stayRules.breakfast : null);
    }
  });

  it("видео лежит в public", () => {
    for (const d of DAY_STOPS) if (d.video) expect(existsSync(join(process.cwd(), "public", d.video)), d.video).toBe(true);
  });
});

describe("тексты сцен", () => {
  const view = (locale: (typeof locales)[number]) => {
    const stays = stayViews(locale, {});
    return [heroView(locale, activitySlugs), manifestText(locale), stays, stayText(locale), dayView(locale, live, activitySlugs), bookingView(locale, stays)];
  };

  it("узбекская и английская версии — без кириллицы", () => {
    for (const locale of ["uz", "en"] as const) {
      for (const s of strings(view(locale))) expect(s).not.toMatch(/[а-яё]/i);
    }
  });

  it("условия отмены в календаре — первые три ступени Политики возврата", () => {
    for (const locale of locales) expect(bookingView(locale, stayViews(locale, {})).steps).toHaveLength(3);
  });
});
