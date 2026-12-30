import type { LocalizedString } from "./types";

export const contacts = {
  phone: "+998 70 176 00 11",
  // Второй номер — из приветствия бизнес-аккаунта и прайса: его менеджер дал
  // гостю, когда основной «выключен» (переписка 11.12.2026). На сайт не выведен.
  phone2: "+998 71 501 00 55",
  email: "info@chimgandarbaza.uz",
  whatsapp: "https://wa.me/998701760011",
  // По имени, а не по номеру (владелец, 03.12.2026: отмены — «Telegram
  // @chimgandarbaza»). Ссылка по номеру открывается, только если в аккаунте
  // номер не скрыт настройками приватности.
  //
  // Это аккаунт АДМИНИСТРАТОРА: отмена и перенос (booking-terms, оферта),
  // кнопка «к администратору» в боте, заявки из бота (ORDERS_USERNAME), ИИ
  // называет его гостю как живой контакт. Кнопки сайта «Telegram» ведут не
  // сюда, а в бота — telegramBot ниже.
  telegram: "https://t.me/chimgandarbaza",
  // Онлайн-консьерж @ChimganDarbazaChatBot: свободные домики и цены из Exely,
  // заявка на бронь, передача администратору. Владелец 16.12.2026: контакты
  // сайта и визитки — на бота, «чтобы люди обращались туда».
  telegramBot: "https://t.me/ChimganDarbazaChatBot",
  instagram: "https://www.instagram.com/chimgandarbaza/",
  googleMapsUrl: "https://maps.google.com/maps?q=41.518880,69.990573&ll=41.518880,69.990573&z=16",
  // Точка уточнена оператором 25.08.2026: сдвинута на 57 м южнее прежней —
  // ближе к въезду. Прежняя (41.5193897, 69.9904599) осталась в карточке
  // Google: там её надо поправить руками, кодом это не делается.
  //
  // Yandex is the default navigator for most guests arriving from Tashkent, so
  // the concierge offers both. Built from mapCoordinates below — Yandex takes
  // longitude first, which is the easy thing to get backwards here.
  yandexMapsUrl: "https://yandex.uz/maps/?pt=69.990573,41.518880&z=17&l=map",
  address: {
    ru: "Chimgan Darbaza, Бостанлыкский район, Ташкентская область",
    uz: "Chimgan Darbaza, Böstonliq tumani, Toşkent viloyati",
    en: "Chimgan Darbaza, Bostanlyk district, Tashkent region",
  } satisfies LocalizedString,
  shortAddress: {
    ru: "Ташкентская область",
    uz: "Toşkent viloyati",
    en: "Tashkent region",
  } satisfies LocalizedString,
  // Was "Ежедневно, 08:00–18:00" — the day-visit window, and day visits are
  // closed. Reception is staffed round the clock (three administrators on a
  // 6/1 rota: two on 09:00–21:00, one on 21:00–09:00), which is why the site
  // can promise a 24-hour desk and why Booking's check-in window runs late.
  schedule: {
    ru: "Ресепшен работает круглосуточно · заезд с 15:00, выезд до 12:00",
    uz: "Qabulxona 24 soat · kiriş 15:00 dan, çiqiş 12:00 gaça",
    en: "Reception open 24/7 · check-in from 15:00, check-out by 12:00",
  } satisfies LocalizedString,
  mapCoordinates: "41.518880, 69.990573",
};
