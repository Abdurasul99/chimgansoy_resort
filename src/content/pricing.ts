import type { ActivitySlug } from "./activity-slugs";
import type { LocalizedString } from "./types";

export type PriceItem = {
  key: string;
  icon: "car" | "topchan" | "kurpacha" | "kazan" | "mangal" | "firewood" | "charcoal";
  title: LocalizedString;
  subtitle?: LocalizedString;
  weekday: number;
  weekend: number;
};

/**
 * Day products are sold again.
 *
 * The topchan was withdrawn when the site was repositioned as a resort, and
 * these two positions sat here unrendered so the numbers would survive. The
 * operator has since put them back on the public tariff poster and asked for a
 * booking form, so `dayUse` is live again and quoted by both assistants.
 *
 * Every figure below is verbatim from that poster — do not "tidy" them: the
 * mangal, firewood and charcoal genuinely cost the same seven days a week,
 * while the topchan, entry and kazan double at the weekend.
 */
export const dayUse: PriceItem[] = [
  {
    key: "entry",
    icon: "car",
    title: { ru: "Парковочное место", uz: "Avtoturargoh joyi", en: "Parking space" },
    subtitle: { ru: "1 автомобиль", uz: "1 avtomobil", en: "per car" },
    // Платят все гости без проживания (Роман, 10.12.2026) — см. parkingPricing.
    weekday: 50_000,
    weekend: 50_000,
  },
  {
    key: "topchan",
    icon: "topchan",
    title: { ru: "Топчан", uz: "Topçan", en: "Topchan" },
    subtitle: { ru: "аренда, до 8 чел.", uz: "ijara, 8 kişigaça", en: "rental, up to 8 people" },
    // Прайс на активности от 18.12.2026: 500 000 за аренду, одна цена всю неделю.
    weekday: 500_000,
    weekend: 500_000,
  },
];

/**
 * Topchan rental — the day product the whole booking form is built around.
 *
 * `inventory` is deliberately NOT rendered anywhere a guest can see it. The
 * operator's instruction was to track how many of the thirty are taken, not to
 * advertise the number: "осталось 2 из 30" invents urgency the venue never
 * asked for, and "осталось 29" reads as an empty resort. It exists so the
 * Telegram bot can answer "сколько свободно на субботу" from the request log.
 */
export const topchanPricing = {
  /** One topchan seats up to this many guests; bigger parties take several. */
  capacity: 8,
  /** How many exist on the property. Internal — see the note above. */
  inventory: 30,
  /**
   * Окно дневного отдыха на топчане (оператор, 2026-08-17). До этого стояло
   * 08:00–20:00 с постера — предположение, помеченное здесь как требующее
   * подтверждения; оператор подтвердил другое: топчан работает 10:00–18:00.
   *
   * У бассейна СВОИ часы, и он закрывается позже — не сводить их в одну
   * константу: гость, приехавший на топчан к семи вечера, приедет зря.
   */
  hours: "10:00–18:00",
  /**
   * Единый тариф Пн–Вс — прайс на активности от 18.12.2026 («Тапчан: аренда,
   * до 8 человек»). До него было 300 000 (постер от 08.08.2026).
   */
  rent: { weekday: 500_000, weekend: 500_000 },
};

/**
 * Зимние активности — «Прайс на активности», цены на 18.12.2026 (прислал
 * владелец 30.12.2026, PDF «Prais i pravila A4»). Платят за время катания,
 * одна цена всю неделю. Часов работы в прайсе нет — время подтверждает
 * администратор, поэтому и на сайте часы не называются.
 *
 * Список времён — код, цена правится в админке (ключи activity.<slug>.<минуты>).
 */
export type ActivityTariff = { minutes: number; price: number };

export const activityPricing: Record<ActivitySlug, ActivityTariff[]> = {
  buggy: [
    { minutes: 10, price: 100_000 },
    { minutes: 20, price: 200_000 },
    { minutes: 30, price: 250_000 },
  ],
  snezhok: [
    { minutes: 10, price: 100_000 },
    { minutes: 20, price: 200_000 },
    { minutes: 30, price: 250_000 },
  ],
  sanki: [
    { minutes: 30, price: 50_000 },
    { minutes: 60, price: 100_000 },
  ],
};

/**
 * Tubing hill — priced by rides, not by time or by day of week.
 *
 * The operator gave two packages and no weekday/weekend split, so there is no
 * tariff band here: a Saturday ride costs the same as a Tuesday one. Order
 * matters — the form renders these in sequence and the server trusts the index.
 */
export const tubingPricing = {
  packages: [
    { rides: 2, price: 50_000 },
    { rides: 4, price: 100_000 },
  ],
  /**
   * ALL-SEASON, not a winter product. An earlier revision here promised only
   * "runs on snow, dates confirmed by the administrator" — the operator has
   * since confirmed the track works year-round, which is the whole point of
   * building it with a powered lift rather than relying on a slope.
   */
  allSeason: true,
  /**
   * Часы горки (оператор, голосом 17.08.2026): «утром тюбинг работает с 10»,
   * «после восьми катание запрещается».
   *
   * Своё окно, третье по счёту: топчан закрывается в 18:00, бассейн — в 20:00
   * для посетителей и в 20:00 для проживающих, горка тоже до 20:00, но
   * открывается в 10:00.
   */
  hours: "10:00–20:00",
  /**
   * Сколько спусков включено проживающему — ОДИН НА ГОСТЯ (оператор, голосом
   * 17.08.2026: «для жильцов тюбинг по одному катанию бесплатно»).
   *
   * Прежняя формулировка «2 спуска глэмпингу, 4 шале» говорила то же самое
   * другими словами: это ровно базовая вместимость домиков, помноженная на
   * один спуск. Правило записано на гостя, потому что так его назвал оператор
   * и потому что при доплате за дополнительное место вопрос «а ему спуск
   * положен» решается сам собой.
   */
  includedRidesPerGuest: 1,
  /**
   * Оговорка оператора, сказанная дважды: бесплатный спуск действует ТОЛЬКО
   * при работающей горке, и кататься без инструктора нельзя ни в какое время.
   * Первое — про погоду и техработы, второе — про безопасность.
   */
  onlyWhenOperating: true,
  instructorRequired: true,
  /** Track dimensions, metres. */
  length: 160,
  width: 6,
  /** How many can descend at once. */
  simultaneous: 5,
};

/**
 * The pool complex.
 *
 * The area bounced between 680 and 380 m² while the operator was compiling the
 * specs; they confirmed 680 on 2026-08-02 and that is what the site states.
 */
export const poolFacts = {
  areaSqm: 680,
  /**
   * Два типа бунгало, названия от оператора (2026-08-08): Standard до 4 гостей
   * и Family до 10. `count` — это не справка, а лимит брони: форма ставит его
   * в max, а серверный экшен обрезает по нему присланное число.
   *
   * Имена латиницей во всех локалях — так они звучат у оператора и на табличках
   * на территории; переводить «Стандарт» значило бы развести сайт с реальностью.
   */
  bungalows: {
    small: { name: "Standard", count: 8, capacity: 4 },
    large: { name: "Family", count: 4, capacity: 10 },
  },
};

export const priceList: PriceItem[] = [
  {
    key: "kazan",
    icon: "kazan",
    title: { ru: "Аренда казана", uz: "Qozon ijarasi", en: "Kazan rental" },
    // Единый тариф Пн–Вс по постеру.
    weekday: 100_000,
    weekend: 100_000,
  },
  {
    key: "mangal",
    icon: "mangal",
    title: { ru: "Аренда мангала", uz: "Mangal ijarasi", en: "BBQ grill rental" },
    weekday: 50_000,
    weekend: 50_000,
  },
  {
    key: "firewood",
    icon: "firewood",
    title: { ru: "Дрова", uz: "Ötin", en: "Firewood" },
    subtitle: { ru: "1 вязанка", uz: "1 dasta", en: "1 bundle" },
    weekday: 50_000,
    weekend: 50_000,
  },
  {
    key: "charcoal",
    icon: "charcoal",
    title: { ru: "Уголь", uz: "Kömir", en: "Charcoal" },
    subtitle: { ru: "1 кг", uz: "1 kg", en: "1 kg" },
    weekday: 30_000,
    weekend: 30_000,
  },
];

/**
 * `dayUseInfo`, `whatToBring` and `includedPerks` lived here too. All three were
 * read only by <PriceList>, which is deleted along with the day visit, and all
 * three were day-visit copy ("Продукты для шашлыка", "Чистая зона отдыха",
 * hours 08:00–18:00). Removed rather than left as dead exports; `git show
 * HEAD~1:src/content/pricing.ts` has them if the format reopens.
 */
/**
 * Pool day pass — fixed, unlike the stay rates, which the booking engine sets
 * per date.
 *
 * ASSUMPTION worth confirming: these are per person. venue-facts.ts already
 * says the pool is priced per person, and the
 * form says «с человека» on the strength of that. If the figure is per booking
 * instead, change `perPerson` here and the form, the FAQ and the AI knowledge
 * base all follow.
 */
/**
 * Pool day pass, from the operator's own tariff poster.
 *
 * Two age bands and two day bands. The weekend band is Пт–Вс — Friday counts
 * as a weekend day here, which is what the poster says and what the retired
 * day-use list also used. (An earlier revision had it as Сб–Вс on a verbal
 * correction; the poster overrides that.)
 *
 * `holidaysAsWeekend` is documented rather than implemented: the poster prices
 * public holidays at the weekend rate, but there is no holiday calendar in the
 * codebase, so the site quotes the weekday rate on a weekday holiday and the
 * administrator corrects it at confirmation.
 */
export const poolPricing = {
  /**
   * Часы ПОСЕТИТЕЛЯ — того, кто покупает дневной билет. Именно это время
   * печатают форма заявки, тариф и ответы гостю: страница бассейна продаёт
   * дневной вход.
   *
   * За сутки цифра менялась дважды: 16 августа оператор назвал 10:00–22:00,
   * 17-го уточнил — у проживающих и у посетителей окна РАЗНЫЕ, и закрывается
   * бассейн в 20:00. Одной строкой это не описывается, поэтому их две.
   */
  hours: "10:00–20:00",
  /** Проживающим в шале и глэмпинге бассейн открывается на два часа раньше. */
  hoursForStayingGuests: "08:00–20:00",
  freeForStayingGuests: true,
  holidaysAsWeekend: true,

  /** Adults and children 15 and over. */
  adult: { weekday: 100_000, weekend: 200_000 },
  /** Children 5–15. Under 5 are free when accompanied by an adult. */
  child: { weekday: 50_000, weekend: 100_000 },
  freeChildUnder: 5,

  /**
   * Бассейн вокруг проживания — дополнительные условия оператора от 17.08.2026.
   *
   * ДО ЗАЕЗДА: гость с подтверждённой бронью купается бесплатно, ожидая
   * заселения. Это не «ранний заезд» — домик не выдаётся и не оплачивается.
   *
   * ПОСЛЕ ВЫЕЗДА: проживание кончилось, и бассейн больше не входит в его
   * стоимость — фиксированные ${money} за день, независимо от дня недели и
   * от того, сколько стоил дневной билет. Именно поэтому это отдельное число,
   * а не ссылка на adult.weekday: полоса Пн–Чт / Пт–Вс здесь не действует.
   */
  beforeCheckInFree: true,
  afterCheckOut: 100_000,

  /** Paid extras. Bungalow rental does NOT include entry tickets. */
  extras: {
    towel: 30_000,
    bungalow4: 300_000,
    bungalow10: 500_000,
  },

  weekdayLabel: { ru: "Пн–Чт", uz: "Du–Pa", en: "Mon–Thu" } satisfies LocalizedString,
  weekendLabel: { ru: "Пт–Вс и праздники", uz: "Ju–Ya va bayramlar", en: "Fri–Sun & holidays" } satisfies LocalizedString,
  perPersonLabel: { ru: "с человека", uz: "kişi boşiga", en: "per person" } satisfies LocalizedString,
};

/**
 * Parking for one car — charged to guests WITHOUT a stay (Роман, 10.12.2026;
 * until then — to tubing visitors only, one price all week).
 *
 * Entry to the grounds is free for everyone, and parking is free for staying
 * guests. The price once appeared on the pool and topchan forms and overstated
 * both totals; those forms have no car field, and only TubingRequestForm shows
 * it as a separate note.
 */
export const parkingPricing = {
  /**
   * Пн–Чт, за автомобиль. Ключ `flat` остался с 08.08.2026, когда цена была
   * одной на всю неделю: под ним в админке может лежать правка оператора, и
   * переименование её осиротило бы.
   *
   * Роман (CMO/CEO), 10.12.2026 — сверка онлайн-консьержа, п. 6: Пн–Чт
   * 50 000, Пт–Вс и праздничные дни 100 000 сум за машину; проживающие гости
   * за парковку не платят.
   */
  flat: 50_000,
  /** Пт–Вс и праздничные дни, за автомобиль (Роман, 10.12.2026). */
  weekend: 100_000,
};

export const priceLabels = {
  weekdaysLabel: { ru: "Пн–Чт", uz: "Du–Pa", en: "Mon–Thu" } satisfies LocalizedString,
  weekendLabel: { ru: "Пт–Вс", uz: "Ju–Ya", en: "Fri–Sun" } satisfies LocalizedString,
  currencyShort: { ru: "сум", uz: "söm", en: "UZS" } satisfies LocalizedString,
};

/**
 * Прайс проживания оператора по ночам — объявлен 24.09.2026.
 *
 *   ночи с воскресенья по четверг   глэмпинг 1 500 000   шале 3 000 000
 *   ночь с пятницы на субботу                1 650 000        3 300 000
 *   ночь с субботы на воскресенье            1 800 000        3 600 000
 *
 * ГДЕ ЭТИ ЧИСЛА НАСТОЯЩИЕ. Гость платит то, что считает Exely, — там оператор
 * и меняет цены, а сайт читает их вживую (src/lib/exely.ts). Здесь прайс лежит
 * как ориентир для шахматки в админке, которая иначе показывала бы пустоту на
 * датах, где Exely молчит. На гостевые страницы эти числа НЕ выводятся:
 * второй источник одной цены — ровно то, от чего предостерегает
 * src/lib/price-catalog.ts.
 *
 * Полос три, а не «будни/выходные», и это не та неделя, что у дневных услуг:
 * у бассейна и топчана выходные — пт, сб, вс (isWeekendISO), а здесь ночь
 * на воскресенье стоит по будничной цене, а пятница и суббота — каждая своя.
 */
export const stayNightRates = {
  glamping: { sunThu: 1_500_000, fri: 1_650_000, sat: 1_800_000 },
  cottage: { sunThu: 3_000_000, fri: 3_300_000, sat: 3_600_000 },
} as const;

export type StayNightBand = "sunThu" | "fri" | "sat";

/** Полоса прайса для ночи, начинающейся в указанную дату (ISO). */
export function stayNightBand(iso: string): StayNightBand {
  const day = new Date(`${iso}T12:00:00Z`).getUTCDay(); // 0 = вс … 6 = сб
  return day === 5 ? "fri" : day === 6 ? "sat" : "sunThu";
}

/**
 * How many guests a cabin's rate covers, and how many it can hold at all.
 *
 * Operator, 2026-08-05: "Глемпинг стандарт - 2 человека. Максимум +1. Шале
 * стандарт 4 человека. Максимум +2."
 *
 * The site said only "до 3 гостей" and "до 6 гостей" before this, which is the
 * MAXIMUM and says nothing about what the price covers. That gap had already
 * produced a wrong answer in production: asked about four adults and a
 * six-year-old in a chalet, the concierge replied "5 человек — дополнительная
 * плата не требуется", because six was the only number it knew. Under the base
 * of four that party owes one adult place and one child place.
 *
 * `base` is what the nightly rate includes; every guest beyond it is charged
 * per extraGuestPricing. `max` is a hard limit — beds, not money — so a party
 * over it needs a second cabin, not a bigger surcharge.
 */
export const cabinOccupancy = {
  glamping: { base: 2, max: 3 },
  cottage: { base: 4, max: 6 },
  // Юрта (07.12.2026): «до 3 с доплатой» у владельца, максимум 3 в Exely —
  // тариф на двоих, как у глэмпинга.
  yurt: { base: 2, max: 3 },
} as const;

/**
 * The extra-person charge on top of a cabin's rate.
 *
 * These figures took three passes to settle, so the trail is worth keeping:
 *
 *   1. The operator's shorthand "400 глемпинг / 400 шале" was read as 400 000
 *      per cabin type, flagged at the time as an inference about the magnitude.
 *   2. A "Прочее" list arrived quoting 1 000 000 adult / 500 000 child /
 *      500 000 guest visit, which looked like a correction and was applied.
 *   3. Роман (CMO/CEO) settled it on 2026-08-05: "Взрослый - 400 000 /
 *      Детский 4 - 12 лет - 300 000 / Дети до 3 лет - бесплатно", confirmed as
 *      covering both cabin types — "это шале и глемпинг? — да, универсальный
 *      ценник" — plus "услуга гостевого визита в Шале – 300.000 сум."
 *
 * So the 1 000 000 / 500 000 pair in step 2 was never live long enough to be
 * quoted to a guest, and the numbers below are the ones the commercial lead
 * signed off. What step 2 DID get right, and what stands, is the shape: the
 * charge varies by the guest's age, not by which cabin they sleep in. Hence one
 * `adult` figure rather than a glamping/cottage pair.
 *
 * `guestVisitCottage` is a different product entirely: a visitor who comes to
 * someone else's chalet for the day and does not sleep there.
 *
 * Ages: 0–4 free, 5–11 at the child rate, 12+ at the adult rate.
 * `freeThroughAge` is inclusive — a three-year-old is free — which is why it is
 * not named `freeUnderAge` any more.
 *
 * Distinct from poolPricing.freeChildUnder, which is 5: that is a day ticket to
 * the water, this is a bed. Do not merge them.
 */
export const extraGuestPricing = {
  /**
   * Доп. место за ночь. Возрастная вилка вернулась (оператор, 2026-08-16):
   * с 12 лет — 600 000, дети 5–11 — 400 000, до 4 лет включительно бесплатно.
   * С 10 по 16 августа ставка была единой — 500 000 для всех от четырёх лет.
   *
   * Двенадцатилетний платит по ВЗРОСЛОЙ ставке: оператор подтвердил границу
   * отдельно, потому что «5-12» и «12+» в его записке пересекались на этом
   * возрасте. Так же устроен тариф бассейна — там «дети 5–15», а платят как
   * взрослые уже с пятнадцати.
   *
   * Ключ админки остался `extraGuest.adult` — под ним лежит правка оператора,
   * и переименование её осиротило бы.
   */
  adult: 600_000,
  /** Ребёнок 5–11 лет. */
  child: 400_000,
  /** С этого возраста место платное. Младше — бесплатно. */
  chargedFromAge: 5,
  childFrom: 5,
  childTo: 11,
  /** С этого возраста считают по взрослой ставке. */
  adultFromAge: 12,
  /** Children of this age and younger are not charged an extra place at all. */
  freeThroughAge: 4,
  /** A day visitor to a chalet who does not stay the night. Per visit. */
  guestVisitCottage: 300_000,
} as const;

/**
 * The stay terms a guest needs before booking, not at the door.
 *
 * Сегодня эталон — Публичная оферта ред. № 4 от 05.12.2026. Исторически:
 * every figure here came from the operator's signed documents of 5 August 2026
 * — Публичная оферта and Политика возврата и отмены, Редакция № 1 — which are
 * reproduced verbatim on /legal/* from those same .docx files (see
 * scripts/build-legal.js). Where an informal message from the operator and the
 * document disagree, the document wins: it is what the guest accepts at
 * booking and what a dispute is decided on.
 *
 * Two figures were changed BACK on 2026-08-06 because of exactly that:
 *
 *  • checkIn was moved to 15:00 on 2026-08-05 from a "Прочее" list after a
 *    review of the signed documents. The same "Прочее" list had already been
 *    wrong once about the extra-guest rate.
 *
 *  • The prepayment was described as flatly non-refundable. The signed policy
 *    grants a FULL refund five days out and keeps at most 50 % of the first
 *    night up to 48 hours — see
 *    `accommodationCancellation`. The site was refusing refunds the contract
 *    gives, which is the worse direction of the two to be wrong in.
 */
export const stayRules = {
  /** Оферта, п. 4.2: расчётное время заезда. */
  checkIn: "15:00",
  /** Оферта, п. 4.2: расчётный час. */
  checkOut: "12:00",
  /**
   * Срок на предоплату после оформления брони — оферта ред. № 4, п. 3.6: от 1
   * до 24 часов, точный срок зависит от спроса и сообщается в информации о
   * бронировании, по платёжной ссылке — не больше 24 часов. Всё это время
   * домик удерживается за гостем (с 1 августа по 04.12.2026 был ровно час, и
   * домик за гостем НЕ держали).
   */
  prepayWithin: { ru: "от 1 до 24 часов", uz: "1 soatdan 24 soatgaça", en: "1 to 24 hours" },
  /**
   * Доля предоплаты за ПРОЖИВАНИЕ — оферта ред. № 4, п. 3.5 (до 05.12.2026 —
   * 100 %). Остаток вносится при заселении (п. 3.9). Дневной отдых оплачивается
   * полностью (100 %).
   */
  prepayShare: 0.5,
  /**
   * Завтрак. Стоял цифрами в семи местах — меню, перки домиков, FAQ, оба
   * брифинга и шторка бронирования: ровно та россыпь, из-за которой время
   * расходится при первой же правке.
   */
  breakfast: "08:00–11:00",
  /** Правила пребывания, п. 1.9 — тишина на территории. */
  quietFrom: "23:00",
  quietTo: "08:00",
} as const;

/**
 * Туристский (гостиничный) сбор — per person, per night, on top of the rate.
 *
 * Оферта, п. 5.1.5: charged separately at check-in for every night, from
 * Uzbek citizens and foreigners alike. The two rates are set by law and differ
 * by an order of magnitude, which is precisely why the site must not quote "a
 * tourist levy" without saying which one applies to the reader.
 *
 * Figures from the operator, 2026-08-06.
 */
/*
 * Возвратного депозита за домик больше нет: оферта ред. № 4 (05.12.2026),
 * п. 5.1.6 — «Депозит при заселении не взимается», ущерб оформляется актом и
 * возмещается по разделу 9. Константа и поле админки «Возвратный депозит за
 * домик» удалены вместе с ним, чтобы ни сайт, ни ИИ не называли платёж,
 * которого нет.
 */

/**
 * Туристский сбор.
 *
 * Уточнение оператора (2026-08-11): сбор взимается **только с иностранных
 * граждан и лиц без гражданства** при заселении в глэмпинг и шале. С граждан и
 * резидентов Узбекистана он НЕ берётся — до этого сайт называл им 1 692 сум,
 * то есть выставлял платёж, которого нет.
 *
 * Ставка — «действующая на дату заезда»: её устанавливает государство и может
 * поменять без нашего участия. Поэтому цифра здесь и в админке — справочная, а
 * тексты обязаны говорить «в размере, действующем на дату заезда», и никогда —
 * «ровно столько», иначе при первом же изменении закона сайт начнёт врать.
 */
export const touristTax = {
  /**
   * Легаси. Ставки для резидентов не существует; поле оставлено, чтобы не
   * ломать форму данных и сохранённый патч оператора, но ни один текст его
   * больше не печатает.
   */
  resident: 0,
  /**
   * Иностранные граждане и лица без гражданства, за ночь с человека.
   *
   * 44 000 = 10 % БРВ (440 000 сум с 01.09.2026) — ставка для отеля на 11–40
   * номеров; дети-иностранцы до 16 лет освобождены (рабочий контекст Романа,
   * раздел 8; сверка консьержа 10.12.2026, п. 1). До 10.12.2026 стояло
   * 61 800 — бот называл его гостям.
   */
  nonResident: 44_000,
} as const;

/**
 * Ранний заезд и поздний выезд — оферта ред. № 4, пп. 5.2.1–5.2.2.
 *
 * Priced as a share of one night rather than a flat sum, so there is nothing to
 * keep in sync with the nightly rate. Subject to availability and prior
 * agreement in every case — the share is what it costs when granted, not a
 * promise that it will be.
 *
 * Ред. № 4: заезд с 00:00 до 13:00 — 50 % суток, с 13:00 до 15:00 — без
 * доплаты, если домик свободен. Особого тарифа на ночной приезд (00:00–06:00 —
 * «как 21 час») больше нет: п. 5.2.3 из оферты удалён.
 */
export const earlyLateCheck = {
  /** Заезд 00:00–13:00 — доля стоимости суток. */
  earlyShare: 0.5,
  /** С этого часа до расчётного заезда — без доплаты, при свободном домике. */
  earlyFreeFrom: "13:00",
  /** Выезд 12:00–18:00 — доля стоимости суток. */
  lateShare: 0.5,
  /** После 18:00 выезд оплачивается как полные сутки. */
  lateFullAfter: "18:00",
} as const;

const latePct = Math.round(earlyLateCheck.lateShare * 100);

/**
 * Поздний выезд — как его называют гостю. Утвердил Роман 05.10.2026: «50 % до
 * 18:00, стоимость от суммы тарифа на день заезда». Одна фраза на страницы
 * домиков, вопросы перед поездкой, консьержа и бота, чтобы цифра не разошлась.
 * Оферта (п. 5.2.2) по просьбе оператора не тронута.
 */
export const lateCheckOutNote: LocalizedString = {
  ru: `Поздний выезд до ${earlyLateCheck.lateFullAfter} — ${latePct} % тарифа на день заезда, при наличии свободных мест и по согласованию с администратором.`,
  uz: `Keç çiqiş ${earlyLateCheck.lateFullAfter} gaça — kiriş kunidagi tarifning ${latePct}%, böş joy bölsa va administrator bilan kelişilgan holda.`,
  en: `Late check-out until ${earlyLateCheck.lateFullAfter} costs ${latePct}% of the check-in day's rate, subject to availability and agreed with the administrator.`,
};

/**
 * Отмена бронирования ПРОЖИВАНИЯ — оферта ред. № 6 (18.12.2026), п. 6.4, и
 * Политика возврата и отмены ред. № 2 (18.12.2026), п. 2.1.
 *
 * Stated here as data so the room pages, the FAQ and both AI briefings quote
 * one set of numbers. Сроки считаются от 15:00 дня заезда, удержание — от
 * внесённой суммы (при брони через сайт это вся оплата, 100 %; через
 * Telegram/WhatsApp — предоплата 50 %):
 *  • за 5 суток и раньше — внесённое возвращается полностью (или переносится);
 *  • меньше 5 суток, но не позже чем за 48 часов — удерживается 50 %
 *    внесённого, остальное возвращается (ступень вернулась в ред. № 6; в
 *    ред. № 4–5 её не было);
 *  • меньше 48 часов или неявка — удерживается 100 %;
 *  • раннее бронирование — бронь, ОФОРМЛЕННАЯ за 15+ дней до заезда, —
 *    100 % при любом сроке; можно только перенести даты, обратившись не
 *    позднее чем за 5 суток;
 *  • праздничные дни (официальные праздники РУз и 31.12–10.01) и праздничные
 *    предложения — 100 % при любом сроке, без переноса.
 * Правило одинаково для всех дней недели, включая ночи Пт→Сб и Сб→Вс.
 *
 * Day-use services (бассейн, топчан, тюбинг) are NOT on this ladder: payment is
 * non-refundable on cancellation, no-show, lateness or unused time and is never
 * moved to another date (п. 6.5). The exceptions are the resort's own fault
 * (п. 6.11), force majeure (п. 6.12) and weather/closures (п. 6.13).
 */
export const accommodationCancellation = {
  /** Не позднее этого срока до заезда — возврат 100 % (кроме раннего бронирования и праздников). */
  fullRefundDays: 5,
  /** От fullRefundDays до этого числа часов до заезда — удерживается partialHoldShare внесённого. */
  partialRefundHours: 48,
  /** Доля внесённой суммы, которая удерживается между 5 сутками и 48 часами. */
  partialHoldShare: 0.5,
  /** Бронь, оформленная за столько дней до заезда и раньше, — «раннее бронирование»: невозвратна. */
  earlyBookingDays: 15,
} as const;

/**
 * Скидка раннего бронирования — считает код, а не Exely (Роман, сверка
 * онлайн-консьержа 10.12.2026, п. 3; рабочий контекст, раздел 6).
 *
 * −10 % при брони за 15–30 дней до заезда, −15 % — больше чем за 30 дней.
 * Не действует на ночь с субботы на воскресенье (на остальные ночи той же брони
 * действует), на праздничные ночи и на пакеты. В Exely она заведена не так:
 * брони с субботней ночью он даёт без скидки целиком, а у юрты тарифы раннего
 * бронирования заведены без скидки (сверено 08.12.2026). Гостю называется
 * итоговая сумма со скидкой, без разбивки.
 *
 * lastCheckin — прайс «Декабрь 2026 – март 2027»: скидки и акции действуют
 * для заездов по 31.03.2027 включительно, дальше условия публикуются заново.
 */
export const earlyBookingDiscount = {
  /** От стольких дней до заезда — −15 % («более чем за 30 дней»). */
  topFromDays: 31,
  topPercent: 15,
  /** От accommodationCancellation.earlyBookingDays (15) до 30 дней — −10 %. */
  percent: 10,
  lastCheckin: "2027-03-31",
} as const;

/**
 * Скидка именинникам (владелец, 12.12.2026, памятка «Скидки: когда действуют»):
 * 15 % на ОДНУ ночь и только на номер, где живёт именинник. Ночь — в окне ±3 дня
 * от дня рождения: есть в брони ночь дня рождения (заезд в этот день) — скидка
 * на неё, иначе на одну ночь из окна; остальные ночи по тарифу. Действует и в
 * праздники 2–10 января; на новогодний пакет 31.12–02.01 — нет. С ранним
 * бронированием не суммируется. Гостю — итог со скидкой, без разбивки.
 */
export const birthdayDiscount = {
  percent: 15,
  windowDays: 3,
  lastCheckin: earlyBookingDiscount.lastCheckin,
} as const;

/**
 * Праздничный период — ночи с 31.12 по 10.01 включительно: новогодний пакет
 * (31.12–02.01) и каникулы 2–10 января (Роман, 10.12.2026, п. 4). Без возврата
 * и переноса, раннее бронирование не действует; скидка именинникам на 2–10
 * января действует (владелец, 12.12.2026). Государственные праздники РУз 2027 года
 * сюда НЕ вписаны: их даты владелец внесёт сам, до этого консьерж говорит о
 * них только общей фразой.
 */
export function isHolidayNight(iso: string): boolean {
  const md = iso.slice(5, 10);
  return md === "12-31" || (md >= "01-01" && md <= "01-10");
}

/**
 * Перенос дат — оферта ред. № 4, п. 6.8.
 *
 * Not a right: granted by agreement and subject to availability. Ред. № 4 сняла
 * запрет переноса с выходных (Пт–Вс) и на выходные; закрыты только праздничные
 * дни и праздничные/пакетные предложения. Переносить можно и на более позднюю,
 * и на более раннюю дату; если новые даты дешевле, стоимость остаётся прежней
 * и разница не возвращается (ваучера на разницу больше нет).
 */
export const dateTransfer = {
  maxTimes: 1,
  withinMonths: 3,
  /** Срок действия внутреннего ваучера (п. 6.8, последний абзац; пп. 6.4 и 6.9). */
  voucherMonths: 6,
} as const;
