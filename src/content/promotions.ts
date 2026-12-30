import type { LocalizedList, LocalizedString } from "./types";
import { cabinOccupancy } from "./pricing";

/**
 * Действующие акции курорта.
 *
 * До 05.09.2026 здесь лежали три выдуманных «сезонных предложения» —
 * «раннее бронирование», «шале + активности», «тихая ночь»: у них не было ни
 * условий, ни цифр, ни срока, и продать по ним было нечего. Оператор запустил
 * настоящие, с датами и выгодой, — они и лежат тут.
 *
 * `slug` уходит в метку ссылки (utm_content), поэтому в заявке видно, какая
 * акция привела гостя. Совпадает с метками на визитке из шапки Instagram.
 */
export type Promotion = {
  slug: "2plus1" | "chalet-october" | "birthday" | "new-year-package" | "early-booking";
  badge: LocalizedString;
  title: LocalizedString;
  description: LocalizedString;
  /**
   * Строки выгоды: подпись, сумма и сколько гостей входит в цену домика.
   * Пусто, если выгода не в деньгах. По гостям считается цена «с человека».
   */
  savings?: { label: LocalizedString; amount: number; guests: number }[];
  /**
   * Скидка в процентах на ночь домика — расчёт «было → стало, экономия, с
   * человека» строится из этих чисел (lib/promo-nights.ts, discountMath), а не
   * из текста: цена, вписанная словами, не поменялась бы вместе с тарифом.
   */
  discount?: { label: LocalizedString; base: number; percent: number; guests: number };
  /**
   * Цена пакета целиком — за весь срок, а не за ночь (новогодний пакет).
   * Строка: домик, сколько гостей входит в цену и сумма; «с гостя» карточка
   * считает сама — делением, чтобы цифра не разошлась с ценой пакета.
   */
  packagePrices?: { label: LocalizedString; amount: number; guests: number }[];
  /**
   * Ступени скидки: когда — и сколько (раннее бронирование: за 15–30 дней
   * −10 %, раньше −15 %). Карточка рисует их плитками рядом.
   */
  tiers?: { when: LocalizedString; value: string }[];
  /** Условия — то, из-за чего на ресепшене спорят, если о них умолчать. */
  terms: LocalizedList;
  /**
   * Домик, на который действует акция. Есть — кнопка «в один клик» ведёт
   * прямо к форме заявки на его странице; нет (акция на любой домик) — в
   * каталог, где у каждого домика своя такая же кнопка.
   */
  room?: "glamping" | "cottage";
  /**
   * «Как это работает» — по шагам, словами оператора. Гость читает условия и
   * не может представить, что именно получит; расписание по дням отвечает
   * на это раньше, чем он возьмёт телефон.
   */
  howItWorks?: { title: LocalizedString; lines: LocalizedList };
  /**
   * Последний день действия, включительно (ISO). Нет поля — акция действует,
   * пока оператор её не снимет. Есть — карточки, подсказка в форме заявки и
   * брифинг ИИ гаснут сами: src/lib/promo-nights.ts.
   *
   * Срок ставить, только когда оператор его назвал. У «−20% на Chalet» он
   * есть (30.11.2026), у «2+1» — нет.
   */
  until?: string;
  /**
   * Не показывать карточку в блоке акций на сайте.
   *
   * Условие при этом продолжает действовать: оператор подтверждает его на
   * ресепшене, а ИИ-консьерж отвечает о нём по брифингу из venue-facts.ts.
   * Убрать запись целиком значило бы, что консьерж начнёт отрицать то, что
   * отель даёт, — а это хуже лишней карточки.
   */
  hiddenOnSite?: boolean;
  /**
   * Стикер-наклейка на карточке (components/sections/PromoSticker.tsx):
   * главная цифра акции крупно. Золотой — акции проживания, розовый —
   * праздничные. Если бейдж начинается с той же цифры, на карточке она в
   * бейдже не повторяется.
   */
  sticker?: { label: string; tone: "gold" | "rose"; icon: "moon" | "house" | "gift" | "tree" | "calendar" };
};

/**
 * Выгода «2+1» по домикам: будничная ночь и сколько гостей входит в цену.
 * Отдельной константой — из неё же считается строка «от … с человека» в
 * условиях: цена, вписанная текстом, не поменялась бы вместе с тарифом.
 */
const TWO_PLUS_ONE_SAVINGS = [
  { label: { ru: "Глэмпинг", uz: "Glemping", en: "Glamping" }, amount: 1_500_000, guests: cabinOccupancy.glamping.base },
  { label: { ru: "Шале", uz: "Şale", en: "Chalet" }, amount: 3_000_000, guests: cabinOccupancy.cottage.base },
];

/**
 * Ночь с человека при полном размещении: две оплаченные ночи из трёх,
 * поделённые на гостей домика. Тот же расчёт, что promoBreakdown в
 * lib/promo-nights.ts; совпадение держит тест.
 */
const perPersonFrom = Math.min(
  ...TWO_PLUS_ONE_SAVINGS.map((s) => Math.round((s.amount * 2) / 3 / s.guests / 1000) * 1000),
);
const fmt = (n: number) => n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");

/**
 * Доп. гость в новогоднем пакете — за весь пакет, не за ночь (зимний прайс,
 * 01.12.2026). Числами, а не текстом: из них печатаются условия карточки и
 * брифинг ИИ, и правка в одном месте доходит до обоих.
 */
export const NEW_YEAR_EXTRA_GUEST = { child: 2_500_000, adult: 4_000_000, freeThroughAge: 4 } as const;

/**
 * Новогодний пакет в юрте — «рабочий контекст» владельца (Роман, 05.12.2026):
 * юрта на 2 гостей, 14 000 000 за весь пакет. До 10.12.2026 цену знал только
 * ИИ-консьерж: страницы юрты не было (ждала фото). С фото юрта вышла на сайт,
 * и строка стоит в packagePrices карточки — третьей, после глэмпинга и шале
 * (stay-quote берёт цены пакета по этому порядку).
 */
export const NEW_YEAR_YURT_PACKAGE = { amount: 14_000_000, guests: 2 } as const;
const [glampingGuests, chaletGuests] = TWO_PLUS_ONE_SAVINGS.map((s) => s.guests);

export const promotions: Promotion[] = [
  {
    // Зимний прайс курорта «Декабрь 2026 – март 2027», присланный владельцем
    // 01.12.2026 («залей акции, которых нет на сайте»). Цифры и состав — из
    // прайса, без правок по смыслу. Юрты в прайсе две строки; 01.12.2026
    // владелец велел её не упоминать (не было фото), и пакет собрали из
    // глэмпинга и шале. Цена пакета в юрте — от Романа 05.12.2026, на
    // карточке с 10.12.2026, когда вышла страница юрты. Срок — последний
    // день заезда, 31.12: после него карточка гаснет сама.
    slug: "new-year-package",
    until: "2026-12-31",
    badge: { ru: "31.12 – 02.01 · 2 ночи", uz: "31.12 – 02.01 · 2 keça", en: "Dec 31 – Jan 2 · 2 nights" },
    sticker: { label: "2027", tone: "gold", icon: "tree" },
    title: {
      ru: "Новогодний пакет в горах",
      uz: "Toğlarda Yangi yil paketi",
      en: "New Year package in the mountains",
    },
    description: {
      ru: "Две ночи с 31 декабря по 2 января: гала-ужин с ведущим и DJ, шоу с Дедом Морозом и Снегурочкой, вечеринка после полуночи и праздничный плов на открытом огне.",
      uz: "31-dekabrdan 2-yanvargaça ikki keça: boşlovçi va DJ bilan gala-ziyofat, Qorbobo va Qorqiz şousi, yarim tundan keyin bazm hamda oçiq olovda bayram palovi.",
      en: "Two nights from December 31 to January 2: a gala dinner with a host and a DJ, a show with Ded Moroz and Snegurochka, a party after midnight and festive plov cooked over an open fire.",
    },
    packagePrices: [
      { label: { ru: "Глэмпинг", uz: "Glemping", en: "Glamping" }, amount: 14_000_000, guests: 2 },
      { label: { ru: "Шале", uz: "Şale", en: "Chalet" }, amount: 28_000_000, guests: 4 },
      { label: { ru: "Юрта", uz: "Yurta", en: "Yurt" }, ...NEW_YEAR_YURT_PACKAGE },
    ],
    howItWorks: {
      title: { ru: "Программа", uz: "Dastur", en: "The programme" },
      lines: {
        ru: [
          "31.12 — заезд с 15:00; с 20:00 гала-ужин, ведущий, DJ, шоу с Дедом Морозом и Снегурочкой, вечеринка после полуночи",
          "01.01 — поздний завтрак, зимние развлечения, в 14:00 праздничный плов на открытом огне",
          "02.01 — завтрак и выезд до 12:00",
        ],
        uz: [
          "31.12 — 15:00 dan kiriş; 20:00 dan gala-ziyofat, boşlovçi, DJ, Qorbobo va Qorqiz şousi, yarim tundan keyin bazm",
          "01.01 — keçroq nonuşta, qişki öyin-kulgilar, soat 14:00 da oçiq olovda bayram palovi",
          "02.01 — nonuşta va 12:00 gaça çiqiş",
        ],
        en: [
          "Dec 31 — check-in from 15:00; from 20:00 a gala dinner, a host, a DJ, a show with Ded Moroz and Snegurochka, a party after midnight",
          "Jan 1 — a late breakfast, winter fun, festive plov over an open fire at 14:00",
          "Jan 2 — breakfast and check-out by 12:00",
        ],
      },
    },
    terms: {
      ru: [
        "Цена — за весь пакет: 2 ночи, программа и завтраки 1 и 2 января",
        "Глэмпинг и юрта — на 2 гостей, шале — на 4 гостей",
        `Дополнительный гость за весь пакет: дети 5–11 лет — ${fmt(NEW_YEAR_EXTRA_GUEST.child)} сум, от 12 лет — ${fmt(NEW_YEAR_EXTRA_GUEST.adult)} сум, до ${NEW_YEAR_EXTRA_GUEST.freeThroughAge} лет — бесплатно`,
        "Обычные посуточные доплаты и скидки на пакет не действуют",
        "Не суммируется с другими акциями и специальными предложениями",
      ],
      uz: [
        "Narx — butun paket uçun: 2 keça, dastur va 1- hamda 2-yanvar nonuştalari",
        "Glemping va yurta — 2 mehmon uçun, şale — 4 mehmon uçun",
        `Butun paket uçun qöşimça mehmon: 5–11 yoşli bolalar — ${fmt(NEW_YEAR_EXTRA_GUEST.child)} söm, 12 yoşdan — ${fmt(NEW_YEAR_EXTRA_GUEST.adult)} söm, ${NEW_YEAR_EXTRA_GUEST.freeThroughAge} yoşgaça — bepul`,
        "Odatdagi kunlik qöşimça tölovlar va çegirmalar paketga amal qilmaydi",
        "Boşqa aksiyalar va maxsus takliflar bilan birga qöllanilmaydi",
      ],
      en: [
        "The price is for the whole package: 2 nights, the programme and breakfasts on January 1 and 2",
        "Glamping and the yurt for 2 guests, chalet for 4 guests",
        `Extra guest for the whole package: children 5–11 — ${fmt(NEW_YEAR_EXTRA_GUEST.child)} UZS, 12 and over — ${fmt(NEW_YEAR_EXTRA_GUEST.adult)} UZS, aged ${NEW_YEAR_EXTRA_GUEST.freeThroughAge} and under — free`,
        "The usual per-night surcharges and discounts do not apply to the package",
        "Does not combine with other offers or special deals",
      ],
    },
  },
  {
    // Тот же зимний прайс (01.12.2026), раздел «Скидки». В Exely такие тарифы
    // заведены с 13.10.2026. Срока в прайсе нет — карточка без until.
    slug: "early-booking",
    // Бейдж начинается с цифры стикера (так проверяет тест): на карточке
    // «−15%» срезается — она крупно на стикере, — и остаётся название.
    badge: { ru: "−15% · Раннее бронирование", uz: "−15% · Erta bron", en: "−15% · Early booking" },
    sticker: { label: "−15%", tone: "gold", icon: "calendar" },
    title: {
      ru: "Раннее бронирование — скидка до 15%",
      uz: "Erta bron — 15% gaça çegirma",
      en: "Early booking — up to 15% off",
    },
    description: {
      ru: "Планируете поездку заранее — платите меньше: скидка 10% при брони за 15–30 дней до заезда и 15% — больше чем за 30 дней.",
      uz: "Safarni oldindan rejalaştirsangiz — kamroq tölaysiz: kirişdan 15–30 kun oldin bron qilsangiz −10%, 30 kundan köproq oldin bron qilsangiz −15%.",
      en: "Plan ahead and pay less: 10% off when you book 15–30 days before arrival, and 15% off when you book more than 30 days ahead.",
    },
    tiers: [
      { when: { ru: "за 15–30 дней до заезда", uz: "kirişdan 15–30 kun oldin", en: "15–30 days before arrival" }, value: "−10%" },
      { when: { ru: "больше чем за 30 дней", uz: "30 kundan köproq oldin", en: "more than 30 days ahead" }, value: "−15%" },
    ],
    terms: {
      ru: [
        "−10% — при бронировании за 15–30 дней до заезда",
        "−15% — при бронировании больше чем за 30 дней до заезда",
        // Памятка владельца 12.12.2026: не «заезд в субботу», а только ночь Сб→Вс.
        "Не действует на праздничные и пакетные предложения, в государственные праздники и праздничные выходные Узбекистана и на ночь с субботы на воскресенье. На остальные ночи брони скидка действует",
        // Оферта ред. № 4, п. 6.4, третий абзац; п. 6.10 — условия без возврата
        // показываются до оплаты.
        "Без возврата: предоплата не возвращается при отмене и неявке. Даты можно перенести, если написать не позднее чем за 5 суток до заезда",
        "Не суммируется с другими акциями и специальными предложениями",
        "К брони применяется одна скидка",
      ],
      uz: [
        "−10% — kirişdan 15–30 kun oldin bron qilinganda",
        "−15% — kirişdan 30 kundan köproq oldin bron qilinganda",
        "Bayram va paket takliflariga, davlat bayramlari va Özbekistondagi bayram dam oliş kunlariga hamda şanbadan yakşanbaga ötar keçaga amal qilmaydi — bronning boşqa keçalariga amal qiladi",
        "Qaytarilmaydi: bekor qilinganda va kelinmaganda oldindan tölov qaytarilmaydi. Kirişdan kamida 5 kun oldin yozsangiz, sanani köçiriş mumkin",
        "Boşqa aksiyalar va maxsus takliflar bilan birga qöllanilmaydi",
        "Bronga bitta çegirma qöllaniladi",
      ],
      en: [
        "10% off when you book 15–30 days before arrival",
        "15% off when you book more than 30 days before arrival",
        "Not valid for holiday and package offers, public holidays, Uzbekistan's holiday weekends or the Saturday-to-Sunday night — the other nights of the booking still get it",
        "Non-refundable: the prepayment is not returned on cancellation or no-show. Dates can be moved if you write at least 5 days before arrival",
        "Does not combine with other offers or special deals",
        "One discount per booking",
      ],
    },
  },
  {
    slug: "2plus1",
    // Снята владельцем 01.12.2026 («убери акцию 2+1, теперь она не нужна»).
    // Срок — последняя ночь 30.11: так её закрыл Exely, и все витрины гаснут
    // по нему сами (promo-nights.ts). Вернуть — убрать или сдвинуть until.
    until: "2026-11-30",
    // «Будни» — слово оператора. С 24.09 по 30.09.2026 здесь стояло «Вс–Чт»:
    // с воскресным заездом «будни» казались неточными. Оператор 30.09 вернул
    // «Будни» своим текстом («сохранить как было ранее») — дни заезда названы
    // рядом, в условиях, и «Вс→Ср» там стоит первым.
    badge: { ru: "Будни · −33%", uz: "Iş kunlari · −33%", en: "Weekdays · −33%" },
    sticker: { label: "2+1", tone: "gold", icon: "moon" },
    title: {
      ru: "«2+1» — третья ночь в подарок",
      uz: "«2+1» — uçinçi keça sovğa",
      en: "2+1 — third night free",
    },
    description: {
      ru: "Оплачиваете две ночи, третью получаете бесплатно. Заезд в воскресенье, понедельник или вторник — три ночи в горах без спешки.",
      uz: "Ikki keça uçun tölaysiz, uçinçisi bepul. Kiriş — yakşanba, duşanba yoki seşanba kuni: toğlarda şoşilmasdan uç keça.",
      en: "Pay for two nights, get the third free. Arrive on Sunday, Monday or Tuesday — three unhurried nights in the mountains.",
    },
    savings: TWO_PLUS_ONE_SAVINGS,
    // Срока нет. 30.09.2026 акция дважды пропадала с сайта — сперва по
    // сентябрьскому сроку, потом по моему неверному прочтению «почему не
    // убрал его». Оператор перечислил, что идёт в октябре: «Всё включено»,
    // «2+1», «−20%», «Выходной без спешки» — все четыре. Дату ставить, только
    // если оператор назовёт её сам.
    terms: {
      ru: [
        "Заезд в воскресенье, понедельник или вторник — ровно 3 ночи",
        "Максимально поздний день выезда — пятница",
        "Заезд в воскресенье ➔ выезд в среду (3 ночи)",
        "Заезд в понедельник ➔ выезд в четверг (3 ночи)",
        "Заезд во вторник ➔ выезд в пятницу (3 ночи)",
        "Не суммируется с другими акциями и специальными предложениями",
        "Завтраки включены",
        `При полном размещении — от ${fmt(perPersonFrom)} сум с человека за ночь: глэмпинг на ${glampingGuests} гостей, шале на ${chaletGuests}`,
        "Дополнительное размещение оплачивается отдельно согласно тарифу за каждую ночь",
      ],
      uz: [
        "Kiriş — yakşanba, duşanba yoki seşanba kunlari, aynan 3 keça",
        "Çiqiş mumkin bölgan eng sönggi kun — juma",
        "Kiriş yakşanba ➔ çiqiş çorşanba (3 keça)",
        "Kiriş duşanba ➔ çiqiş payşanba (3 keça)",
        "Kiriş seşanba ➔ çiqiş juma (3 keça)",
        "Boşqa aksiyalar va maxsus takliflar bilan birga qöllanilmaydi",
        "Nonuşta narxga kiradi",
        `Uyça töliq band bölganda — kişi boşiga keçasiga ${fmt(perPersonFrom)} sömdan: glemping ${glampingGuests} mehmonga, şale ${chaletGuests} mehmonga`,
        "Qöşimça örin har bir keça uçun tarif böyiça alohida tölanadi",
      ],
      en: [
        "Arrive on Sunday, Monday or Tuesday — exactly 3 nights",
        "The latest possible departure day is Friday",
        "Sunday arrival ➔ Wednesday departure (3 nights)",
        "Monday arrival ➔ Thursday departure (3 nights)",
        "Tuesday arrival ➔ Friday departure (3 nights)",
        "Does not combine with other offers or special deals",
        "Breakfast included",
        `At full occupancy — from ${fmt(perPersonFrom)} UZS per person per night: glamping for ${glampingGuests} guests, chalet for ${chaletGuests}`,
        "Extra beds are charged separately at the rate for each night",
      ],
    },
  },
  {
    // Оператор, 30.09.2026: «−20% на Chalet весь октябрь». Тексты — его, без
    // правок по смыслу. Базовая цена — будничная ночь шале из прайса (та же, что
    // в выгоде «2+1»). 30.10.2026 владелец продлил акцию на ноябрь: срок —
    // последний день ноября, дальше карточка гаснет сама. Slug остался
    // октябрьским — он уходит в метки заявок и визитки, смена разорвала бы счёт.
    // 11.11.2026 владелец: «слово октябрь убери, оставь только ноябрь» — в
    // названии, описании и условиях только ноябрь (октябрь прошёл).
    slug: "chalet-october",
    until: "2026-11-30",
    room: "cottage",
    badge: { ru: "−20% · Ноябрь", uz: "−20% · Noyabr", en: "−20% · November" },
    sticker: { label: "−20%", tone: "gold", icon: "house" },
    title: {
      ru: "−20% на Chalet весь ноябрь",
      uz: "Noyabr davomida şalega −20%",
      en: "20% off the Chalet all November",
    },
    description: {
      ru: "Бронируйте Chalet в ноябре и получайте скидку 20% на проживание. Большой Chalet для отдыха семьёй или компанией: отдельные спальни, кухня, санузлы и просторная терраса с видом на горы.",
      uz: "Noyabrda şaleni bron qiling va yaşaş narxidan 20% çegirma oling. Oila yoki döstlar davrasida dam oliş uçun katta şale: alohida yotoqxonalar, oşxona, hammomlar va toğlarga qaragan keng terrasa.",
      en: "Book the Chalet in November and get 20% off your stay. A big Chalet for a family or a group of friends: separate bedrooms, a kitchen, bathrooms and a spacious terrace facing the mountains.",
    },
    discount: {
      label: { ru: "Базовая стоимость Chalet", uz: "Şalening asosiy narxi", en: "Chalet base rate" },
      base: 3_000_000,
      percent: 20,
      guests: cabinOccupancy.cottage.base,
    },
    terms: {
      ru: [
        "Акция действует весь ноябрь на проживание в Chalet",
        "Дополнительное размещение оплачивается отдельно согласно действующим тарифам",
        "Не суммируется с другими акциями и специальными предложениями",
      ],
      uz: [
        "Aksiya noyabr davomida şaleda yaşaş uçun amal qiladi",
        "Qöşimça örin amaldagi tariflar böyiça alohida tölanadi",
        "Boşqa aksiyalar va maxsus takliflar bilan birga qöllanilmaydi",
      ],
      en: [
        "Valid for Chalet stays throughout November",
        "Extra beds are charged separately at the current rates",
        "Does not combine with other offers or special deals",
      ],
    },
  },
  {
    // Владелец, 12.11.2026 — его текст: «Скидка 15% на День Рождения! Дарим 15%
    // на проживание имениннику. Действует за 3 дня до и 3 дня после Дня Рождения
    // (нужен паспорт/ID). Не действует на пакетные праздничные предложения. Не
    // суммируется с другими акциями». Срока нет. Расчёта «было → стало» нет
    // намеренно: скидка считается от цены выбранных дат и домика.
    // Владелец, 12.12.2026: скидка — только на одну ночь брони, и эта ночь — в
    // окне «3 дня до · день рождения · 3 дня после»; остальные ночи — обычный тариф.
    // Владелец, 18.12.2026: «одна ночь» — в скобках прямо в заголовке, чтобы её
    // видели и там, где показан только он (полоса над подвалом, первый экран).
    slug: "birthday",
    badge: { ru: "−15% · День рождения", uz: "−15% · Tuğilgan kun", en: "−15% · Birthday" },
    sticker: { label: "−15%", tone: "rose", icon: "gift" },
    title: {
      ru: "Скидка 15% на день рождения (на одну ночь)",
      uz: "Tuğilgan kunga 15% çegirma (bir keçaga)",
      en: "15% off for your birthday (one night)",
    },
    description: {
      ru: "Дарим имениннику скидку 15% на одну ночь! Она действует за 3 дня до дня рождения, в сам день и ещё 3 дня после.",
      uz: "Tuğilgan kun egasiga bir keçalik yaşaşga 15% çegirma sovğa qilamiz! Keça tuğilgan kundan 3 kun oldin va 3 kun keyin oralığida bölişi kerak.",
      en: "A 15% birthday gift on one night of your stay! The night must fall within 3 days before to 3 days after the birthday.",
    },
    terms: {
      // Памятка владельца «Скидки: когда действуют», 12.12.2026.
      ru: [
        "Скидка 15% — на одну ночь и только на домик, где живёт именинник",
        "Срок — 3 дня до и 3 дня после дня рождения. Если заезд в сам день рождения, скидка на эту ночь; если нет — на одну из ночей в эти дни",
        "Остальные ночи брони — по обычному тарифу",
        "Действует и в праздники 2–10 января; на пакетные предложения не действует",
        "Нужен паспорт или ID именинника",
        "Не суммируется с другими акциями и специальными предложениями",
        "К брони применяется одна скидка",
      ],
      uz: [
        "15% çegirma — 1 keçaga va faqat tuğilgan kun egasi yaşaydigan xonaga",
        "Muddat — tuğilgan kundan 3 kun oldin va 3 kun keyin. Tuğilgan kuni kirilsa — çegirma şu keçaga, aks holda oraliqdagi bir keçaga",
        "Bronning qolgan keçalari — oddiy tarif böyiça",
        "2–10 yanvar bayramlarida ham amal qiladi; paket takliflariga amal qilmaydi",
        "Tuğilgan kun egasining pasporti yoki ID kartasi kerak",
        "Boşqa aksiyalar va maxsus takliflar bilan birga qöllanilmaydi",
        "Bronga bitta çegirma qöllaniladi",
      ],
      en: [
        "15% off one night, and only on the room where the birthday guest stays",
        "Window: 3 days before to 3 days after the birthday. Check in on the birthday and the discount goes to that night; otherwise to one night within the window",
        "Other nights of the booking are at the regular rate",
        "Also valid over the 2–10 January holidays; not valid for package offers",
        "The birthday guest's passport or ID is required",
        "Does not combine with other offers or special deals",
        "One discount per booking",
      ],
    },
  },
  // «Всё включено» (Вс–Чт, питание по сет-меню) и «Выходной без спешки» (Сб→Вс,
  // поздний выезд) сняты владельцем 29.10.2026 — с сайта, из ответов ИИ и с
  // визитки, полностью. Возвращать только по новому слову оператора: ИИ
  // отвечает гостю, что этих акций сейчас нет (venue-facts.ts, promoBlock).
];
