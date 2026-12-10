import { describe, expect, it, vi } from "vitest";

/*
 * Юрта — добавлена 07.12.2026 по тексту владельца:
 *
 *   «Юрта · отдых на природе. Современный комфорт в традиционной юрте.
 *    Отдельная юрта с собственной террасой, видом на горы и прямым видом на
 *    закат. Рядом места для отдыха на открытом воздухе. до 3 с доплатой ·
 *    27,8 м² · цена из Exely».
 *
 * В Exely это тип 5085311 «Юрта» (28 м², максимум 3). Цена — живая, из движка,
 * как у глэмпинга и шале; если имя типа в движке и на сайте разойдутся, чип
 * «от … / ночь» молча пропадёт — это и проверяет последний тест.
 */

vi.mock("next/cache", () => ({
  unstable_cache: <T extends (...args: never[]) => unknown>(fn: T) => fn,
}));
vi.mock("@/lib/exely", () => ({
  checkAvailability: async () => ({
    ok: true,
    checkin: "2026-12-21",
    checkout: "2026-12-22",
    adults: 2,
    currency: "UZS",
    options: [
      { name: "Глэмпинг A-frame", price: 1_700_000 },
      { name: "Шале", price: 3_400_000 },
      { name: "Юрта", price: 1_900_000 },
    ],
    services: [],
  }),
}));

import { rooms, EXELY_ROOM_TYPE, roomCategories } from "@/content/rooms";
import { cabinOccupancy, stayRules } from "@/content/pricing";
import { getRoomPrices } from "@/lib/room-price";
import { resortImages } from "@/content/images";
import { albumCaption, photosFor } from "@/lib/assistant-media";
import { EMPTY } from "@/lib/site-overrides";

const yurt = rooms.find((r) => r.slug === "yurt")!;

describe("юрта — текст владельца, 07.12.2026", () => {
  it("есть в каталоге и открывает в Exely свой тип 5085311", () => {
    expect(yurt).toBeDefined();
    expect(yurt.available).not.toBe(false);
    expect(EXELY_ROOM_TYPE.yurt).toBe("5085311");
    expect(roomCategories.some((c) => c.id === "yurt")).toBe(true);
  });

  it("27,8 м², тариф на двоих, третье место за доплату", () => {
    expect(yurt.size).toEqual({ ru: "27,8 м²", uz: "27,8 m²", en: "27.8 m²" });
    expect(cabinOccupancy.yurt).toEqual({ base: 2, max: 3 });
    expect(yurt.capacity.ru).toBe("2 гостя, до 3 с доплатой");
  });

  it("«В номере» — список владельца, в его порядке", () => {
    expect(yurt.amenities.ru).toEqual([
      "Двуспальная кровать 180×200",
      "Зона отдыха с диваном",
      "Большая душевая комната",
      "Тёплый пол",
      "Кондиционер",
      "Телевизор",
      "Мини-бар",
      "Частная терраса с видом на горы и закат",
    ]);
  });

  it("«Входит в тариф» — список владельца; бассейна в нём нет", () => {
    expect(yurt.included!.map((p) => p.label.ru)).toEqual([
      `Завтрак ${stayRules.breakfast}`,
      "Тюбинг: спуск каждому гостю",
      "Частная терраса",
      "Кондиционер",
      "Тёплый пол",
      "Телевизор",
      "Душевая комната",
      "Бесплатная парковка",
      "Wi-Fi",
    ]);
    expect(yurt.included!.some((p) => p.pool)).toBe(false);
  });

  it("все три языка заполнены одинаковым числом строк", () => {
    for (const field of ["amenities", "features"] as const) {
      const n = yurt[field].ru.length;
      expect(yurt[field].uz, field).toHaveLength(n);
      expect(yurt[field].en, field).toHaveLength(n);
    }
    for (const perk of yurt.included!) {
      expect(perk.label.uz && perk.label.en, perk.label.ru).toBeTruthy();
    }
  });

  it("цена «от» берётся из Exely по имени типа «Юрта»", async () => {
    const prices = await getRoomPrices();
    expect(prices.yurt).toBe(1_900_000);
    expect(prices.glamping).toBe(1_700_000);
  });
});

describe("юрта — фото владельца, 10.12.2026", () => {
  const frames = [yurt.image, ...yurt.gallery].map((k) => resortImages[k]);

  it("только её собственные кадры: без заглушки и без кадров глэмпинга", () => {
    expect(yurt.image).toBe("yurtBedCrown");
    for (const f of frames) expect(f.src).toMatch(/^\/images\/resort\/yurt-2026-12\/yurt-[a-z-]+\.jpg$/);
    expect(new Set(frames.map((f) => f.src)).size).toBe(frames.length);
  });

  it("галерея страницы: ведущий кадр во всю ширину + чётное число по два", () => {
    expect(yurt.gallery).not.toContain(yurt.image);
    expect((yurt.gallery.length - 1) % 2).toBe(0);
  });

  it("на экране телевизора видео с огнём — в подписях это не камин", () => {
    const alts = frames.flatMap((f) => [f.alt.ru, f.alt.uz, f.alt.en]).join(" ");
    expect(alts).not.toMatch(/камин|kamin|fireplace|oçoq|ochoq/i);
  });

  it("бот на «фото юрты» шлёт кадр с куполом первым и подписывает без «снаружи»", () => {
    const album = photosFor("yurt", "ru", EMPTY);
    expect(album[0].url).toMatch(/yurt-bed-crown\.jpg$/);
    expect(album).toHaveLength(10);
    expect(album.every((p) => /\/yurt-2026-12\//.test(p.url))).toBe(true);
    expect(albumCaption("yurt", "ru")).toBe("Юрта — внутри и вид с террасы");
  });
});
