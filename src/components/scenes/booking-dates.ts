import type { Locale } from "@/i18n/config";

/** Даты и подписи календаря главной. Всё — по календарю, без часовых поясов. */

export type CalDay = { date: string; price: number | null; free: boolean };
export type Quote = { status: "free" | "busy" | "closed" | "unknown"; price: number | null };

const pad = (n: number) => String(n).padStart(2, "0");
const parse = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};
const iso = (d: Date) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;

export function addDays(s: string, n: number): string {
  const d = parse(s);
  d.setUTCDate(d.getUTCDate() + n);
  return iso(d);
}
export const nightsBetween = (a: string, b: string): number => Math.round((parse(b).getTime() - parse(a).getTime()) / 86_400_000);

export const monthOf = (date: string): string => date.slice(0, 7);
export function shiftMonth(ym: string, n: number): string {
  const [y, m] = ym.split("-").map(Number);
  return iso(new Date(Date.UTC(y, m - 1 + n, 1))).slice(0, 7);
}
export function daysOfMonth(ym: string): string[] {
  const [y, m] = ym.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return Array.from({ length: last }, (_, i) => `${ym}-${pad(i + 1)}`);
}
/** Понедельник = 0. */
export const weekdayOf = (date: string): number => (parse(date).getUTCDay() + 6) % 7;

/** Сегодня по Ташкенту (UTC+5 круглый год). */
export const todayTashkent = (): string => new Date(Date.now() + 5 * 3600_000).toISOString().slice(0, 10);

const MONTHS: Record<Locale, string[]> = {
  ru: ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"],
  uz: ["Yanvar", "Fevral", "Mart", "Aprel", "May", "Iyun", "Iyul", "Avgust", "Sentyabr", "Oktyabr", "Noyabr", "Dekabr"],
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
};
const SHORT: Record<Locale, string[]> = {
  ru: ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"],
  uz: ["yan", "fev", "mar", "apr", "may", "iyn", "iyl", "avg", "sen", "okt", "noy", "dek"],
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
};
export const WEEKDAYS: Record<Locale, string[]> = {
  ru: ["пн", "вт", "ср", "чт", "пт", "сб", "вс"],
  uz: ["du", "se", "ço", "pa", "ju", "şa", "ya"],
  en: ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"],
};

export function monthTitle(ym: string, locale: Locale): string {
  const [y, m] = ym.split("-").map(Number);
  return `${MONTHS[locale][m - 1]} ${y}`;
}
/** «20 дек» / «Dec 20». */
export function shortDate(s: string, locale: Locale): string {
  const [, m, d] = s.split("-").map(Number);
  return locale === "en" ? `${SHORT.en[m - 1]} ${d}` : `${d} ${SHORT[locale][m - 1]}`;
}
export function nightsWord(n: number, locale: Locale): string {
  if (locale === "en") return n === 1 ? "night" : "nights";
  if (locale === "uz") return "keça";
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return "ночь";
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return "ночи";
  return "ночей";
}
/** Короткая цена для клетки: «1,9 млн», «1,9 mln», «1.9M». */
export function compactPrice(n: number, locale: Locale): string {
  const m = n / 1_000_000;
  const v = String(m >= 10 ? Math.round(m) : Math.round(m * 10) / 10);
  if (locale === "en") return `${v}M`;
  return `${v.replace(".", ",")}\u00a0${locale === "uz" ? "mln" : "млн"}`;
}

/** Цена и занятость по дням месяца. Сбой — пустой месяц: календарь работает и без цен. */
export async function fetchMonth(room: string, month: string): Promise<CalDay[]> {
  try {
    const r = await fetch(`/api/calendar?room=${room}&month=${month}`);
    const j = r.ok ? ((await r.json()) as { days?: CalDay[] }) : {};
    return j.days ?? [];
  } catch {
    return [];
  }
}

export async function fetchQuote(room: string, checkin: string, checkout: string, adults: number): Promise<Quote> {
  try {
    const r = await fetch(`/api/availability?room=${room}&checkin=${checkin}&checkout=${checkout}&adults=${adults}`);
    const j = r.ok ? ((await r.json()) as { status?: Quote["status"]; price?: number }) : {};
    return { status: j.status ?? "unknown", price: typeof j.price === "number" ? j.price : null };
  } catch {
    return { status: "unknown", price: null };
  }
}
