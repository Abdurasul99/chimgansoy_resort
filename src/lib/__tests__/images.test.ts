import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import nextConfig from "../../../next.config";
import { BG_HALF, BG_TILE, backgroundOf, frameStyle, imageStyle, responsiveImg } from "@/lib/images";
import { resortImages } from "@/content/images";
import { HERO_SCENES_SUMMER, HERO_SCENES_WINTER } from "@/content/scenes";

/**
 * Фоны и <img> идут через оптимизатор Next (AVIF нужной ширины), а не
 * исходным JPEG — главная на телефоне скачивала 7–8.7 МБ (18.11.2026).
 */
const vars = (s: object) => s as Record<string, string>;

describe("lib/images — оптимизированные картинки", () => {
  it("фон из public — две ширины через /_next/image, q=60", () => {
    const s = vars(imageStyle({ src: "/images/resort/a b.jpg", alt: { ru: "", uz: "", en: "" } }));
    expect(s["--bg-sm"]).toBe(`url("/_next/image?url=${encodeURIComponent("/images/resort/a b.jpg")}&w=1080&q=60")`);
    expect(s["--bg-lg"]).toContain("&w=1920&q=60");
    expect(s.backgroundImage).toBeUndefined(); // ширину выбирает CSS-правило
  });

  it("загрузки из панели и внешние адреса — как есть", () => {
    expect(vars(frameStyle({ src: "/blob/rooms/x.jpg" }))["--bg-sm"]).toBe('url("/blob/rooms/x.jpg")');
    expect(vars(backgroundOf("https://example.com/x.jpg"))["--bg-lg"]).toBe('url("https://example.com/x.jpg")');
    expect(responsiveImg("/blob/x.jpg", "100vw")).toEqual({ src: "/blob/x.jpg" });
  });

  it("одинаковые localSrc и src — один слой, без двойной загрузки", () => {
    const s = vars(imageStyle({ src: "/images/x.jpg", localSrc: "/images/x.jpg", alt: { ru: "", uz: "", en: "" } }));
    expect(s["--bg-sm"].match(/url\(/g)).toHaveLength(1);
  });

  it("<img> получает srcset от миниатюры до полного экрана", () => {
    const p = responsiveImg("/images/x.jpg", "50vw");
    expect(p.srcSet?.split(", ").map((x) => x.split(" ")[1])).toEqual(["384w", "640w", "828w", "1200w", "1920w"]);
    expect(p.sizes).toBe("50vw");
  });

  it("плитке галереи — маленький файл, а не кадр во весь экран", () => {
    const s = vars(frameStyle({ src: "/images/x.jpg" }, BG_TILE));
    expect(s["--bg-sm"]).toContain("&w=640&");
    expect(s["--bg-lg"]).toContain("&w=828&");
  });

  it("качество и ширины разрешены оптимизатору — иначе вместо фото ошибка 400", () => {
    const p = responsiveImg("/images/x.jpg", "50vw");
    const urls = [p.src, ...p.srcSet!.split(", "), ...[BG_TILE, BG_HALF].flatMap((b) => Object.values(vars(frameStyle({ src: "/images/x.jpg" }, b))))];
    // Стандартные deviceSizes и imageSizes Next — в next.config.ts мы их не меняем.
    expect(nextConfig.images?.deviceSizes).toBeUndefined();
    const widths = [384, 640, 750, 828, 1080, 1200, 1920, 2048, 3840];
    for (const u of urls.filter((x) => x.includes("/_next/image"))) {
      expect(nextConfig.images?.qualities).toContain(Number(/&q=(\d+)/.exec(u)![1]));
      expect(widths).toContain(Number(/&w=(\d+)/.exec(u)![1]));
    }
  });

  it("новогодний снимок: предзагружаем те же файлы, что рисует new-year.css", () => {
    const css = readFileSync("src/components/new-year/new-year.css", "utf8");
    const hero = readFileSync("src/components/sections/Hero.tsx", "utf8");
    const inCss = new Set([...css.matchAll(/(aframe-winter-[\w-]+)\.avif/g)].map((m) => m[1]));
    const inHero = new Set([...hero.matchAll(/"(aframe-winter-[\w-]+)"/g)].map((m) => m[1]));
    expect(inHero).toEqual(inCss);
    for (const f of inCss) expect(() => readFileSync(`public/images/resort/new-year/${f}.avif`)).not.toThrow();
  });

  it("первый кадр главной — файл из public (его предзагружает страница)", () => {
    for (const scenes of [HERO_SCENES_WINTER, HERO_SCENES_SUMMER]) {
      const img = resortImages[scenes[0].image];
      expect((img.localSrc ?? img.src).startsWith("/images/")).toBe(true);
    }
  });
});
