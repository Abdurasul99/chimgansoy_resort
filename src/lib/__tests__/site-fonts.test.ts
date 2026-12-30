/**
 * Шрифты — с нашего сервера (src/app/fonts.css), не через next/font/google:
 * 14.12.2026 из-за него дважды подряд не собралась выкладка на сервере.
 */
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { locales } from "@/i18n/config";
import { SANS_PRELOAD, fontsFor } from "@/lib/site-fonts";

const ROOT = process.cwd();
const css = readFileSync(path.join(ROOT, "src/app/fonts.css"), "utf8");
const urls = [...css.matchAll(/url\("([^"]+)"\)/g)].map((m) => m[1]);
const file = (url: string) => path.join(ROOT, "public", url);

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) return name === "__tests__" ? [] : sources(p);
    return /\.(tsx?|css)$/.test(name) ? [p] : [];
  });
}

describe("шрифты сайта", () => {
  it("каждый файл из fonts.css лежит в public/ и это woff2", () => {
    expect(urls.length).toBe(16);
    for (const url of urls) {
      expect(url).toMatch(/^\/fonts\/v\d+\/[a-z-]+\.woff2$/);
      expect(existsSync(file(url)), url).toBe(true);
      expect(readFileSync(file(url)).subarray(0, 4).toString("latin1"), url).toBe("wOF2");
    }
  });

  it("предзагружаются файлы, которые есть в fonts.css", () => {
    for (const url of [...SANS_PRELOAD, ...locales.flatMap(fontsFor)]) expect(urls).toContain(url);
  });

  it("кириллицу заранее качает только русская страница, а ş и ğ — узбекская", () => {
    const has = (l: "ru" | "uz" | "en", s: string) => fontsFor(l).some((f) => f.includes(s));
    expect([has("ru", "cyrillic"), has("uz", "cyrillic"), has("en", "cyrillic")]).toEqual([true, false, false]);
    expect(has("uz", "latin-ext")).toBe(true);
  });

  it("кириллица, узбекская кириллица и латиница у обоих шрифтов, курсив у Cormorant", () => {
    for (const name of ["manrope", "cormorant", "cormorant-italic"]) {
      for (const subset of ["latin", "latin-ext", "cyrillic", "cyrillic-ext"]) {
        expect(urls).toContain(`/fonts/v1/${name}-${subset}.woff2`);
      }
    }
    expect(css).toMatch(/html\.site-font-sans\s*\{\s*--font-sans: "Manrope", "Manrope Fallback";/);
    expect(css).toMatch(/html\.site-font-serif\s*\{\s*--font-serif: "Cormorant", "Cormorant Fallback";/);
  });

  it("адрес шрифта не уводится на /ru/… — исключение в proxy", async () => {
    const { config } = await import("@/proxy");
    const re = new RegExp(`^${config.matcher[0]}$`);
    expect(re.test("/fonts/v1/manrope-latin.woff2")).toBe(false);
    expect(re.test("/ru")).toBe(true);
  });

  it("next/font/google в коде нет — сборка на сервере не ходит в Google", () => {
    const offenders = sources(path.join(ROOT, "src")).filter((p) => /from\s+["']next\/font\/google["']/.test(readFileSync(p, "utf8")));
    expect(offenders).toEqual([]);
  });
});
