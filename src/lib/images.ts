import type { CSSProperties } from "react";
import type { ImageAsset } from "@/content/types";

function cssUrl(src: string) {
  return `url("${src.replaceAll('"', '\\"')}")`;
}

/**
 * Фоновые фото — через оптимизатор Next, а не исходным JPEG.
 *
 * До 18.11.2026 фон задавался исходным файлом: главная на телефоне сразу
 * скачивала 29 фото на 7 МБ (первый экран — 874 КБ), одинаковых для телефона
 * и большого экрана. Через /_next/image тот же кадр — AVIF/WebP нужной
 * ширины. Каждый размер кодируется на
 * сервере один раз и лежит в .next/cache/images (переживает выкладку:
 * chimgan-patch собирает на копии рабочей папки).
 *
 * Ширину выбирает CSS — правило [style*="--bg-sm"] в globals.css: до 640 px
 * берётся --bg-sm, шире — --bg-lg. Через оптимизатор идут только файлы из
 * public (/images/…): загрузки из панели (/blob/…) отдаёт nginx, Next их не
 * видит; внешние адреса не трогаем.
 *
 * QUALITY (30.12.2026, владелец: «сайт загружается очень долго»): 60 вместо 75
 * — файл легче на 40 %, на тех же снимках рядом разницы не видно. Значение
 * обязано быть в images.qualities (next.config.ts), иначе картинка — ошибка 400.
 */
const QUALITY = 60;
const WIDTH_SM = 1080;
const WIDTH_LG = 1920;

/**
 * Сколько места занимает фон на экране: [телефон до 640 px, шире]. По умолчанию
 * — весь экран; плиткам галерей столько не нужно: до 30.12.2026 квадратик в
 * 170 px скачивал тот же файл, что шапка страницы. Ширины — только из
 * стандартных для Next (deviceSizes), другие он не отдаёт.
 */
export const BG_TILE = [640, 828] as const;
export const BG_HALF = [828, 1200] as const;
type BgSize = readonly [phone: number, wide: number];
const BG_FULL: BgSize = [WIDTH_SM, WIDTH_LG];

function optimized(src: string, width: number) {
  return src.startsWith("/images/") ? `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=${QUALITY}` : src;
}

function layers(sources: string[], width: number) {
  return [...new Set(sources.filter(Boolean))].map((s) => cssUrl(optimized(s, width))).join(", ");
}

function backgroundVars(sources: string[], position?: string, size: BgSize = BG_FULL): CSSProperties {
  return {
    ["--bg-sm" as string]: layers(sources, size[0]),
    ["--bg-lg" as string]: layers(sources, size[1]),
    backgroundPosition: position ?? "center",
  } as CSSProperties;
}

/** Исходные адреса слоёв — для мест, где нужен сам файл, а не фон. */
export function imageLayer(image: ImageAsset) {
  const sources = image.localSrc ? [image.localSrc, image.src] : [image.src];
  return [...new Set(sources)].map(cssUrl).join(", ");
}

/**
 * Same background style, for a frame that carries a plain-string alt.
 *
 * Operator uploads have one caption, not three — imageStyle never reads alt
 * anyway, so this is the same function with an honest parameter type instead
 * of a fake LocalizedString wrapped around a single string.
 */
export function frameStyle(frame: { src: string; localSrc?: string; position?: string }, size?: BgSize): CSSProperties {
  return backgroundVars(frame.localSrc ? [frame.localSrc, frame.src] : [frame.src], frame.position, size);
}

export function imageStyle(image: ImageAsset, size?: BgSize): CSSProperties {
  return backgroundVars(image.localSrc ? [image.localSrc, image.src] : [image.src], image.position, size);
}

/** Адрес оптимизатора для файла из public; прочие адреса — как есть. */
export function optimizedSrc(src: string, width: number) {
  return optimized(src, width);
}

/**
 * Фон одним файлом (слайдшоу и т. п.) — те же --bg-sm/--bg-lg. `phone` — другой
 * кадр для экранов до 640 px (вертикаль вместо горизонтали).
 */
export function backgroundOf(src: string, position?: string, phone = src): CSSProperties {
  return { ...backgroundVars([src], position), ["--bg-sm" as string]: layers([phone], WIDTH_SM) } as CSSProperties;
}

/**
 * Кадр во всю ширину телефона. 90vw, а не 100: браузер берёт ближайшую ширину
 * СВЕРХУ, и на больших телефонах (430–440 px × 3) вместо 1200 выбирал 1920.
 */
export const PHONE_FULL = "90vw";

/** 384 — миниатюры, 828 и 1200 — телефоны (390 px × 3), 1920 — весь экран компьютера. */
const WIDTHS = [384, 640, 828, 1200, WIDTH_LG];

/**
 * Пропсы для <img>: AVIF/WebP нужной ширины через srcset вместо исходного
 * JPEG (кадры каталога домиков были по 300–600 КБ каждый). `sizes` — сколько
 * места картинка занимает на экране, браузер по нему выбирает вариант.
 */
export function responsiveImg(src: string, sizes: string): { src: string; srcSet?: string; sizes?: string } {
  if (!src.startsWith("/images/")) return { src };
  return {
    src: optimized(src, 1200),
    srcSet: WIDTHS.map((w) => `${optimized(src, w)} ${w}w`).join(", "),
    sizes,
  };
}
