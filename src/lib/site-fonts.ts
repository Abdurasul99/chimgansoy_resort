import { preload } from "react-dom";

/**
 * Шрифты сайта с нашего сервера (src/app/fonts.css) — вместо next/font/google,
 * на котором 14.12.2026 перестала собираться выкладка на сервере.
 *
 * Классы — на <html>: они задают --font-sans и --font-serif, как раньше
 * `sans.variable` и `serif.variable`. Предзагрузка — те же шесть файлов, что
 * предзагружал next/font (подмножества latin и cyrillic): заголовок первого
 * экрана набран Cormorant, и ждать, пока браузер дочитает CSS, ему незачем.
 */

export const SANS_CLASS = "site-font-sans";
export const SERIF_CLASS = "site-font-serif";

const DIR = "/fonts/v1";

export const SANS_PRELOAD = [`${DIR}/manrope-latin.woff2`, `${DIR}/manrope-cyrillic.woff2`];
export const SERIF_PRELOAD = [
  `${DIR}/cormorant-latin.woff2`,
  `${DIR}/cormorant-cyrillic.woff2`,
  `${DIR}/cormorant-italic-latin.woff2`,
  `${DIR}/cormorant-italic-cyrillic.woff2`,
];

/** Вызывать в layout (серверный компонент): React поднимет ссылки в <head>. */
export function preloadFonts(files: string[]): void {
  for (const href of files) preload(href, { as: "font", type: "font/woff2", crossOrigin: "" });
}
