import type { Locale } from "@/i18n/config";

/**
 * Подписи карточек акций блока на главной (components/sections/OffersSection.tsx,
 * карточка — WinterCoupon в components/new-year/WinterOffers.tsx). Сами
 * акции — content/promotions.ts.
 */

export const TERMS_LABEL: Record<Locale, string> = { ru: "Условия акции", uz: "Aksiya şartlari", en: "Offer terms" };

/** Подпись под полоской дней у акции «День рождения» — пересказ условия владельца. */
export const BDAY_WINDOW: Record<Locale, string> = {
  ru: "3 дня до · ваш день · 3 дня после",
  uz: "3 kun oldin · sizning kuningiz · 3 kun keyin",
  en: "3 days before · your day · 3 days after",
};

/**
 * Две кнопки, как на странице домика: «в один клик» — короткая форма заявки,
 * дальше с гостем говорит администратор; «онлайн» — движок Exely на /bron, для
 * тех, кто оформляет сам. До 23.11.2026 у акций была одна «Забронировать» в
 * движок — гость с акции не видел самого короткого пути (владелец).
 */
export const ONE_CLICK: Record<Locale, string> = {
  ru: "Забронировать в один клик",
  uz: "Bir bosişda bron qiliş",
  en: "Book in one click",
};
export const ENGINE_LABEL: Record<Locale, string> = { ru: "Онлайн-бронирование", uz: "Onlayn bron qiliş", en: "Book online" };

/** Таблица «2+1»: три ночи без акции, по акции и за ночь. */
export const TWO_PLUS_ONE_COLS = {
  ru: { how: "Как считается", one: "3 ночи без акции", three: "3 ночи по акции", per: "За ночь", note: "Суммы в сумах, ночи с воскресенья по четверг. Завтрак включён, обед и ужин — по меню ресторана, отдельно." },
  uz: { how: "Qanday hisoblanadi", one: "3 keça aksiyasiz", three: "3 keça aksiya böyiça", per: "Bir keça uçun", note: "Narxlar sömda, yakşanbadan payşanbagaça bölgan keçalar. Nonuşta narxga kiradi, tuşlik va keçki ovqat — restoran menyusi böyiça, alohida." },
  en: { how: "How it adds up", one: "3 nights, no offer", three: "3 nights, offer", per: "Per night", note: "UZS, Sunday–Thursday nights. Breakfast included; lunch and dinner are from the restaurant menu, extra." },
} as const;

/** Подписи расчёта скидки («−20% на Chalet»): формулировки оператора. */
export const DISCOUNT_COPY = {
  ru: {
    how: "Как считается",
    night: "/ ночь",
    discount: "Скидка",
    saving: "Экономия",
    savingPer: "сум за каждую ночь",
    breakfast: "Завтрак включён в стоимость проживания.",
    four: "Если вас четверо",
    lead: (n: number) => `При размещении ${n} гостей:`,
    line: (price: string, n: number, pp: string) => `${price} ÷ ${n} = ${pp} сум с человека за ночь`,
    total: (pp: string) => `Всего ${pp} сум / человек / ночь`,
    totalNote: (n: number) => `при размещении ${n} гостей в Chalet.`,
  },
  uz: {
    how: "Qanday hisoblanadi",
    night: "/ keça",
    discount: "Çegirma",
    saving: "Tejaysiz",
    savingPer: "söm har bir keça uçun",
    breakfast: "Nonuşta yaşaş narxiga kiritilgan.",
    four: "Tört kişi bölsangiz",
    lead: (n: number) => `${n} mehmon joylaşganda:`,
    line: (price: string, n: number, pp: string) => `${price} ÷ ${n} = kişi boşiga keçasiga ${pp} söm`,
    total: (pp: string) => `Atigi ${pp} söm / kişi / keça`,
    totalNote: (n: number) => `Şaleda ${n} mehmon bölganda.`,
  },
  en: {
    how: "How it adds up",
    night: "/ night",
    discount: "Discount",
    saving: "You save",
    savingPer: "UZS every night",
    breakfast: "Breakfast is included in the rate.",
    four: "If there are four of you",
    lead: (n: number) => `With ${n} guests:`,
    line: (price: string, n: number, pp: string) => `${price} ÷ ${n} = ${pp} UZS per person per night`,
    total: (pp: string) => `Just ${pp} UZS / person / night`,
    totalNote: (n: number) => `with ${n} guests in the Chalet.`,
  },
} as const;

/**
 * Таблица цены пакета (новогодний пакет): домик на сколько гостей, сумма за
 * весь пакет и сколько это с гостя. «С гостя» — делением суммы на гостей.
 */
export const PACKAGE_COLS = {
  ru: {
    how: "Цена за весь пакет",
    total: "2 ночи",
    per: "С гостя",
    guests: (n: number) => `на ${n} ${n === 1 ? "гостя" : "гостей"}`,
    note: "Суммы в сумах. Проживание, программа и завтраки включены.",
  },
  uz: {
    how: "Butun paket narxi",
    total: "2 keça",
    per: "Mehmon boşiga",
    guests: (n: number) => `${n} mehmonga`,
    note: "Narxlar sömda. Yaşaş, dastur va nonuştalar narxga kiradi.",
  },
  en: {
    how: "Price for the whole package",
    total: "2 nights",
    per: "Per guest",
    guests: (n: number) => `for ${n} ${n === 1 ? "guest" : "guests"}`,
    note: "Amounts in UZS. Stay, programme and breakfasts included.",
  },
} as const;

/** Подпись над ступенями скидки (раннее бронирование). */
export const TIERS_LABEL: Record<Locale, string> = { ru: "Сколько скидка", uz: "Çegirma miqdori", en: "How much you save" };

/** Бейдж без цифры, которая уже крупно на стикере: «−20% · Ноябрь» → «Ноябрь». */
export function badgeWithoutSticker(badge: string, stickerLabel?: string) {
  return stickerLabel && badge.startsWith(stickerLabel) ? badge.slice(stickerLabel.length).replace(/^\s*·\s*/, "") : badge;
}
