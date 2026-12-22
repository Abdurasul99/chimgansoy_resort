/**
 * Партнёрский раздел — предложение для брендов (макет Codex от 19.11.2026,
 * решения владельца). Ставки — для первых рекламодателей, без НДС, монтажа и печати.
 * Статистика Instagram — по данным курорта за отчётный период.
 */

export const PARTNER_CONTACTS = {
  phoneLabel: "+998 99 808 83 23",
  tel: "tel:+998998088323",
  whatsapp: "https://wa.me/998998088323",
  whatsappNumber: "998998088323",
  telegram: "https://t.me/BayanshirinCMO",
  telegramLabel: "@BayanshirinCMO",
  email: "manager@chimgandarbaza.uz",
  /** Часы связи отдела партнёрств (не режим работы курорта). */
  hours: "Отдел партнёрств · ежедневно 10:00–17:00",
  address: "Чимган, Ташкентская область",
};

/** Публичные факты (формулировка владельца): одна и та же везде в разделе. */
export const GUESTS_YEAR = 250_000;

export const DIGITAL_CARD = {
  title: "Digital усиливает размещение",
  text: "Бренд может быть заметен до визита в публикациях о курорте, во время отдыха и после поездки в фото и Reels гостей. Материалы амбассадоров и партнёров знакомят с теми же локациями свою аудиторию.",
  note: "Форматы участия в контенте курорта согласуем отдельно.",
};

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
];

/* ───────────── Ставки ───────────── */

/** Условия для первых партнёров — единый текст для всех страниц (управляющий, 22.12.2026). */
export const EARLY_PRICE = {
  badge: "до −40%",
  title: "Ставки для первых партнёров",
  text: "Первые рекламодатели курорта получают ставки до 40% ниже плановых. К плановым ставкам перейдём по мере развития проекта.",
  terms: "Ставки действуют при пакетном размещении. Состав пакета и итоговую стоимость обсуждаем на переговорах.",
};

export type RateId =
  | "gates" | "parking-ev" | "parking-top" | "parking-mid" | "restaurant" | "summer-restaurant"
  | "stay" | "tubing" | "winter-track" | "aqua" | "topchan";

export type Rate = {
  id: RateId;
  name: string;
  stock: string;
  /** Ставка первого партнёра в месяц, сум. */
  monthly: number;
  /** Плановая ставка в месяц, сум. */
  planned: number;
  unit: "ед." | "лок." | "блок";
  /** Минимальный срок, мес. */
  months: number;
  /** Итог за весь инвентарь за минимальный срок по ставке первого партнёра, сум. */
  total: number;
  /** Точки карты, к которым относится строка. */
  points: string[];
};

export const RATES: Rate[] = [
  { id: "gates", name: "Ворота", stock: "6 рекламных поверхностей", monthly: 2_100_000, planned: 3_500_000, unit: "ед.", months: 12, total: 151_200_000, points: ["gates"] },
  { id: "parking-ev", name: "Парковка и электрозарядка", stock: "3 рекламных щита", monthly: 1_500_000, planned: 2_500_000, unit: "ед.", months: 12, total: 54_000_000, points: ["parking-ev"] },
  { id: "parking-top", name: "Верхняя парковка", stock: "3 рекламных щита", monthly: 1_500_000, planned: 2_500_000, unit: "ед.", months: 12, total: 54_000_000, points: ["parking-top"] },
  { id: "parking-mid", name: "Парковка вдоль аллеи", stock: "7 флагштоков", monthly: 1_800_000, planned: 3_000_000, unit: "ед.", months: 12, total: 151_200_000, points: ["parking-mid"] },
  { id: "restaurant", name: "Ресторан", stock: "Локация целиком", monthly: 3_000_000, planned: 5_000_000, unit: "лок.", months: 12, total: 36_000_000, points: ["restaurant"] },
  { id: "summer-restaurant", name: "Летний ресторан", stock: "Локация целиком", monthly: 3_000_000, planned: 5_000_000, unit: "лок.", months: 4, total: 12_000_000, points: ["summer-restaurant"] },
  { id: "stay", name: "Глэмпинги, шале и юрты", stock: "Визуальное оформление, текстиль, кардхолдеры и смарт-ключи · 22 номера", monthly: 27_000_000, planned: 45_000_000, unit: "блок", months: 12, total: 324_000_000, points: ["glamping", "chalet", "yurts"] },
  { id: "tubing", name: "Тюбинг", stock: "Локация целиком", monthly: 18_000_000, planned: 30_000_000, unit: "лок.", months: 12, total: 216_000_000, points: ["tubing"] },
  { id: "winter-track", name: "Зимняя трасса", stock: "Локация целиком", monthly: 12_000_000, planned: 20_000_000, unit: "лок.", months: 3, total: 36_000_000, points: ["winter-track"] },
  { id: "aqua", name: "Аквазона и бассейн-бар", stock: "Оформление бара и зонты", monthly: 12_000_000, planned: 20_000_000, unit: "лок.", months: 3, total: 36_000_000, points: ["aqua"] },
  { id: "topchan", name: "Пикник-зона / Топчаны", stock: "40 топчанов · щит и оформление стола", monthly: 900_000, planned: 1_500_000, unit: "ед.", months: 6, total: 216_000_000, points: ["topchan"] },
];

export const RATES_TOTAL = RATES.reduce((s, r) => s + r.total, 0);
export const STAY_POINTS = ["glamping", "chalet", "yurts"];

export function rateForPoint(pointId: string): Rate | undefined {
  return RATES.find((r) => r.points.includes(pointId));
}

/* ───────────── Отрасли: подборки ───────────── */

export type IndustryKey = "bank" | "telecom" | "auto" | "fmcg" | "retail";

export type Industry = {
  key: IndustryKey;
  title: string;
  /** Одна фраза о маршруте гостя — текст плашки. */
  route: string;
  /** Рекомендованные точки и сценарий «Как проходит отдых» для этой отрасли. */
  picks: { point: string; idea: string }[];
};

export const INDUSTRIES: Industry[] = [
  {
    key: "bank",
    title: "Банки",
    route: "От заказа за общим столом до расчёта в конце отдыха.",
    picks: [
      { point: "topchan", idea: "Компания выбирает еду и напитки, остаётся за общим столом и рассчитывается за заказ. Это точка самого плотного потока оплат на курорте." },
      { point: "restaurant", idea: "Гость смотрит меню, делает заказ и возвращается к расчёту в конце обеда. Бренд может быть знакомым ориентиром на протяжении всего визита в ресторан." },
      { point: "summer-restaurant", idea: "Гости выбирают столик на открытом воздухе, обедают и рассчитываются перед продолжением прогулки." },
      { point: "aqua", idea: "Компания отдыхает у воды и делает паузы у бара. Решение о покупке возникает внутри самого отдыха." },
    ],
  },
  {
    key: "telecom",
    title: "Телеком",
    route: "Ожидание и паузы между активностями.",
    picks: [
      { point: "tubing", idea: "Перед стартом гости ждут очередь и держат телефоны под рукой, чтобы снять спуск или договориться, где встретиться." },
      { point: "restaurant", idea: "За столом гости делают паузу, обсуждают планы на оставшийся день и делятся фотографиями поездки." },
      { point: "parking-ev", idea: "После остановки гость уточняет, куда идти и где встретиться с компанией. Зарядка даёт дополнительный интервал ожидания." },
    ],
  },
  {
    key: "auto",
    title: "Авто",
    route: "Приезд, парковка и отъезд на автомобиле.",
    picks: [
      { point: "gates", idea: "На въезде машина проходит первый ориентир курорта. На обратном пути этот же ориентир завершает поездку." },
      { point: "parking-ev", idea: "Гость выбирает место, паркуется и готовится к отдыху. Владелец электромобиля останавливается у зарядной станции." },
      { point: "parking-top", idea: "Гости оставляют машину рядом с маршрутом к пикник-зоне, достают вещи и продолжают путь пешком." },
      { point: "parking-mid", idea: "Поездка на машине переходит в прогулку. Гость проходит вдоль линии парковки и флагов до следующей точки отдыха." },
    ],
  },
  {
    key: "fmcg",
    title: "FMCG",
    route: "Обед, пикник и отдых у воды.",
    picks: [
      { point: "restaurant", idea: "Гости рассматривают меню, обсуждают блюда и напитки и видят заказ на общем столе." },
      { point: "summer-restaurant", idea: "Летний обед на открытом воздухе задаёт контекст для еды и напитков во время поездки." },
      { point: "aqua", idea: "Между купанием и отдыхом у бассейна гости останавливаются за напитком или перекусом." },
      { point: "topchan", idea: "Еда и напитки становятся частью общего пикника, который гости проводят за столом." },
    ],
  },
  {
    key: "retail",
    title: "Ритейл",
    route: "Приезд, проживание и активный отдых в горах.",
    picks: [
      { point: "gates", idea: "На въезде гость видит первый ориентир поездки. На выезде этому же кадру достаётся роль финального плана." },
      { point: "chalet", idea: "Гости раскладывают вещи, отдыхают после прогулки и готовятся к следующему выходу на курорт." },
      { point: "tubing", idea: "Перед спуском гость готовится к активности, затем встречается с компанией у финиша." },
      { point: "winter-track", idea: "Подготовка к зимнему спуску, движение и остановка на финише показывают вещи и экипировку в реальной поездке." },
    ],
  },
];

/** Цвета сезонов (пакет Codex 02): текст / фон. «Все точки» — графит. */
export const SEASON_STYLE = {
  all: { fg: "#2b3338", bg: "#eceae4", label: "Все точки" },
  summer: { fg: "#98511C", bg: "#FBEBD4", label: "Летний сезон" },
  winter: { fg: "#255879", bg: "#E3F1F8", label: "Зимний сезон" },
} as const;


export const industryByKey = (k: string | null | undefined) => INDUSTRIES.find((i) => i.key === k) ?? null;

export const fmtSum = (n: number) => `${new Intl.NumberFormat("ru-RU").format(n).replace(/ /g, " ")} сум`;


export function selectedRateTotals(ids: readonly string[]) {
  const chosen = RATES.filter(rate => ids.includes(rate.id));
  return {
    chosen,
    zones: new Set(chosen.flatMap(rate => rate.points)).size,
    monthly: chosen.reduce((sum, rate) => {
      const units = Number(rate.stock.match(/^(\d+)\s/)?.[1] ?? 1);
      return sum + rate.monthly * units;
    }, 0),
    total: chosen.reduce((sum, rate) => sum + rate.total, 0),
    /** Разница с плановыми ставками за минимальные сроки. */
    saving: chosen.reduce((sum, rate) => sum + Math.round(rate.total * (rate.planned / rate.monthly - 1)), 0),
  };
}
