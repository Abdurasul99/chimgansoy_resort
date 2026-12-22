/**
 * Партнёрские лендинг и панель: правила содержания (шапка partners-b2b.ts).
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import * as B2B from "../partners-b2b";
import { mapPoints } from "../partners-map";
import { INDUSTRIES } from "../partners-offer";
import { INDUSTRY_SCENES } from "../partners-industry-scenes";
import { PACKAGES, PACKAGE_KEYS, TRAFFIC } from "@/lib/partners/economics";

/** Все файлы, из которых собираются две страницы. */
function sources(): string[] {
  const files = ["src/content/partners-b2b.ts", "src/content/partners.ts", "src/lib/partners/economics.ts", "src/lib/partners/format.ts"];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.tsx?$/.test(name)) files.push(p);
    }
  };
  walk("src/components/partners");
  files.push("src/app/[locale]/partners/page.tsx", "src/app/[locale]/partners/detail/page.tsx", "src/app/[locale]/partners/events/page.tsx", "src/content/partners-events.ts");
  return files;
}

describe("партнёрские страницы — содержание", () => {
  it("у каждой локации есть сценарий для всех отраслей", () => {
    const pointIds = mapPoints.map((point) => point.id).sort();
    expect(Object.keys(INDUSTRY_SCENES).sort()).toEqual(pointIds);
    for (const id of pointIds) {
      for (const { key } of INDUSTRIES) expect(INDUSTRY_SCENES[id][key]?.trim(), `${id} / ${key}`).toBeTruthy();
    }
  });

  it("конкурентов по имени нет ни в текстах, ни в коде страниц", () => {
    for (const f of sources()) {
      expect(readFileSync(f, "utf8"), f).not.toMatch(/amirsoy|амирсо|amirsay/i);
    }
  });

  it("нет старых точечных цифр: 220 000, 250 000 за сезон, 4.8 ч, «в 10 раз дольше», −15 %", () => {
    const text = JSON.stringify(B2B);
    expect(text).not.toMatch(/220\s?000|4[.,]8\s?ч|в 10 раз|−15|-15\s?%/);
  });

  it("диапазоны владельца: 200–250 тыс. гостей и 5,5–7 часов", () => {
    expect(B2B.GUESTS_RANGE).toBe("200–250 тыс.");
    expect(B2B.HOURS_RANGE).toBe("5,5–7");
    expect(B2B.SECONDS_RANGE).toBe("19 800–25 200");
    expect(TRAFFIC.guestsYear.min).toBe(200_000);
  });

  it("прайс показывает каждый пакет модели ровно один раз, с ценой из модели", () => {
    const rows = B2B.priceBlock.rows;
    expect(rows.map((r) => r.pkg).sort()).toEqual([...PACKAGE_KEYS].sort());
    const byPkg = Object.fromEntries(rows.map((r) => [r.pkg, r.price]));
    expect(byPkg.title).toBe("1 037,5 млн сум / год");
    expect(byPkg.z4).toBe("364,1 млн сум / сезон");
    expect(byPkg.z6).toBe("185,5 млн сум / сезон");
    expect(byPkg.map).toBe("240 млн сум / год");
    expect(byPkg.contour).toBe("от 60 млн сум / год");
  });

  it("точки карты: пакет существует, сезонный пакет — только у летних точек", () => {
    for (const p of mapPoints) {
      if (!p.pkg) continue;
      expect(PACKAGES[p.pkg], p.id).toBeDefined();
      // Сезонный пакет — только у летних точек (летние могут входить и в годовой титульный).
      if (PACKAGES[p.pkg].period === "сезон") expect(p.season, p.id).toBe("summer");
    }
    expect(new Set(mapPoints.map((p) => p.id)).size).toBe(mapPoints.length);
  });

  it("убранных владельцем объектов нет: гондола, сервис-центр, магазин, апарт-отель", () => {
    const files = [...sources(), "src/content/partners-map.ts"];
    for (const f of files) {
      expect(readFileSync(f, "utf8"), f).not.toMatch(/гондол|канатн|сервис-центр|магазин|апарт/i);
    }
  });

  it("сценарий каждой отрасли открывает существующий пакет", () => {
    for (const [k, card] of Object.entries(B2B.industries.items)) expect(PACKAGES[card.pkg], k).toBeDefined();
  });

  it("«7» не путается: платежи — у гостя, транши — у партнёра", () => {
    const text = JSON.stringify(B2B);
    expect(text).not.toMatch(/7 платежей за сезон/);
    expect(text).toMatch(/7 траншей/);
  });
});
