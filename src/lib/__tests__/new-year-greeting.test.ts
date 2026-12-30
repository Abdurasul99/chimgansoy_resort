/** Новогодний первый экран: отсчёт, 31 декабря, полночь по Ташкенту, конец 2 января. */
import { afterEach, describe, expect, it, vi } from "vitest";
import { applyNewYear, newYearScript, refreshNewYear, syncClock, untilNewYear } from "../new-year-greeting";
import { NEW_YEAR_COUNTDOWN_FROM, NEW_YEAR_GREETING_UNTIL, NEW_YEAR_MIDNIGHT } from "@/content/season";
import { unitForm } from "@/content/new-year-greeting";

const html = document.documentElement;
const phase = () => html.getAttribute("data-newyear");
const run = (iso: string) => applyNewYear(NEW_YEAR_COUNTDOWN_FROM, NEW_YEAR_MIDNIGHT, NEW_YEAR_GREETING_UNTIL, new Date(iso).getTime());
/** Новое открытие страницы: <html> чистый, sessionStorage вкладки прежний. */
const open = (path: string) => {
  html.removeAttribute("data-ng");
  html.removeAttribute("data-clock");
  html.removeAttribute("data-newyear");
  window.history.replaceState({}, "", path);
};

afterEach(() => {
  open("/");
  sessionStorage.clear();
  vi.restoreAllMocks();
});

describe("новогодний первый экран", () => {
  it.each([
    ["2026-12-27T23:59:59+05:00", null],
    ["2026-12-28T00:00:00+05:00", "count"],
    ["2026-12-30T23:59:59+05:00", "count"],
    ["2026-12-31T00:00:00+05:00", "eve"],
    ["2026-12-31T23:59:59+05:00", "eve"],
    ["2027-01-01T00:00:00+05:00", "day"],
    ["2027-01-02T23:59:59+05:00", "day"],
    ["2027-01-03T00:00:00+05:00", null],
  ])("%s → %s", (iso, want) => {
    open("/ru");
    run(iso);
    expect(phase()).toBe(want);
  });

  it("полночь — ташкентская", () => {
    expect(new Date(NEW_YEAR_MIDNIGHT).toISOString()).toBe("2026-12-31T19:00:00.000Z");
  });

  it("?ng=polnoch переводит часы на 15 секунд до полуночи и дальше они идут", () => {
    const t0 = new Date("2026-12-28T12:00:00+05:00").getTime();
    const now = vi.spyOn(Date, "now").mockReturnValue(t0);
    const tick = () => applyNewYear(NEW_YEAR_COUNTDOWN_FROM, NEW_YEAR_MIDNIGHT, NEW_YEAR_GREETING_UNTIL);
    open("/ru?ng=polnoch");
    tick();
    expect(phase()).toBe("eve");
    expect(untilNewYear()).toBe(15_000);
    now.mockReturnValue(t0 + 15_000);
    tick();
    expect(phase()).toBe("day");
    // Переход по сайту без параметра — часы остаются переведёнными.
    open("/ru");
    tick();
    expect(phase()).toBe("day");
  });

  it("?ng=0 возвращает обычную главную", () => {
    open("/ru?ng=0");
    run("2027-01-01T12:00:00+05:00");
    expect(phase()).toBeNull();
  });

  describe("сверка с часами сервера", () => {
    const real = new Date("2026-12-31T23:59:30+05:00").getTime();
    const serverSays = (at: number) =>
      vi.stubGlobal("fetch", vi.fn(async () => ({ headers: new Headers({ date: new Date(at).toUTCString() }) })));
    afterEach(() => vi.unstubAllGlobals());

    it.each([
      ["спешат на 3 часа", 3 * 3600e3],
      ["отстают на сутки", -24 * 3600e3],
    ])("часы телефона %s — отсчёт всё равно ташкентский", async (_name, wrong) => {
      vi.spyOn(Date, "now").mockReturnValue(real + wrong);
      serverSays(real);
      open("/ru");
      await syncClock();
      expect(refreshNewYear()).toBe("eve");
      expect(Math.abs(untilNewYear() - 30_000)).toBeLessThanOrEqual(500);
    });

    it("верные часы не трогаем: Date сервера — только до секунды", async () => {
      vi.spyOn(Date, "now").mockReturnValue(real + 900);
      serverSays(real);
      open("/ru");
      await syncClock();
      expect(untilNewYear()).toBe(29_100);
    });

    it("нет сети — считаем по часам телефона", async () => {
      vi.spyOn(Date, "now").mockReturnValue(real);
      vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new Error("offline"))));
      open("/ru");
      await syncClock();
      expect(untilNewYear()).toBe(30_000);
    });
  });

  it("строка для <head> самодостаточна", () => {
    vi.spyOn(Date, "now").mockReturnValue(new Date("2027-01-01T09:00:00+05:00").getTime());
    new Function(newYearScript)();
    expect(phase()).toBe("day");
  });

  it("слова при числах", () => {
    expect([1, 2, 5, 11, 21, 22, 0].map((n) => unitForm("ru", 0, n))).toEqual(["день", "дня", "дней", "дней", "день", "дня", "дней"]);
    expect([1, 2].map((n) => unitForm("en", 1, n))).toEqual(["hour", "hours"]);
  });
});
