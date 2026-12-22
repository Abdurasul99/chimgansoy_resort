/**
 * Зимняя палитра (снег вместо бежевого): включается сама в сезон зимней
 * главной, по дате в Ташкенте, и не трогает партнёрский раздел.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { winterPalette, winterPaletteScript } from "../winter-palette";
import { WINTER_DEFAULT_FROM, WINTER_DEFAULT_UNTIL } from "@/content/season";

const at = (iso: string) => new Date(iso).getTime();
const season = () => document.documentElement.getAttribute("data-season");

function visit(path: string) {
  window.history.replaceState({}, "", path);
}

afterEach(() => {
  document.documentElement.removeAttribute("data-season");
  sessionStorage.clear();
  visit("/");
  vi.restoreAllMocks();
});

describe("зимняя палитра", () => {
  it("включается в 00:00 1 декабря по Ташкенту, не раньше", () => {
    visit("/ru/nomera/chalet");
    winterPalette(WINTER_DEFAULT_FROM, WINTER_DEFAULT_UNTIL, at("2026-11-30T23:59:00+05:00"));
    expect(season()).toBeNull();
    winterPalette(WINTER_DEFAULT_FROM, WINTER_DEFAULT_UNTIL, at("2026-12-01T00:00:00+05:00"));
    expect(season()).toBe("winter");
  });

  it("держится по 10 января включительно и уходит 11-го", () => {
    visit("/uz/services");
    winterPalette(WINTER_DEFAULT_FROM, WINTER_DEFAULT_UNTIL, at("2027-01-10T23:59:00+05:00"));
    expect(season()).toBe("winter");
    winterPalette(WINTER_DEFAULT_FROM, WINTER_DEFAULT_UNTIL, at("2027-01-11T00:00:00+05:00"));
    expect(season()).toBeNull();
  });

  it("?zima=1 показывает зиму заранее — и держит её до конца сессии", () => {
    visit("/ru?zima=1");
    winterPalette(WINTER_DEFAULT_FROM, WINTER_DEFAULT_UNTIL, at("2026-11-30T12:00:00+05:00"));
    expect(season()).toBe("winter");
    document.documentElement.removeAttribute("data-season");
    visit("/ru/nomera/chalet");
    winterPalette(WINTER_DEFAULT_FROM, WINTER_DEFAULT_UNTIL, at("2026-11-30T12:05:00+05:00"));
    expect(season()).toBe("winter");
  });

  it("?zima=0 выключает её в сезон", () => {
    visit("/ru/nomera?zima=0");
    winterPalette(WINTER_DEFAULT_FROM, WINTER_DEFAULT_UNTIL, at("2026-12-15T12:00:00+05:00"));
    expect(season()).toBeNull();
  });

  it("партнёрский раздел не перекрашивается: ни зимы, ни ночной палитры", () => {
    for (const path of ["/ru/partners", "/partners/o/abc123", "/ru/adminpartners"]) {
      visit(path);
      document.documentElement.classList.add("site-night");
      winterPalette(WINTER_DEFAULT_FROM, WINTER_DEFAULT_UNTIL, at("2026-12-15T12:00:00+05:00"));
      expect(season(), path).toBeNull();
      expect(document.documentElement.classList.contains("site-night"), path).toBe(false);
    }
  });

  it("на адресе партнёров светлая и короткая ссылка без слова partners", () => {
    document.documentElement.classList.add("site-night");
    vi.stubGlobal("location", { hostname: "partners.chimgandarbaza.uz", pathname: "/ru/", search: "" });
    winterPalette(WINTER_DEFAULT_FROM, WINTER_DEFAULT_UNTIL, at("2026-12-15T12:00:00+05:00"));
    vi.unstubAllGlobals();
    expect(season()).toBeNull();
    expect(document.documentElement.classList.contains("site-night")).toBe(false);
  });

  it("строка для <head> самодостаточна и берёт даты из season.ts", () => {
    expect(winterPaletteScript).toContain(JSON.stringify(WINTER_DEFAULT_FROM));
    expect(winterPaletteScript).toContain(JSON.stringify(WINTER_DEFAULT_UNTIL));
    visit("/en/about");
    vi.spyOn(Date, "now").mockReturnValue(at("2026-12-20T09:00:00+05:00"));
    new Function(winterPaletteScript)();
    expect(season()).toBe("winter");
  });
});
