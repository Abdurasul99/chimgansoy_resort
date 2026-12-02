/**
 * Даты заезда и выезда: какой выезд вообще можно выбрать.
 *
 * Календарь выезда раньше жил сам по себе: давал выбрать день до заезда или
 * сам день заезда (сервер потом отвечал «выезд должен быть позже заезда»), а
 * занятый чужой бронью день закрывал, хотя выехать в день, когда заезжает
 * следующий гость, можно — ночь-то перед ним свободна (02.12.2026).
 */

type Night = { price: number | null; free: boolean };

/** «2026-12-31» → «2027-01-01». Считается в UTC, чтобы часовой пояс не сдвигал день. */
export function nextDayISO(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
}

/**
 * Можно ли выехать в каждый из дней после заезда.
 *
 * `nights` — цены и занятость по НОЧАМ (ключ — дата ночи), как их отдаёт
 * календарь домика. Выезд в день D возможен, если свободны все ночи с заезда
 * по D−1 включительно; сама ночь D гостю уже не нужна. Ночи, о которых ничего
 * не известно, считаются свободными — неизвестность не повод отказывать.
 * Цены в ответе нет: под днём выезда цена ночи, которую гость не берёт, только
 * путала бы.
 */
export function checkoutDays(
  checkin: string,
  nights: Record<string, Night>,
  horizon = 120,
): Record<string, Night> | undefined {
  if (!checkin) return undefined;
  const out: Record<string, Night> = {};
  let open = true;
  let night = checkin;
  for (let i = 0; i < horizon; i++) {
    const info = nights[night];
    if (info && !info.free) open = false;
    const day = nextDayISO(night);
    out[day] = { price: null, free: open };
    night = day;
  }
  return out;
}

/** Выбранный выезд больше не подходит к новому заезду — его надо сбросить. */
export function checkoutStillValid(checkin: string, checkout: string, nights: Record<string, Night> = {}): boolean {
  if (!checkout || !checkin) return true;
  if (checkout <= checkin) return false;
  return checkoutDays(checkin, nights)?.[checkout]?.free !== false;
}
