/**
 * Зимняя палитра всего сайта: снег и лёд вместо бежевого (30.11.2026).
 *
 * Владелец: «этот бежевый цвет тоже адаптировать под снег… зимний полностью».
 * Зимний экран (/novyi-god) — тёмная ночь со своими цветами; остальные
 * страницы были кремовыми, и гость, перешедший с праздника в домик, попадал
 * в осень. Цвета сайта — переменные в globals.css, поэтому зима — это
 * атрибут data-season="winter" на <html> и блок переопределений под ним.
 *
 * Сроки — те же, что у зимней главной (WINTER_DEFAULT_FROM/UNTIL в
 * content/new-year.ts), по Ташкенту (UTC+5, без перехода на летнее время):
 * сменить даты в одном месте — и экран, и палитра поедут вместе.
 *
 * Почему скрипт в <head>, а не атрибут с сервера: страницы собираются заранее
 * и обновляются раз в несколько минут, а часть — только при выкатке; дата,
 * зашитая при сборке, держала бы бежевый после 1 декабря. Скрипт считает дату
 * в браузере до первой отрисовки — без вспышки старых цветов. <html> уже
 * принимает атрибуты до гидратации (suppressHydrationWarning в layout.tsx).
 *
 * Посмотреть заранее или выключить для проверки: ?zima=1 / ?zima=0 — выбор
 * держится до закрытия вкладки (sessionStorage).
 *
 * Партнёрский раздел (B2B) не перекрашивается — у него своя шапка и свой
 * порядок, его не трогаем.
 *
 * Функция встраивается строкой и должна быть самодостаточной: без внешних
 * переменных и импортов, синтаксис ES2019 (catch без переменной, как в lazy-backgrounds.ts).
 */
import { WINTER_DEFAULT_FROM, WINTER_DEFAULT_UNTIL } from "@/content/new-year";

export const WINTER_PREVIEW_PARAM = "zima";

export function winterPalette(from: string, until: string, now?: number) {
  try {
    const d = document.documentElement;
    // Партнёрский раздел — светлый, как был: снимаем и ночную палитру.
    if (/(^|\/)(partners|adminpartners)(\/|$)/.test(location.pathname)) {
      d.classList.remove("site-night");
      return;
    }
    let preview: string | null = null;
    try {
      const q = new URLSearchParams(location.search).get("zima");
      if (q === "1" || q === "0") sessionStorage.setItem("cd-winter-preview", q);
      preview = sessionStorage.getItem("cd-winter-preview");
    } catch {
      // Без sessionStorage (приватный режим) — просто по дате.
    }
    const t = typeof now === "number" ? now : Date.now();
    const day = new Date(t + 5 * 3600 * 1000).toISOString().slice(0, 10);
    const on = preview === "1" || (preview !== "0" && day >= from && day <= until);
    if (on) d.setAttribute("data-season", "winter");
    else d.removeAttribute("data-season");
  } catch {
    // Палитра — украшение: ошибка здесь не должна мешать странице.
  }
}

/** Строка для <script> в <head>. */
export const winterPaletteScript = `(${winterPalette.toString()})(${JSON.stringify(WINTER_DEFAULT_FROM)},${JSON.stringify(WINTER_DEFAULT_UNTIL)});`;
