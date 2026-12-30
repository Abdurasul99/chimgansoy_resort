import { NextResponse } from "next/server";
import { getPricing } from "@/lib/pricing-live";
import { getRoomPrices } from "@/lib/room-price";
import { getRoom } from "@/lib/rooms-live";

/**
 * Цены «от» для внешних витрин — сейчас это одностраничная визитка на
 * chimgan-link, которую открывают из инстаграма.
 *
 * ЗАЧЕМ ОТДЕЛЬНЫЙ ЭНДПОИНТ, А НЕ ЦИФРЫ В ВЁРСТКЕ ВИЗИТКИ
 * Ровно та же причина, по которой на самом сайте не осталось вбитых цен:
 * оператор меняет их в админке, и любая копия начинает врать в тот же день.
 * Визитка — самая заметная копия из всех: её открывают чаще главной. Здесь
 * отдаётся тот же живой тариф, что показывают формы заявок.
 *
 * Отдаёт только «от» — минимум по каждой услуге, без разбивки по дням и
 * возрастам. Полный расчёт всё равно на сайте, а витрине нужно одно число.
 *
 * CORS открыт намеренно: это публичный прайс, тот же, что на страницах сайта.
 * Ничего, чего не видно без запроса, здесь нет.
 */
export const revalidate = 300;

export async function GET() {
  const live = await getPricing();
  // Цена проживания приходит из Exely, а не из прайса — но оператор может
  // задать «от» вручную в /admin/nomera, и тогда витрина показывает его число.
  // Без ручной цены — тот же минимум Exely, что на карточках и страницах
  // домиков сайта. До 03.12.2026 Exely здесь не спрашивали: ручной цены нет,
  // визитка получала null и печатала свои запасные 1 500 000 / 3 000 000,
  // хотя сайт уже продавал зиму от 1 700 000 / 3 400 000.
  const [glamping, cottage, yurt, engine] = await Promise.all([
    getRoom("glamping"),
    getRoom("cottage"),
    getRoom("yurt"),
    getRoomPrices().catch(() => ({}) as Record<string, number>),
  ]);

  const cheapestRide = live.tubing.packages.reduce(
    (min, p) => (p.price < min ? p.price : min),
    Infinity,
  );

  return NextResponse.json(
    {
      currency: "UZS",
      updated: new Date().toISOString(),
      stay: {
        // null — «цена при бронировании»: движок считает её по датам, и
        // подставлять сюда прошлогоднюю константу хуже, чем не показывать.
        glampingFrom: glamping?.priceFrom ?? engine.glamping ?? null,
        chaletFrom: cottage?.priceFrom ?? engine.cottage ?? null,
        // Юрта — с 07.12.2026; визитка показывает её карточкой с 10.12.2026,
        // витрина chimgan-darbaza.netlify.app — тоже (через прокси Netlify).
        yurtFrom: yurt?.priceFrom ?? engine.yurt ?? null,
      },
      day: {
        poolAdultFrom: Math.min(live.pool.adult.weekday, live.pool.adult.weekend),
        topchanFrom: Math.min(live.topchan.weekday, live.topchan.weekend),
        tubingFrom: Number.isFinite(cheapestRide) ? cheapestRide : null,
        // Активности — весь тариф по минутам: визитка и витрина печатают его
        // целиком. Скрытая в /admin/uslugi приходит пустым списком.
        activities: live.activities,
      },
    },
    {
      headers: {
        "access-control-allow-origin": "*",
        "cache-control": "public, s-maxage=300, stale-while-revalidate=3600",
      },
    },
  );
}
