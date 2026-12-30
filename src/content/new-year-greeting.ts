import type { Locale } from "@/i18n/config";

/**
 * Тексты новогоднего первого экрана. Даты — в content/season.ts. Число «2027»
 * поднимается из-за хребта крупно, поэтому в заголовках года нет.
 *
 * count — до 30 декабря, eve — 31-го, day — с полуночи.
 */
export type NewYearPhase = "count" | "eve" | "day";

type Greeting = {
  title: Record<NewYearPhase, string>;
  /** Под цифрами отсчёта. */
  caption: string;
  wish: string;
  /** Подпись под логотипом в заставке. */
  intro: { eve: string; day: string };
  /** Дни, часы, минуты, секунды: одна, две, пять. */
  units: readonly (readonly [string, string, string])[];
};

export const NEW_YEAR = "2027";

export const newYearGreeting: Record<Locale, Greeting> = {
  ru: {
    title: { count: "До Нового года осталось", eve: "С наступающим Новым годом!", day: "С Новым годом!" },
    caption: "до полуночи по ташкентскому времени",
    wish: "Команда Chimgan Darbaza желает вам здоровья, тепла в доме и побольше поводов собираться вместе.",
    intro: { eve: "С наступающим 2027 годом!", day: "С Новым 2027 годом!" },
    units: [["день", "дня", "дней"], ["час", "часа", "часов"], ["минута", "минуты", "минут"], ["секунда", "секунды", "секунд"]],
  },
  uz: {
    title: { count: "Yangi yil toğ ortida", eve: "Kirib kelayotgan Yangi yil muborak!", day: "Yangi yil muborak!" },
    caption: "Toşkent vaqti bilan yarim tungaça",
    wish: "Chimgan Darbaza jamoasi sizga soğliq, xonadoningizga iliqlik va yaqinlaringiz bilan köproq birga böliş tilaydi.",
    intro: { eve: "Kirib kelayotgan 2027-yil muborak!", day: "Yangi 2027-yil muborak!" },
    units: [["kun", "kun", "kun"], ["soat", "soat", "soat"], ["daqiqa", "daqiqa", "daqiqa"], ["soniya", "soniya", "soniya"]],
  },
  en: {
    title: { count: "The New Year is just over the ridge", eve: "Happy New Year’s Eve!", day: "Happy New Year!" },
    caption: "until midnight, Tashkent time",
    wish: "The Chimgan Darbaza team wishes you good health, a warm home and more reasons to be together.",
    intro: { eve: "2027 is almost here!", day: "Happy New Year 2027!" },
    units: [["day", "days", "days"], ["hour", "hours", "hours"], ["minute", "minutes", "minutes"], ["second", "seconds", "seconds"]],
  },
};

/** Форма слова при числе: русская — три, английская — две, узбекская — одна. */
export function unitForm(locale: Locale, unit: number, n: number): string {
  const [one, few, many] = newYearGreeting[locale].units[unit];
  if (locale !== "ru") return n === 1 ? one : few;
  const d = n % 10;
  const h = n % 100;
  if (d === 1 && h !== 11) return one;
  return d >= 2 && d <= 4 && (h < 12 || h > 14) ? few : many;
}
