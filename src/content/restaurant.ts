import type { Locale } from "@/i18n/config";

/**
 * Тексты раздела ресторана — все три языка в одном месте.
 *
 * Типизированный Record<Locale, …>: забытый перевод не соберётся. Название,
 * описания блюд, часы и строка-объявление — не здесь, их ресторан меняет в
 * админке; здесь только интерфейс.
 *
 * С 12.10.2026 раздел — меню и фотогалерея: ни одна строка не зовёт заказать
 * или забронировать на сайте. Вопросы — по телефону.
 */

export type RestaurantCopy = {
  navLabel: string;
  eyebrow: string;
  /** Карточка-ссылка на ресторан на других страницах сайта. */
  teaser: { title: string; text: string };
  hours: string;
  hoursUnknown: string;
  openNow: string;
  closedNow: string;
  phone: string;
  hiddenPreview: string;
  previewExit: string;
  aboutTitle: string;
  call: string;
  sections: string;
  menu: {
    title: string;
    search: string;
    empty: string;
    nothingFound: string;
    unavailable: string;
    preorder: string;
    preorderHint: string;
    close: string;
  };
  gallery: {
    title: string;
    open: (n: number) => string;
  };
  /** Тёмная страница в стиле Instagram ресторана (с 24.11.2026). */
  look: {
    headline: string;
    lead: string;
    openMenu: string;
    stories: string;
    openStory: (title: string) => string;
    frameOf: (n: number, total: number) => string;
    prev: string;
    next: string;
    signature: string;
    prices: (percent: number) => string;
    extension: string;
    extensionHint: string;
    delivery: string;
    takeawayTitle: string;
    takeawayText: string;
    follow: string;
  };
};

export const restaurantCopy: Record<Locale, RestaurantCopy> = {
  ru: {
    navLabel: "Ресторан",
    eyebrow: "Ресторан в горах · 1700 м",
    teaser: { title: "Меню и фото", text: "Блюда, порции и цены — и как выглядит ресторан" },
    hours: "Часы работы",
    hoursUnknown: "Часы работы уточняйте по телефону",
    openNow: "Открыто сейчас",
    closedNow: "Сейчас закрыто",
    phone: "Телефон ресторана",
    hiddenPreview: "Предпросмотр: раздел скрыт от гостей.",
    previewExit: "Выйти из предпросмотра",
    aboutTitle: "О ресторане",
    call: "Позвонить",
    sections: "Разделы меню",
    menu: {
      title: "Меню",
      search: "Найти блюдо",
      empty: "Меню скоро появится — кухня уже готовит список блюд.",
      nothingFound: "Ничего не нашлось — попробуйте другое слово.",
      unavailable: "Временно нет",
      preorder: "Под заказ",
      preorderHint: "Готовим по предварительному заказу — позвоните заранее.",
      close: "Закрыть",
    },
    gallery: {
      title: "Фото",
      open: (n) => `Открыть фото ${n}`,
    },
    look: {
      headline: "Гастрономическая остановка в горах",
      lead: "Кухня, бар и завтраки в зале с окнами на Чимган. Приезжайте пообедать, даже если живёте не у нас.",
      openMenu: "Открыть меню",
      stories: "Истории ресторана",
      openStory: (title) => `Смотреть: ${title}`,
      frameOf: (n, total) => `${n} / ${total}`,
      prev: "Назад",
      next: "Дальше",
      signature: "С нашей кухни",
      prices: (percent) => `Цены в сумах. Обслуживание — ${percent}% к счёту.`,
      extension: "Из домика",
      extensionHint: "внутренний номер ресторана",
      delivery: "Доставка и с собой",
      takeawayTitle: "Любимые блюда — с собой",
      takeawayText: "Приготовим, аккуратно упакуем и передадим через окно выдачи — домой, в дорогу или в домик.",
      follow: "Новые блюда и вечера — в Instagram",
    },
  },
  uz: {
    navLabel: "Restoran",
    eyebrow: "Toğdagi restoran · 1700 m",
    teaser: { title: "Menyu va suratlar", text: "Taomlar, porsiyalar, narxlar va restoran suratlari" },
    hours: "Iş vaqti",
    hoursUnknown: "Iş vaqtini telefon orqali aniqlang",
    openNow: "Hozir oçiq",
    closedNow: "Hozir yopiq",
    phone: "Restoran telefoni",
    hiddenPreview: "Oldindan köriş: bölim mehmonlardan yaşirin.",
    previewExit: "Oldindan körişdan çiqiş",
    aboutTitle: "Restoran haqida",
    call: "Qönğiroq",
    sections: "Menyu bölimlari",
    menu: {
      title: "Menyu",
      search: "Taom qidiriş",
      empty: "Menyu tez orada paydo böladi — oşxona taomlar röyxatini tayyorlamoqda.",
      nothingFound: "Heç narsa topilmadi — boşqa söz bilan qidiring.",
      unavailable: "Vaqtinça yöq",
      preorder: "Buyurtma asosida",
      preorderHint: "Oldindan buyurtma asosida tayyorlaymiz — oldindan qönğiroq qiling.",
      close: "Yopiş",
    },
    gallery: {
      title: "Suratlar",
      open: (n) => `${n}-suratni oçiş`,
    },
    look: {
      headline: "Toğlar bağridagi gastronomik bekat",
      lead: "Çimyonga qaragan derazali zalda oşxona, bar va nonuştalar. Bizda tunamasangiz ham tuşlikka keling.",
      openMenu: "Menyuni oçiş",
      stories: "Restoran hikoyalari",
      openStory: (title) => `Köriş: ${title}`,
      frameOf: (n, total) => `${n} / ${total}`,
      prev: "Orqaga",
      next: "Keyingisi",
      signature: "Bizning oşxonadan",
      prices: (percent) => `Narxlar sömda. Xizmat haqi hisobga ${percent}% qöşiladi.`,
      extension: "Uyçadan",
      extensionHint: "restoranning içki raqami",
      delivery: "Yetkazib beriş va olib ketiş",
      takeawayTitle: "Sevimli taomlar — olib ketiş uçun",
      takeawayText: "Tayyorlaymiz, çiroyli qadoqlaymiz va beriş oynasidan uzatamiz — uyga, yölga yoki uyçaga.",
      follow: "Yangi taomlar va keçalar — Instagramda",
    },
  },
  en: {
    navLabel: "Restaurant",
    eyebrow: "A restaurant in the mountains · 1700 m",
    teaser: { title: "Menu and photos", text: "Dishes, portions and prices — and what the restaurant looks like" },
    hours: "Opening hours",
    hoursUnknown: "Please check the hours by phone",
    openNow: "Open now",
    closedNow: "Closed now",
    phone: "Restaurant phone",
    hiddenPreview: "Preview: this section is hidden from guests.",
    previewExit: "Leave preview",
    aboutTitle: "About the restaurant",
    call: "Call",
    sections: "Menu sections",
    menu: {
      title: "Menu",
      search: "Find a dish",
      empty: "The menu is coming soon — the kitchen is putting the list together.",
      nothingFound: "Nothing found — try another word.",
      unavailable: "Not available today",
      preorder: "Made to order",
      preorderHint: "Cooked to order — please call ahead.",
      close: "Close",
    },
    gallery: {
      title: "Photos",
      open: (n) => `Open photo ${n}`,
    },
    look: {
      headline: "A gastronomic stop in the mountains",
      lead: "Kitchen, bar and breakfasts in a hall with windows on Chimgan. Come for lunch even if you are not staying with us.",
      openMenu: "Open the menu",
      stories: "Restaurant stories",
      openStory: (title) => `Watch: ${title}`,
      frameOf: (n, total) => `${n} / ${total}`,
      prev: "Back",
      next: "Next",
      signature: "From our kitchen",
      prices: (percent) => `Prices in UZS. A ${percent}% service charge is added to the bill.`,
      extension: "From your cabin",
      extensionHint: "the restaurant's internal number",
      delivery: "Delivery and takeaway",
      takeawayTitle: "Favourite dishes to go",
      takeawayText: "We cook, pack it carefully and hand it over at the pickup window — for home, the road or your cabin.",
      follow: "New dishes and evenings — on Instagram",
    },
  },
};

export function restaurantText(locale: Locale): RestaurantCopy {
  return restaurantCopy[locale];
}
