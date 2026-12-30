type GTagFunction = (command: string, ...args: unknown[]) => void;
type YmFunction = (counterId: number, action: string, ...args: unknown[]) => void;

declare global {
  interface Window {
    gtag?: GTagFunction;
    dataLayer?: unknown[];
    ym?: YmFunction;
  }
}

/**
 * Inlined at build time by Next, so this is a plain string in the client
 * bundle — no runtime lookup, and it is simply absent when unset.
 */
const YM_ID = process.env.NEXT_PUBLIC_YANDEX_METRICA_ID;

let lastPath: string | null = null;

/**
 * Переход внутри сайта — просмотр страницы для Метрики.
 *
 * Next меняет страницу без перезагрузки. GA4 такие переходы ловит сам, Метрика —
 * нет: init считает только первую страницу визита (замер 22.12.2026), поэтому
 * глубина просмотра была занижена, а отказы завышены. Первый вызов после
 * загрузки ничего не шлёт — эту страницу уже посчитал init.
 *
 * lastPath — на уровне модуля, не в ref: смена языка пересоздаёт layout.
 */
export function trackPageChange(path: string) {
  if (typeof window === "undefined" || path === lastPath) return;
  const from = lastPath;
  lastPath = path;
  if (from === null || !YM_ID || typeof window.ym !== "function") return;
  window.ym(Number(YM_ID), "hit", window.location.href, {
    referer: window.location.origin + from,
    title: document.title,
  });
}

/**
 * One funnel event, sent to every analytics tool that is switched on.
 *
 * Both destinations are optional and independent: GA4 fires if gtag loaded,
 * Metrica fires if a counter id is configured AND its tag loaded. Neither can
 * break the other, and with nothing configured this is a no-op.
 *
 * In Metrica these arrive as JavaScript-event goals, so the goal identifier
 * created in the Metrica UI must match `name` EXACTLY — a goal named anything
 * else silently never fires, and there is nothing in either UI to say why.
 * The complete current list, which is `grep -rho 'trackEvent("[a-z_]*'`:
 *
 *   clicks:  booking_cta_click · call_click · whatsapp_click ·
 *            telegram_click · instagram_click · map_click
 *   sent:    pool_request_submitted · topchan_request_submitted ·
 *            tubing_request_submitted · activity_request_submitted ·
 *            stay_request_submitted ·
 *            service_request_submitted · inquiry_submitted
 *   ресторан: restaurant_dish_view · restaurant_add_to_cart ·
 *            restaurant_checkout_start · restaurant_order_submitted ·
 *            restaurant_table_request_submitted
 *   главная:  home_calendar_dates — гость выбрал обе даты в календаре
 *
 * (This list previously ended in `booking_submitted`, which no code has ever
 * sent — the three day products each report under their own name.)
 */
export function trackEvent(name: string, params?: Record<string, unknown>) {
  if (typeof window === "undefined") return;

  if (typeof window.gtag === "function") {
    window.gtag("event", name, params);
  }

  if (YM_ID && typeof window.ym === "function") {
    // reachGoal takes (id, 'reachGoal', target, params) — params is optional
    // and Metrica ignores unknown keys, so the GA4 payload passes through.
    window.ym(Number(YM_ID), "reachGoal", name, params);
  }
}
