import type { Locale } from "@/i18n/config";

/**
 * Тексты поздравления на первом экране главной (31.12–02.01). Даты — в
 * content/season.ts. Заголовок в две строки: вторая — золотая, как в обычном
 * заголовке главной. Год вписан в текст: на следующий праздник поменять здесь.
 */
export type GreetingPhase = "eve" | "day";

type Greeting = {
  title: Record<GreetingPhase, readonly [string, string]>;
  wish: Record<GreetingPhase, string>;
  sign: string;
};

export const newYearGreeting: Record<Locale, Greeting> = {
  ru: {
    title: {
      eve: ["С наступающим", "Новым 2027 годом!"],
      day: ["С Новым", "2027 годом!"],
    },
    wish: {
      eve: "Пусть этот вечер соберёт за одним столом всех, кого вы любите, а новый год начнётся с хороших новостей.",
      day: "Здоровья вам и вашим близким, тёплого дома и поводов чаще собираться вместе. А за снегом и тишиной приезжайте к нам в горы.",
    },
    sign: "Ваш Chimgan Darbaza",
  },
  uz: {
    title: {
      eve: ["Kirib kelayotgan", "Yangi yil muborak!"],
      day: ["Yangi 2027-yil", "muborak!"],
    },
    wish: {
      eve: "Bu oqşom barça yaqinlaringiz bir dasturxon atrofida jam bölsin, yangi yil esa yaxşi xabarlar bilan boşlansin.",
      day: "Sizga va yaqinlaringizga soğliq, xonadoningizga iliqlik tilaymiz. Qor va osoyiştalik uçun esa toğlarga, bizga keling.",
    },
    sign: "Hurmat bilan, Chimgan Darbaza",
  },
  en: {
    title: {
      eve: ["2027 is", "almost here!"],
      day: ["Happy New", "Year 2027!"],
    },
    wish: {
      eve: "May tonight bring everyone you love to one table, and may the new year open with good news.",
      day: "We wish you and your family good health, a warm home and more reasons to be together. For snow and quiet, come up to the mountains.",
    },
    sign: "Yours, Chimgan Darbaza",
  },
};
