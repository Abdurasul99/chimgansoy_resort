import type { ActivityTariff } from "@/content/pricing";
import type { Locale } from "@/i18n/config";
import type { LivePricing } from "@/lib/pricing-resolve";
import { money } from "@/lib/tariff";

/** Подписи цен активностей — одни на карточках, в прайсе, форме и на главной. */
export const CURRENCY: Record<Locale, string> = { ru: "сум", uz: "söm", en: "UZS" };

/** «от 100 000 сум» / «100 000 sömdan» / «from 100 000 UZS». */
export function fromPrice(amount: number, locale: Locale): string {
  if (locale === "uz") return `${money(amount)} sömdan`;
  return `${locale === "en" ? "from" : "от"} ${money(amount)} ${CURRENCY[locale]}`;
}

/** «10 мин» / «10 daqiqa» / «10 min». */
export function minutesLabel(minutes: number, locale: Locale): string {
  return `${minutes} ${{ ru: "мин", uz: "daqiqa", en: "min" }[locale]}`;
}

export const minPrice = (tariff: ActivityTariff[]): number => Math.min(...tariff.map((t) => t.price));

/**
 * Цена на карточке услуги — из живого тарифа. Строка оператора из панели
 * главнее (service-cards.ts); у услуг без цены здесь пусто.
 */
export function servicePrice(slug: string, live: LivePricing, locale: Locale): string | undefined {
  if (slug === "buggy" || slug === "snezhok" || slug === "sanki") {
    const tariff = live.activities[slug];
    return tariff.length ? fromPrice(minPrice(tariff), locale) : undefined;
  }
  if (slug === "topchan") return `${money(live.topchan.weekday)} ${CURRENCY[locale]}`;
  if (slug === "tubing") return fromPrice(Math.min(...live.tubing.packages.map((p) => p.price)), locale);
  return undefined;
}
