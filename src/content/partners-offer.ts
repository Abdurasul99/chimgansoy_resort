/**
 * Партнёрский раздел — предложение для брендов (макет Codex от 19.11.2026,
 * решения владельца). Ставки — из Word-прайса владельца, без НДС, монтажа и печати.
 * Статистика Instagram и скидка полного пакета сюда НЕ входят: их согласуют отдельно.
 */

export const PARTNER_CONTACTS = {
  phoneLabel: "+998 99 808 83 23",
  tel: "tel:+998998088323",
  whatsapp: "https://wa.me/998998088323",
  whatsappNumber: "998998088323",
  telegram: "https://t.me/BayanshirinCMO",
  telegramLabel: "@BayanshirinCMO",
  email: "manager@chimgandarbaza.uz",
  hours: "Ежедневно 08:00–21:00",
  address: "Чимган, Ташкентская область",
};

/** Публичные факты (формулировка владельца): одна и та же везде в разделе. */
export const GUESTS_YEAR = 250_000;
export const HERO_FACTS = [
  { value: "250 000", label: "гостей в год" },
  { value: "5–7 часов", label: "длится визит" },
  { value: "Зима 2027", label: "бонусный сезон" },
];
export const AVG_CHECK_LABEL = "200 000";

/** Сезоны: доля потока (оценка курорта) → гости от 250 000 → что работает. */
export const SEASON_BAR = [
  { key: "winter", name: "Зима", months: "ноябрь – февраль", pct: 46, color: "#2d8fbf", scenario: "Зимняя трасса и тюбинг" },
  { key: "spring", name: "Весна", months: "март – май", pct: 14, color: "#7fb069", scenario: "Тюбинг и ресторан" },
  { key: "summer", name: "Лето", months: "июнь – август", pct: 30, color: "#f4a52a", scenario: "Аквазона и летний ресторан" },
  { key: "autumn", name: "Осень", months: "сентябрь – октябрь", pct: 10, color: "#c4703a", scenario: "Проживание и тюбинг" },
].map((s) => ({ ...s, guests: Math.round((GUESTS_YEAR * s.pct) / 100 / 1000) }));

export const PRINCIPLES = [
  { title: "Площадка", text: "Выберите локации и сезон под запуск, регулярную кампанию или присутствие круглый год." },
  { title: "Присутствие", text: "Разместите бренд там, где гость уже находится: у въезда, в ресторане, в зоне отдыха или у трассы." },
  { title: "Целевое действие", text: "Добавьте предложение к конкретному моменту визита: заказу, регистрации или знакомству с продуктом." },
  { title: "Digital", text: "Свяжите носитель с QR-страницей, промокодом или контентом. Согласуем, какие переходы и действия будем измерять.", accent: true },
];

/* ───────────── Ставки ───────────── */

export type RateId =
  | "gates" | "parking-ev" | "parking-top" | "parking-mid" | "restaurant" | "summer-restaurant"
  | "stay" | "tubing" | "winter-track" | "aqua" | "topchan";

export type Rate = {
  id: RateId;
  name: string;
  stock: string;
  /** Ставка в месяц, сум. */
  monthly: number;
  unit: "ед." | "лок." | "блок";
  /** Минимальный срок, мес. */
  months: number;
  /** Итог за весь инвентарь за минимальный срок, сум (из прайса). */
  total: number;
  /** Точки карты, к которым относится строка. */
  points: string[];
};

export const RATES: Rate[] = [
  { id: "gates", name: "Ворота", stock: "6 рекламных поверхностей", monthly: 3_500_000, unit: "ед.", months: 12, total: 252_000_000, points: ["gates"] },
  { id: "parking-ev", name: "Парковка и электрозарядка", stock: "3 рекламных щита", monthly: 2_500_000, unit: "ед.", months: 12, total: 90_000_000, points: ["parking-ev"] },
  { id: "parking-top", name: "Верхняя парковка", stock: "3 рекламных щита", monthly: 2_500_000, unit: "ед.", months: 12, total: 90_000_000, points: ["parking-top"] },
  { id: "parking-mid", name: "Парковка вдоль аллеи", stock: "7 флагштоков", monthly: 3_000_000, unit: "ед.", months: 12, total: 252_000_000, points: ["parking-mid"] },
  { id: "restaurant", name: "Ресторан", stock: "Локация целиком", monthly: 5_000_000, unit: "лок.", months: 12, total: 60_000_000, points: ["restaurant"] },
  { id: "summer-restaurant", name: "Летний ресторан", stock: "Локация целиком", monthly: 5_000_000, unit: "лок.", months: 4, total: 20_000_000, points: ["summer-restaurant"] },
  { id: "stay", name: "Глэмпинги, шале и юрты", stock: "Тейбл-тенты, кардхолдеры и смарт-ключи · 22 номера", monthly: 45_000_000, unit: "блок", months: 12, total: 540_000_000, points: ["glamping", "chalet", "yurts"] },
  { id: "tubing", name: "Тюбинг", stock: "Локация целиком", monthly: 30_000_000, unit: "лок.", months: 12, total: 360_000_000, points: ["tubing"] },
  { id: "winter-track", name: "Зимняя трасса", stock: "Локация целиком", monthly: 20_000_000, unit: "лок.", months: 3, total: 60_000_000, points: ["winter-track"] },
  { id: "aqua", name: "Аквазона и бассейн-бар", stock: "Оформление бара и зонты", monthly: 20_000_000, unit: "лок.", months: 3, total: 60_000_000, points: ["aqua"] },
  { id: "topchan", name: "Пикник-зона / Топчаны", stock: "40 топчанов · щит и тейбл-тент или салфетница", monthly: 1_500_000, unit: "ед.", months: 6, total: 360_000_000, points: ["topchan"] },
];

export const RATES_TOTAL = RATES.reduce((s, r) => s + r.total, 0);
export const STAY_POINTS = ["glamping", "chalet", "yurts"];

export function rateForPoint(pointId: string): Rate | undefined {
  return RATES.find((r) => r.points.includes(pointId));
}

/* ───────────── Digital по точкам ───────────── */

export const DIGITAL: Record<string, string> = {
  gates: "QR на носителе в пешеходной зоне ведёт на промостраницу. Можно измерять переходы с этой точки.",
  "parking-ev": "QR у зарядки открывает страницу модели, сервиса или записи на тест-драйв. Можно измерять переходы и записи.",
  restaurant: "QR в печатном меню ведёт к предложению партнёра. Можно измерять переходы и активации кода.",
  "summer-restaurant": "Сезонный QR-промокод связывает заказ на месте с цифровой акцией. Можно считать активации.",
  aqua: "QR у бара открывает условия акции, а оформление может попасть в кадр. Измеряются переходы и активации, если настроена аналитика.",
  glamping: "Карточка в welcome-наборе ведёт к цифровому предложению. Можно считать переходы по отдельной ссылке.",
  chalet: "QR на печатной карточке открывает предложение для гостей шале. Можно измерять переходы с карточки.",
  yurts: "QR на карточке ведёт к странице бренда или цифровому гиду. Можно измерять открытия.",
  "parking-mid": "Брендированный участок можно включить в цифровой гид по курорту. По меткам ссылки измеряются открытия.",
  "parking-top": "QR на безопасной пешеходной точке ведёт к акции для гостей пикник-зоны. Можно измерять переходы.",
  topchan: "Подходит для платёжного бренда: QR для заказа или оплаты и промокод. Согласуем измерение переходов или активаций.",
  tubing: "Оформление старта и финиша может попадать в короткие видео. QR в зоне ожидания ведёт к акции, где можно измерять переходы.",
  "winter-track": "Брендинг старта или финиша может попадать в зимние видео. Отдельная ссылка кампании помогает измерять переходы.",
};

/* ───────────── Отрасли: направляющие подборки ───────────── */

export type IndustryKey = "bank" | "telecom" | "auto" | "fmcg" | "retail";

export type Industry = {
  key: IndustryKey;
  title: string;
  purpose: string;
  /** Почему эти точки — одна фраза для маркетолога отрасли. */
  why: string;
  /** Рекомендованные точки и что именно бренд этой отрасли там делает. */
  picks: { point: string; idea: string }[];
};

export const INDUSTRIES: Industry[] = [
  {
    key: "bank",
    title: "Банки",
    purpose: "Заказ и оплата во время отдыха",
    why: "Гость платит несколько раз за визит — бренд банка стоит рядом с моментом оплаты.",
    picks: [
      { point: "topchan", idea: "QR-оплата и кешбэк на заказ к топчану — бренд в самый момент оплаты." },
      { point: "restaurant", idea: "Карта банка в меню и на чеке: бонус при оплате картой партнёра." },
      { point: "summer-restaurant", idea: "Летняя акция: кешбэк на блюда и напитки при оплате картой банка." },
      { point: "aqua", idea: "Бренд на зонтах и баре, оплата по QR у бассейна без наличных." },
    ],
  },
  {
    key: "telecom",
    title: "Телеком",
    purpose: "Подключение в точках ожидания",
    why: "Пока гость ждёт, он держит телефон в руках — удобный момент предложить тариф и связь.",
    picks: [
      { point: "tubing", idea: "Зона ожидания старта: Wi-Fi от оператора и QR на тариф." },
      { point: "restaurant", idea: "Пока готовится заказ — QR на подключение и бонус к тарифу." },
      { point: "parking-ev", idea: "Пока заряжается машина — промо тарифа и eSIM прямо с телефона." },
    ],
  },
  {
    key: "auto",
    title: "Авто",
    purpose: "Встреча с гостями на автомобиле",
    why: "Гости приезжают на своих машинах — бренд встречает их с первой минуты и провожает до выезда.",
    picks: [
      { point: "gates", idea: "Первый кадр въезда: бренд автодилера на арке ворот." },
      { point: "parking-ev", idea: "Брендированная зарядка и запись на тест-драйв электромобиля." },
      { point: "parking-top", idea: "Щиты у парковки пикник-зоны: модели для семейных поездок." },
      { point: "parking-mid", idea: "Флаги вдоль аллеи — присутствие на всём пути от машины к отдыху." },
    ],
  },
  {
    key: "fmcg",
    title: "FMCG",
    purpose: "Знакомство с продуктом во время отдыха",
    why: "Гость ест, пьёт и отдыхает — лучший момент попробовать продукт, а не просто увидеть его.",
    picks: [
      { point: "restaurant", idea: "Продукт в меню и дегустация прямо за столом." },
      { point: "summer-restaurant", idea: "Летнее меню с напитками бренда и сэмплинг." },
      { point: "aqua", idea: "Напитки бренда в бассейн-баре и брендированные зонты." },
      { point: "topchan", idea: "Продукт в наборе к топчану: снеки, напитки, промокод." },
    ],
  },
  {
    key: "retail",
    title: "Ритейл",
    purpose: "Товары в контексте поездки",
    why: "В горах гость думает о снаряжении, одежде и подарках — покажите товар там, где он нужен.",
    picks: [
      { point: "gates", idea: "Бренд на въезде: коллекция для гор и семейного отдыха." },
      { point: "chalet", idea: "Товары бренда в интерьере и welcome-наборе шале." },
      { point: "tubing", idea: "Одежда и аксессуары в кадре видео со спуска." },
      { point: "winter-track", idea: "Зимняя коллекция у старта и финиша трассы." },
    ],
  },
];

export const industryByKey = (k: string | null | undefined) => INDUSTRIES.find((i) => i.key === k) ?? null;

export const fmtSum = (n: number) => `${new Intl.NumberFormat("ru-RU").format(n).replace(/ /g, " ")} сум`;
