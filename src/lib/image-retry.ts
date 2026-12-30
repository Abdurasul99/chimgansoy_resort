/**
 * Повторная загрузка фотографий, если сеть моргнула.
 *
 * 30.12.2026 в консоли владельца: ERR_NETWORK_CHANGED и ERR_NAME_NOT_RESOLVED
 * — телефон или ноутбук переключился между сетями, часть кадров не
 * загрузилась и осталась пустыми рамками до перезагрузки страницы. Браузер
 * сам такую картинку не перезапрашивает.
 *
 * Ошибки <img> не всплывают, но видны на погружении — один слушатель на окно
 * ловит все. Кадр пробуем ещё три раза с растущей паузой и сразу, когда сеть
 * вернулась. Файла правда нет — три лишних запроса, и всё. Чужие картинки
 * (карта, счётчики) не трогаем. Фоны из CSS — в lazy-backgrounds.ts.
 *
 * Встраивается строкой в <head> (layout.tsx): никаких импортов и внешних
 * переменных.
 */
export function imageRetry() {
  const w = window;
  if (!w.Map || !w.addEventListener) return;
  const waits = [1500, 5000, 15000];
  const broken = new Map<HTMLImageElement, number>();

  function again(el: HTMLImageElement) {
    if (!broken.has(el)) return;
    const src = el.getAttribute("src");
    if (!el.isConnected || !src || (el.complete && el.naturalWidth > 0)) {
      broken.delete(el);
      return;
    }
    // Тот же адрес, записанный заново, запускает загрузку с начала.
    el.setAttribute("src", src);
  }

  w.addEventListener(
    "error",
    function (e) {
      const el = e.target as HTMLImageElement;
      if (!el || el.nodeName !== "IMG" || !el.src || el.src.indexOf(location.origin + "/") !== 0) return;
      const n = broken.get(el) || 0;
      broken.set(el, n + 1);
      if (n < waits.length) w.setTimeout(again, waits[n], el);
    },
    true,
  );
  // «load» картинки до окна не доходит (так устроен DOM) — слушаем документ.
  document.addEventListener(
    "load",
    function (e) {
      if ((e.target as Element).nodeName === "IMG") broken.delete(e.target as HTMLImageElement);
    },
    true,
  );
  w.addEventListener("online", function () {
    broken.forEach(function (_n, el) {
      broken.set(el, 1);
      again(el);
    });
  });
}

/** Строка для <script> в <head>. */
export const imageRetryScript = `(${imageRetry.toString()})();`;
