/** Партнёрские ставки, тексты зон и подборка роликов: цифры на страницах не должны расходиться. */
import { describe, expect, it } from "vitest";
import { mapPoints } from "../partners-map";
import { RATES, selectedRateTotals } from "../partners-offer";
import { REELS, REEL_CATEGORIES, sumViews } from "../partners-instagram";
import { EVENT_STOPS } from "../partners-events";
import { ZONES } from "../partners-zones";

describe("ставки первых партнёров", () => {
  it("ставка на 40% ниже плановой, если плановая указана; итог = ставка × количество × срок", () => {
    for (const r of RATES) {
      if (r.planned) expect(r.monthly / r.planned, r.id).toBeCloseTo(0.6, 10);
      expect(selectedRateTotals([r.id]).monthly * r.months, r.id).toBe(r.total);
    }
  });

  it("пикник-зона — 150 млн за 6 месяцев за всю локацию", () => {
    const { monthly, total } = selectedRateTotals(["topchan"]);
    expect([monthly, total]).toEqual([25_000_000, 150_000_000]);
  });

  it("выгода — разница с плановыми ставками", () => {
    const all = selectedRateTotals(RATES.map((r) => r.id));
    expect(all.zones).toBe(13);
    expect(all.total).toBe(1_220_400_000);
    expect(all.saving).toBe(713_600_000);
  });
});

describe("карта мероприятия", () => {
  it("охватывает точки плана без повторов, у каждой остановки есть фото или рисунок", () => {
    const used = EVENT_STOPS.flatMap((s) => s.points);
    expect([...used].sort()).toEqual(mapPoints.map((p) => p.id).sort());
    for (const s of EVENT_STOPS) expect(Boolean(s.photo) !== Boolean(s.art), s.key).toBe(true);
  });
});

describe("зоны и ролики", () => {
  it("у каждой точки карты есть полное описание", () => {
    expect(Object.keys(ZONES).sort()).toEqual(mapPoints.map((p) => p.id).sort());
    for (const z of Object.values(ZONES)) expect(z.directions.length).toBeGreaterThanOrEqual(3);
    for (const z of Object.values(ZONES)) expect(z.mix.length).toBeGreaterThanOrEqual(2);
  });

  it("ролики не повторяются, сумма тюбинга совпадает с текстом «11 роликов, около 6,6 млн»", () => {
    expect(new Set(REELS.map((r) => r.id)).size).toBe(REELS.length);
    for (const c of REEL_CATEGORIES) expect(REELS.some((r) => r.category === c.key), c.key).toBe(true);
    const tubing = REELS.filter((r) => r.category === "tubing");
    expect(tubing).toHaveLength(11);
    expect(sumViews(tubing)).toBe(6_600_000);
    expect(ZONES.tubing.frame).toContain("6,6 млн");
  });
});
