/** Поздравление на первом экране: 31 декабря — 2 января по Ташкенту, само. */
import { afterEach, describe, expect, it, vi } from "vitest";
import { applyNewYearGreeting, newYearGreetingScript } from "../new-year-greeting";
import { NEW_YEAR_EVE, NEW_YEAR_GREETING_UNTIL } from "@/content/season";

const phase = () => document.documentElement.getAttribute("data-newyear");
const run = (iso: string) => applyNewYearGreeting(NEW_YEAR_EVE, NEW_YEAR_GREETING_UNTIL, new Date(iso).getTime());
const visit = (path: string) => window.history.replaceState({}, "", path);

afterEach(() => {
  document.documentElement.removeAttribute("data-newyear");
  sessionStorage.clear();
  visit("/");
  vi.restoreAllMocks();
});

describe("поздравление на главной", () => {
  it.each([
    ["2026-12-30T23:59:59+05:00", null],
    ["2026-12-31T00:00:00+05:00", "eve"],
    ["2026-12-31T23:59:59+05:00", "eve"],
    ["2027-01-01T00:00:00+05:00", "day"],
    ["2027-01-02T23:59:59+05:00", "day"],
    ["2027-01-03T00:00:00+05:00", null],
  ])("%s → %s", (iso, want) => {
    visit("/ru");
    run(iso);
    expect(phase()).toBe(want);
  });

  it("?ng показывает заранее и держится до конца сессии", () => {
    visit("/ru?ng=31");
    run("2026-12-28T12:00:00+05:00");
    expect(phase()).toBe("eve");
    visit("/ru");
    run("2026-12-28T12:05:00+05:00");
    expect(phase()).toBe("eve");
    visit("/ru?ng=1");
    run("2026-12-28T12:06:00+05:00");
    expect(phase()).toBe("day");
    visit("/ru?ng=0");
    run("2027-01-01T12:00:00+05:00");
    expect(phase()).toBeNull();
  });

  it("строка для <head> самодостаточна", () => {
    vi.spyOn(Date, "now").mockReturnValue(new Date("2027-01-01T09:00:00+05:00").getTime());
    new Function(newYearGreetingScript)();
    expect(phase()).toBe("day");
  });
});
