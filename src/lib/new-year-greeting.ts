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
    // Часы гостя могут врать: поправку по часам сервера ставит syncClock().
    const t = real + (Number(shift) || Number(d.getAttribute("data-clock")) || 0);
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
  const d = document.documentElement;
  return NEW_YEAR_MIDNIGHT - Date.now() - (Number(d.getAttribute("data-ng")) || Number(d.getAttribute("data-clock")) || 0);
}

/**
 * Сверка с часами сервера (владелец, 30.12.2026: «таймер должен строго
 * работать по ташкентскому времени»). Полночь задана моментом, а не временем
 * суток, поэтому часовой пояс гостя роли не играет, — но сам «сейчас» браузер
 * берёт из телефона, и сбитые часы сдвигали бы отсчёт. Поправка пишется в
 * data-clock на <html>. Заголовок Date — с точностью до секунды, поэтому
 * расхождение меньше полутора секунд — не расхождение. Нет сети — считаем по
 * часам телефона, как раньше.
 */
export async function syncClock(): Promise<void> {
  try {
    const sent = Date.now();
    const res = await fetch("/icon.svg", { method: "HEAD", cache: "no-store" });
    const got = Date.now();
    const server = Date.parse(res.headers.get("date") ?? "");
    if (!Number.isFinite(server) || Math.abs(got - sent) > 10_000) return;
    const off = Math.round(server + 500 - (sent + got) / 2);
    document.documentElement.setAttribute("data-clock", String(Math.abs(off) > 1500 ? off : 0));
  } catch {
    // Без сверки таймер идёт по часам устройства.
  }
}

/** Строка для <script> в <head>. */
export const newYearScript = `(${applyNewYear.toString()})(${JSON.stringify(NEW_YEAR_COUNTDOWN_FROM)},${NEW_YEAR_MIDNIGHT},${JSON.stringify(NEW_YEAR_GREETING_UNTIL)});`;
