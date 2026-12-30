import { preload } from "react-dom";
import type { Locale } from "@/i18n/config";

/**
 * Шрифты сайта с нашего сервера (src/app/fonts.css) — вместо next/font/google,
 * на котором 14.12.2026 перестала собираться выкладка на сервере.
 *
 * Классы — на <html>: они задают --font-sans и --font-serif, как раньше
 * `sans.variable` и `serif.variable`. Предзагрузка — только то, чем набран
 * первый экран: заголовок — Cormorant, и ждать, пока браузер дочитает CSS, ему
 * незачем. Кириллица нужна лишь русской странице: до 30.12.2026 узбекская и
 * английская качали её зря. Остальное браузер берёт сам, когда встретит буквы.
 */

export const SANS_CLASS = "site-font-sans";
export const SERIF_CLASS = "site-font-serif";

const DIR = "/fonts/v1";

/** Панель: только текстовый шрифт, на двух алфавитах. */
export const SANS_PRELOAD = [`${DIR}/manrope-latin.woff2`, `${DIR}/manrope-cyrillic.woff2`];

/** Курсив — вторая строка заголовка. Латиница нужна и по-русски: цифры и «CHIMGAN DARBAZA». */
const FIRST_SCREEN: Record<Locale, string[]> = {
  ru: ["manrope-latin", "manrope-cyrillic", "cormorant-latin", "cormorant-cyrillic", "cormorant-italic-cyrillic"],
  // ş и ğ нового алфавита — в latin-ext.
  uz: ["manrope-latin", "manrope-latin-ext", "cormorant-latin", "cormorant-latin-ext", "cormorant-italic-latin"],
  en: ["manrope-latin", "cormorant-latin", "cormorant-italic-latin"],
};

export function fontsFor(locale: Locale): string[] {
  return FIRST_SCREEN[locale].map((name) => `${DIR}/${name}.woff2`);
}

/** Вызывать в layout (серверный компонент): React поднимет ссылки в <head>. */
export function preloadFonts(files: string[]): void {
  for (const href of files) preload(href, { as: "font", type: "font/woff2", crossOrigin: "" });
}
