import { describe, expect, it } from "vitest";
import { checkoutDays, checkoutStillValid, nextDayISO } from "@/lib/date-range";

describe("даты заезда и выезда", () => {
  it("следующий день — через границу месяца и года", () => {
    expect(nextDayISO("2026-12-08")).toBe("2026-12-09");
    expect(nextDayISO("2026-12-31")).toBe("2027-01-01");
    expect(nextDayISO("2027-02-28")).toBe("2027-03-01");
  });

  it("выехать можно в день, когда заезжает следующий гость, но не перепрыгнуть его бронь", () => {
    // ночь на 10-е занята: заезд 8-го → выезд 9-го и 10-го можно, 11-го уже нет
    const nights = { "2026-12-10": { price: null, free: false }, "2026-12-09": { price: 1_700_000, free: true } };
    const days = checkoutDays("2026-12-08", nights)!;
    expect(days["2026-12-09"].free).toBe(true);
    expect(days["2026-12-10"].free).toBe(true);
    expect(days["2026-12-11"].free).toBe(false);
    expect(days["2026-12-20"].free).toBe(false);
    // день заезда и раньше — не дни выезда
    expect(days["2026-12-08"]).toBeUndefined();
    // под днём выезда цены нет: эту ночь гость не берёт
    expect(days["2026-12-09"].price).toBeNull();
  });

  it("без заезда календарь выезда ничем не ограничен", () => {
    expect(checkoutDays("", {})).toBeUndefined();
  });

  it("выезд сбрасывается, если заезд передвинули на него или дальше", () => {
    expect(checkoutStillValid("2026-12-08", "2026-12-10")).toBe(true);
    expect(checkoutStillValid("2026-12-10", "2026-12-10")).toBe(false);
    expect(checkoutStillValid("2026-12-12", "2026-12-10")).toBe(false);
    expect(checkoutStillValid("2026-12-08", "")).toBe(true);
    const nights = { "2026-12-09": { price: null, free: false } };
    expect(checkoutStillValid("2026-12-08", "2026-12-11", nights)).toBe(false);
  });
});
