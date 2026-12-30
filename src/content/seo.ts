import type { PageSeo } from "./types";
import { poolClosure } from "./pool-closure";

// Пока бассейн закрыт (pool-closure.ts), описания его не обещают.
const pool = !poolClosure.closed;

/**
 * Page titles here must NOT include the brand — the root layout applies the
 * template "%s | CHIMGAN DARBAZA", so putting the brand in the title too
 * produces a duplicate ("… CHIMGAN DARBAZA | CHIMGAN DARBAZA"). Keep titles
 * keyword-rich; the brand is appended automatically.
 *
 * Exception: `home` is rendered with an absolute title (no template) in
 * buildMetadata, so it carries the brand itself.
 */
export const pageSeo = {
  home: {
    // Бренд + что это + где + «официальный сайт» (22.12.2026). Было «…, Ташкент —
    // официальный сайт»: по «шале Чимган», «глэмпинг Чимган» заголовок не работал.
    title: {
      ru: "CHIMGAN DARBAZA — шале и глэмпинг в Чимгане, официальный сайт",
      uz: "CHIMGAN DARBAZA — Çimyonda şale va glemping, rasmiy sayt",
      en: "CHIMGAN DARBAZA — chalets & glamping in Chimgan, official site",
    },
    description: {
      ru: `Шале и A-frame глэмпинг на высоте 1700 м в 45 минутах от Ташкента: ${pool ? "бассейн" : "завтрак"} включён в проживание, кухня на территории, панорама Чимгана с террасы.`,
      uz: `Toşkentdan 45 daqiqada, 1700 m balandlikda şale va A-frame glemping: ${pool ? "basseyn" : "nonuşta"} narxga kiritilgan, hududda oşxona, terrasadan Çimyon panoramasi.`,
      en: `Chalets and A-frame glamping at 1,700 m, 45 minutes from Tashkent: ${pool ? "pool" : "breakfast"} included with every stay, kitchen on site, Chimgan views from your terrace.`,
    },
  },
  rooms: {
    title: {
      ru: "Номера: глэмпинг, шале и юрта в горах",
      uz: "Xonalar: toğlardagi glemping, şale va yurta",
      en: "Rooms: glamping, chalets and a yurt in the mountains",
    },
    description: {
      ru: "Глэмпинг на природе, просторное шале для компании или юрта с террасой на закат — выберите формат и забронируйте ночь в горах Чимгана.",
      uz: "Tabiat qöynidagi glemping, döstlar davrasi uçun keng şale yoki quyoş botişiga qaragan terrasali yurta — formatni tanlang va Çimyon toğlarida tunni bron qiling.",
      en: "Glamping in nature, a spacious chalet for your group or a yurt with a sunset terrace — pick a format and book a night in the Chimgan mountains.",
    },
  },
  services: {
    title: {
      ru: "Активности в Чимгане: багги, санки, тюбинг",
      uz: "Çimyonda faol dam oliş: baggi, çana, tyubing",
      en: "Chimgan activities: buggies, sledding, tubing",
    },
    description: {
      ru: "Прайс на активности курорта Chimgan Darbaza: багги, электро-санки «Снежок», санки, тюбинг-горка и топчаны. Заявка на сайте, правила безопасности.",
      uz: "Chimgan Darbaza kurortidagi faol dam oliş narxlari: baggi, «Snejok» elektr çanasi, çana, tyubing tepaligi va topçanlar. Saytda ariza, xavfsizlik qoidalari.",
      en: "Activity prices at Chimgan Darbaza: buggies, the “Snezhok” electric sled, sledding, the tubing hill and topchans. Online request form and safety rules.",
    },
  },
  about: {
    title: {
      ru: "О курорте в горах Чимгана",
      uz: "Çimyon toğlaridagi kurort haqida",
      en: "About the resort in the Chimgan mountains",
    },
    description: {
      ru: `Проживание в шале и глэмпинге на высоте 1700 м в 45 минутах от Ташкента — 9 гектаров, ${pool ? "бассейн, " : ""}кухня и горы Чимгана.`,
      uz: `Toşkentdan 45 daqiqada, 1700 m balandlikda şale va glempingda yaşaş — 9 gektar, ${pool ? "basseyn, " : ""}oşxona va Çimyon toğlari.`,
      en: `Chalet and glamping stays at 1,700 m, 45 minutes from Tashkent — nine hectares, ${pool ? "a pool, " : ""}a kitchen, and the Chimgan mountains.`,
    },
  },
  place: {
    title: {
      ru: "Что посмотреть в Чимгане: горы и маршруты",
      uz: "Çimyonda nimalarni köriş mumkin: toğlar va marşrutlar",
      en: "Things to do in Chimgan: trails and cable cars",
    },
    description: {
      ru: "Горные маршруты, прогулки, канатные дороги и впечатления рядом с курортом в Чимгане.",
      uz: "Çimyondagi kurort yaqinidagi toğ marşrutlari, sayrlar, kanat yöllari va taassurotlar.",
      en: "Mountain trails, walks, cable cars, and experiences near the resort in Chimgan.",
    },
  },
  contact: {
    title: {
      ru: "Контакты и как добраться",
      uz: "Aloqa va qanday yetib boriş",
      en: "Contacts and directions",
    },
    description: {
      ru: "Телефон, WhatsApp, Telegram, адрес и карта курорта CHIMGAN DARBAZA в Бостанлыкском районе.",
      uz: "CHIMGAN DARBAZA kurortining telefoni, WhatsApp, Telegram, manzili va xaritasi (Böstonliq tumani).",
      en: "Phone, WhatsApp, Telegram, address, and map of CHIMGAN DARBAZA resort in the Bostanlyk district.",
    },
  },
  booking: {
    // Exely SEO recommendation: "Booking - <brand>, <city> - Official website".
    title: {
      ru: "Бронирование — CHIMGAN DARBAZA, Ташкент — официальный сайт",
      uz: "Bron qiliş — CHIMGAN DARBAZA, Toşkent — rasmiy sayt",
      en: "Booking — CHIMGAN DARBAZA, Tashkent — Official website",
    },
    description: {
      ru: `Бронирование ${pool ? "шале, глэмпинга и бассейна" : "шале и глэмпинга"}: выберите даты — администратор подтвердит бронь в ближайшее время.`,
      uz: `${pool ? "Şale, glemping va basseynni" : "Şale va glempingni"} bron qiliş: sanalarni tanlang — administrator bronni tez orada tasdiqlaydi.`,
      en: `Book a chalet${pool ? ", a glamping cabin, or the pool" : " or a glamping cabin"}: pick the dates and our team will confirm shortly.`,
    },
  },
} satisfies Record<string, PageSeo>;
