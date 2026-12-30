import type { NavigationItem } from "./types";
import { poolClosure } from "./pool-closure";
import { topchanClosure } from "./topchan-closure";

/**
 * Пока бассейн или топчаны закрыты (pool-closure.ts, topchan-closure.ts), ссылки
 * на них убираются из меню и подвала: вести гостя на страницу «услуга не
 * работает» из главного меню — то же самое, что держать в витрине пустую полку.
 */
const CLOSED_PATHS = [
  ...(poolClosure.closed ? ["/nomera/pool"] : []),
  ...(topchanClosure.closed ? ["/topchan", "/services/picnic-zone", "/services/outdoor-cooking"] : []),
];

const withoutClosedPool = <T extends { links?: { href: string }[]; href?: string }>(
  items: T[],
): T[] =>
  CLOSED_PATHS.length === 0
    ? items
    : items
        .map((item) =>
          item.links
            ? { ...item, links: item.links.filter((l) => !CLOSED_PATHS.includes(l.href)) }
            : item,
        )
        .filter((item) => !CLOSED_PATHS.includes(item.href ?? "")) as T[];

const ALL_MAIN: NavigationItem[] = [
  {
    href: "/",
    label: { ru: "Главная", uz: "Boş sahifa", en: "Home" },
  },
  {
    href: "/nomera",
    label: { ru: "Номера", uz: "Xonalar", en: "Rooms" },
  },
  {
    href: "/services",
    label: { ru: "Услуги", uz: "Xizmatlar", en: "Services" },
  },
  {
    href: "/about",
    label: { ru: "О месте", uz: "Kurort haqida", en: "About" },
  },
  {
    href: "/place",
    label: { ru: "Места рядом", uz: "Atrofdagi joylar", en: "Attractions" },
  },
  {
    href: "/contact",
    label: { ru: "Контакты", uz: "Aloqa", en: "Contacts" },
  },
];

const ALL_FOOTER = [
  {
    title: { ru: "Размещение", uz: "Yaşaş", en: "Stay" },
    links: [
      { href: "/nomera", label: { ru: "Номера", uz: "Xonalar", en: "Rooms" } },
      { href: "/nomera/glamping", label: { ru: "Глэмпинг", uz: "Glemping", en: "Glamping" } },
      { href: "/nomera/cottage", label: { ru: "Шале", uz: "Şale", en: "Chalet" } },
      { href: "/nomera/yurt", label: { ru: "Юрта", uz: "Yurta", en: "Yurt" } },
      { href: "/nomera/pool", label: { ru: "Бассейн", uz: "Basseyn", en: "Pool" } },
      { href: "/bron", label: { ru: "Забронировать", uz: "Bron qiliş", en: "Book now" } },
      { href: "/novosti", label: { ru: "Новости", uz: "Yangiliklar", en: "News" } },
    ],
  },
  // Day products are sold again, each with its own request form. They get their
  // own group rather than sitting under "Размещение": a topchan and a tubing
  // pass are not places to sleep, and filing them there is what made the
  // catalogue read as a day-use price list the last time round.
  {
    title: { ru: "Отдых на день", uz: "Bir kunlik dam oliş", en: "Day visit" },
    links: [
      { href: "/topchan", label: { ru: "Топчан", uz: "Topçan", en: "Topchan" } },
      { href: "/nomera/pool", label: { ru: "Бассейн", uz: "Basseyn", en: "Pool" } },
      { href: "/tubing", label: { ru: "Тюбинг-горка", uz: "Tyubing tepaligi", en: "Tubing hill" } },
      // Скрытую в /admin/uslugi активность подвал убирает сам (Footer.tsx).
      { href: "/services/buggy", label: { ru: "Багги", uz: "Baggi", en: "Buggy rides" } },
      { href: "/services/snezhok", label: { ru: "Электро-санки «Снежок»", uz: "«Snejok» elektr çanasi", en: "“Snezhok” electric sled" } },
      { href: "/services/sanki", label: { ru: "Санки", uz: "Çana", en: "Sledding" } },
    ],
  },
  {
    title: { ru: "Территория", uz: "Hudud", en: "Territory" },
    links: [
      { href: "/services/restaurant", label: { ru: "Кухня и меню", uz: "Oşxona va menyu", en: "Kitchen & menu" } },
      { href: "/services/outdoor-cooking", label: { ru: "Мангал и казан", uz: "Mangal va qozon", en: "BBQ & kazan" } },
      { href: "/services/picnic-zone", label: { ru: "Зоны отдыха", uz: "Dam oliş zonalari", en: "Lounge areas" } },
      { href: "/services/experience", label: { ru: "Активности", uz: "Faol dam oliş", en: "Activities" } },
      { href: "/place", label: { ru: "Места рядом", uz: "Atrofdagi joylar", en: "Nearby attractions" } },
    ],
  },
  {
    title: { ru: "Информация", uz: "Ma'lumot", en: "Information" },
    links: [
      { href: "/legal/public-offer", label: { ru: "Публичная оферта", uz: "Ommaviy oferta", en: "Public offer" } },
      { href: "/legal/sertifikat", label: { ru: "Сертификат соответствия", uz: "Muvofiqlik sertifikati", en: "Certificate of conformity" } },
      { href: "/legal/privacy-policy", label: { ru: "Политика конфиденциальности", uz: "Maxfiylik siyosati", en: "Privacy policy" } },
      { href: "/legal/payment-refund", label: { ru: "Возврат и отмена", uz: "Qaytariş va bekor qiliş", en: "Refund & cancellation" } },
      { href: "/legal/how-to-get-there", label: { ru: "Как добраться", uz: "Qanday yetib boriş mumkin", en: "How to get there" } },
    ],
  },
];

/** Меню и подвал без закрытых разделов — это и читает сайт. */
export const mainNavigation: NavigationItem[] = withoutClosedPool(ALL_MAIN);
export const footerNavigation = withoutClosedPool(ALL_FOOTER);
