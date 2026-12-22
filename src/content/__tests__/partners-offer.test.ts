/** Партнёрские ставки, тексты зон и подборка роликов: цифры на страницах не должны расходиться. */
import { describe, expect, it } from "vitest";
import { mapPoints } from "../partners-map";
import { RATES, selectedRateTotals } from "../partners-offer";
import { REELS, REEL_CATEGORIES, sumViews } from "../partners-instagram";
import { ZONES } from "../partners-zones";

describe("ставки первых партнёров", () => {
  it("ставка на 40% ниже плановой, итог = ставка × количество × срок", () => {
    for (const r of RATES) {
      expect(r.monthly / r.planned, r.id).toBeCloseTo(0.6, 10);
      expect(selectedRateTotals([r.id]).monthly * r.months, r.id).toBe(r.total);
    }
  });

  it("выгода — разница с плановыми ставками", () => {
    const all = selectedRateTotals(RATES.map((r) => r.id));
    expect(all.zones).toBe(13);
    expect(all.total).toBe(1_286_400_000);
    expect(all.saving).toBe(857_600_000);
  });
});

describe("зоны и ролики", () => {
  it("у каждой точки карты есть полное описание", () => {
    expect(Object.keys(ZONES).sort()).toEqual(mapPoints.map((p) => p.id).sort());
    for (const z of Object.values(ZONES)) expect(z.directions.length).toBeGreaterThanOrEqual(3);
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
