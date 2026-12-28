/**
 * Новогодний первый экран: data-newyear на <html> — "count" (идёт отсчёт),
 * "eve" (31 декабря), "day" (с полуночи по 2 января), всё по Ташкенту. Тот же
 * приём, что у зимних украшений (winter-palette.ts): страницы собраны заранее,
 * поэтому дату считает браузер до первой отрисовки.
 *
 * Посмотреть заранее — перевести часы страницы, до закрытия вкладки:
 *   ?ng=31       вечер 31 декабря
 *   ?ng=polnoch  15 секунд до полуночи: видно, как всё срабатывает
 *   ?ng=1        1 января
 *   ?ng=0        обычная главная
 *
 * Функция встраивается строкой и должна быть самодостаточной (см. winter-palette.ts).
 */
import { NEW_YEAR_COUNTDOWN_FROM, NEW_YEAR_GREETING_UNTIL, NEW_YEAR_MIDNIGHT } from "@/content/season";

export function applyNewYear(from: string, midnight: number, until: string, now?: number) {
  try {
    const d = document.documentElement;
    const real = typeof now === "number" ? now : Date.now();
    let shift = "";
    try {
      const q = new URLSearchParams(location.search).get("ng");
      const at = q === "31" ? midnight - 5 * 3600e3 : q === "polnoch" ? midnight - 15e3 : q === "1" ? midnight + 12 * 3600e3 : 0;
      // Один раз на открытие страницы: иначе часы перевелись бы снова на каждом пересчёте.
      if (at && !d.hasAttribute("data-ng")) sessionStorage.setItem("cd-ng", String(at - real));
      else if (q === "0") sessionStorage.setItem("cd-ng", "off");
      shift = sessionStorage.getItem("cd-ng") || "";
      d.setAttribute("data-ng", shift);
    } catch {
      // Без sessionStorage (приватный режим) — просто по дате.
    }
    const t = real + (Number(shift) || 0);
    const day = new Date(t + 5 * 3600e3).toISOString().slice(0, 10);
    const on = shift !== "off" && day >= from && day <= until;
    const phase = !on ? "" : t >= midnight ? "day" : midnight - t <= 24 * 3600e3 ? "eve" : "count";
    if (phase) d.setAttribute("data-newyear", phase);
    else d.removeAttribute("data-newyear");
  } catch {
    // Праздничный экран — украшение: ошибка здесь не должна мешать странице.
  }
}

/** Пересчитать на открытой странице; возвращает фазу. */
export function refreshNewYear(): string | null {
  applyNewYear(NEW_YEAR_COUNTDOWN_FROM, NEW_YEAR_MIDNIGHT, NEW_YEAR_GREETING_UNTIL);
  return document.documentElement.getAttribute("data-newyear");
}

/** Сколько осталось до полуночи, мс, — с учётом переведённых для показа часов. */
export function untilNewYear(): number {
  return NEW_YEAR_MIDNIGHT - Date.now() - (Number(document.documentElement.getAttribute("data-ng")) || 0);
}

/** Строка для <script> в <head>. */
export const newYearScript = `(${applyNewYear.toString()})(${JSON.stringify(NEW_YEAR_COUNTDOWN_FROM)},${NEW_YEAR_MIDNIGHT},${JSON.stringify(NEW_YEAR_GREETING_UNTIL)});`;
