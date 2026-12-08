import { afterEach, describe, expect, it, vi } from "vitest";
import { checkAvailability } from "@/lib/exely";

/*
 * Код типа из движка Exely → имя, по которому сайт узнаёт домик.
 *
 * До 07.12.2026 юрта (5085311) приходила как «Номер»: её не было в справочнике,
 * и консьерж видел в живых ценах безымянный «Номер» за 1 900 000.
 */
function stay(code: string, price: number) {
  return { room_types: [{ code, placements: [{ price_after_tax: price }] }] };
}

describe("checkAvailability — имена типов", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("5085311 — «Юрта», рядом с глэмпингом и шале", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            room_stays: [stay("5075760", 1_700_000), stay("5075761", 3_400_000), stay("5085311", 1_900_000)],
            services: [],
          }),
        ),
      ),
    );
    const res = await checkAvailability({ checkin: "2026-12-21", adults: 2 });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.options).toEqual([
      { name: "Глэмпинг A-frame", price: 1_700_000 },
      { name: "Шале", price: 3_400_000 },
      { name: "Юрта", price: 1_900_000 },
    ]);
  });
});
