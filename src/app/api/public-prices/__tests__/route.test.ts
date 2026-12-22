import { beforeEach, describe, expect, it, vi } from "vitest";

/*
 * /api/public-prices кормит визитку chimgandarbaza.uz/link/. 03.12.2026 сайт
 * показывал «от 1 700 000» за глэмпинг (минимум из Exely), а визитка — старые
 * 1 500 000: эндпоинт смотрел только на ручную цену из /admin/nomera, она
 * пустая, и визитка брала запасное число из своей разметки.
 */

type Live = { priceFrom?: number } | null;
const room = vi.hoisted(() => ({ glamping: null as Live, cottage: null as Live, yurt: null as Live }));
const engine = vi.hoisted(() => ({ prices: {} as Record<string, number>, fail: false }));

vi.mock("@/lib/rooms-live", () => ({
  getRoom: async (slug: "glamping" | "cottage" | "yurt") => room[slug],
}));
vi.mock("@/lib/room-price", () => ({
  getRoomPrices: async () => {
    if (engine.fail) throw new Error("exely down");
    return engine.prices;
  },
}));
vi.mock("@/lib/pricing-live", () => ({
  getPricing: async () => ({
    pool: { adult: { weekday: 100_000, weekend: 200_000 } },
    topchan: { weekday: 300_000, weekend: 400_000 },
    tubing: { packages: [{ price: 90_000 }, { price: 50_000 }] },
  }),
}));

import { GET } from "../route";

async function stay() {
  const res = await GET();
  return (await res.json()).stay as { glampingFrom: number | null; chaletFrom: number | null; yurtFrom: number | null };
}

describe("/api/public-prices — цена «от» для визитки", () => {
  beforeEach(() => {
    room.glamping = { priceFrom: undefined };
    room.cottage = { priceFrom: undefined };
    room.yurt = { priceFrom: undefined };
    engine.prices = {};
    engine.fail = false;
  });

  it("без ручной цены отдаёт ту же цену Exely, что карточки сайта", async () => {
    engine.prices = { glamping: 1_700_000, cottage: 3_400_000, yurt: 1_900_000 };
    expect(await stay()).toEqual({ glampingFrom: 1_700_000, chaletFrom: 3_400_000, yurtFrom: 1_900_000 });
  });

  it("ручная цена оператора из /admin/nomera главнее Exely", async () => {
    room.glamping = { priceFrom: 1_600_000 };
    engine.prices = { glamping: 1_700_000, cottage: 3_400_000 };
    expect(await stay()).toEqual({ glampingFrom: 1_600_000, chaletFrom: 3_400_000, yurtFrom: null });
  });

  it("если Exely молчит — null, а не выдуманное число", async () => {
    engine.fail = true;
    expect(await stay()).toEqual({ glampingFrom: null, chaletFrom: null, yurtFrom: null });
  });
});
