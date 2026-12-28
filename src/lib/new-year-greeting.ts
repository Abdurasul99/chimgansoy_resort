/**
 * Поздравление на первом экране: data-newyear="eve" 31 декабря, "day" — 1 и 2
 * января, по Ташкенту. Тот же приём, что у зимних украшений (winter-palette.ts):
 * страницы собраны заранее, поэтому дату считает браузер до первой отрисовки.
 *
 * Посмотреть заранее: ?ng=31 — как 31 декабря, ?ng=1 — как 1 января, ?ng=0 —
 * обычная главная. Выбор держится до закрытия вкладки (sessionStorage).
 *
 * Функция встраивается строкой и должна быть самодостаточной (см. winter-palette.ts).
 */
import { NEW_YEAR_EVE, NEW_YEAR_GREETING_UNTIL } from "@/content/season";

export function applyNewYearGreeting(eve: string, until: string, now?: number) {
  try {
    const d = document.documentElement;
    let preview: string | null = null;
    try {
      const q = new URLSearchParams(location.search).get("ng");
      if (q === "31" || q === "1" || q === "0") sessionStorage.setItem("cd-ng-preview", q);
      preview = sessionStorage.getItem("cd-ng-preview");
    } catch {
      // Без sessionStorage (приватный режим) — просто по дате.
    }
    const t = typeof now === "number" ? now : Date.now();
    const day = new Date(t + 5 * 3600 * 1000).toISOString().slice(0, 10);
    let phase = day === eve ? "eve" : day > eve && day <= until ? "day" : "";
    if (preview === "31") phase = "eve";
    else if (preview === "1") phase = "day";
    else if (preview === "0") phase = "";
    if (phase) d.setAttribute("data-newyear", phase);
    else d.removeAttribute("data-newyear");
  } catch {
    // Поздравление — украшение: ошибка здесь не должна мешать странице.
  }
}

/** Пересчитать на открытой странице: наступила полночь или гость вернулся на вкладку. */
export function refreshNewYearGreeting(): string | null {
  applyNewYearGreeting(NEW_YEAR_EVE, NEW_YEAR_GREETING_UNTIL);
  return document.documentElement.getAttribute("data-newyear");
}

/** Строка для <script> в <head>. */
export const newYearGreetingScript = `(${applyNewYearGreeting.toString()})(${JSON.stringify(NEW_YEAR_EVE)},${JSON.stringify(NEW_YEAR_GREETING_UNTIL)});`;
