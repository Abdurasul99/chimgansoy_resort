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
  { label: { ru: "Шале", uz: "Shale", en: "Chalet" }, amount: 3_000_000, guests: cabinOccupancy.cottage.base },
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
const [glampingGuests, chaletGuests] = TWO_PLUS_ONE_SAVINGS.map((s) => s.guests);

export const promotions: Promotion[] = [
  {
    // Зимний прайс курорта «Декабрь 2026 – март 2027», присланный владельцем
    // 01.12.2026 («залей акции, которых нет на сайте»). Цифры и состав — из
    // прайса, без правок по смыслу. Юрты в прайсе две строки, но на сайте её
    // нет (владелец, 01.12.2026: «не упоминать юрту»), поэтому здесь только
    // глэмпинг и шале. Срок — последний день заезда, 31.12: после него
    // карточка гаснет сама.
    slug: "new-year-package",
    until: "2026-12-31",
    badge: { ru: "31.12 – 02.01 · 2 ночи", uz: "31.12 – 02.01 · 2 kecha", en: "Dec 31 – Jan 2 · 2 nights" },
    sticker: { label: "2027", tone: "gold", icon: "tree" },
    title: {
      ru: "Новогодний пакет в горах",
      uz: "Tog'larda Yangi yil paketi",
      en: "New Year package in the mountains",
    },
    description: {
      ru: "Две ночи с 31 декабря по 2 января: гала-ужин с ведущим и DJ, шоу с Дедом Морозом и Снегурочкой, вечеринка после полуночи и праздничный плов на открытом огне.",
      uz: "31-dekabrdan 2-yanvargacha ikki kecha: boshlovchi va DJ bilan gala-ziyofat, Qorbobo va Qorqiz shousi, yarim tundan keyin bazm hamda ochiq olovda bayram palovi.",
      en: "Two nights from December 31 to January 2: a gala dinner with a host and a DJ, a show with Ded Moroz and Snegurochka, a party after midnight and festive plov cooked over an open fire.",
    },
    packagePrices: [
      { label: { ru: "Глэмпинг", uz: "Glemping", en: "Glamping" }, amount: 14_000_000, guests: 2 },
      { label: { ru: "Шале", uz: "Shale", en: "Chalet" }, amount: 28_000_000, guests: 4 },
    ],
    howItWorks: {
      title: { ru: "Программа", uz: "Dastur", en: "The programme" },
      lines: {
        ru: [
          "31.12 — заезд с 15:00; с 20:00 гала-ужин, ведущий, DJ, шоу с Дедом Морозом и Снегурочкой, вечеринка после полуночи",
          "1.01 — поздний завтрак, зимние развлечения, в 14:00 праздничный плов на открытом огне",
          "2.01 — завтрак и выезд до 12:00",
        ],
        uz: [
          "31.12 — 15:00 dan kirish; 20:00 dan gala-ziyofat, boshlovchi, DJ, Qorbobo va Qorqiz shousi, yarim tundan keyin bazm",
          "1.01 — kechroq nonushta, qishki o'yin-kulgilar, soat 14:00 da ochiq olovda bayram palovi",
          "2.01 — nonushta va 12:00 gacha chiqish",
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
        "Глэмпинг — на 2 гостей, шале — на 4 гостей",
        `Дополнительный гость за весь пакет: дети 5–11 лет — ${fmt(NEW_YEAR_EXTRA_GUEST.child)} сум, от 12 лет — ${fmt(NEW_YEAR_EXTRA_GUEST.adult)} сум, до ${NEW_YEAR_EXTRA_GUEST.freeThroughAge} лет — бесплатно`,
        "Обычные посуточные доплаты и скидки на пакет не действуют",
        "Не суммируется с другими акциями и специальными предложениями",
      ],
      uz: [
        "Narx — butun paket uchun: 2 kecha, dastur va 1- hamda 2-yanvar nonushtalari",
        "Glemping — 2 mehmon uchun, shale — 4 mehmon uchun",
        `Butun paket uchun qo'shimcha mehmon: 5–11 yoshli bolalar — ${fmt(NEW_YEAR_EXTRA_GUEST.child)} so'm, 12 yoshdan — ${fmt(NEW_YEAR_EXTRA_GUEST.adult)} so'm, ${NEW_YEAR_EXTRA_GUEST.freeThroughAge} yoshgacha — bepul`,
        "Odatdagi kunlik qo'shimcha to'lovlar va chegirmalar paketga amal qilmaydi",
        "Boshqa aksiyalar va maxsus takliflar bilan birga qo'llanilmaydi",
      ],
      en: [
        "The price is for the whole package: 2 nights, the programme and breakfasts on January 1 and 2",
        "Glamping for 2 guests, chalet for 4 guests",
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
      ru: "Раннее бронирование — до −15%",
      uz: "Erta bron — 15% gacha chegirma",
      en: "Early booking — up to 15% off",
    },
    description: {
      ru: "Планируете поездку заранее — платите меньше: −10% при брони за 15–30 дней до заезда и −15%, если бронируете больше чем за 30 дней.",
      uz: "Safarni oldindan rejalashtirsangiz — kamroq to'laysiz: kirishdan 15–30 kun oldin bron qilsangiz −10%, 30 kundan ko'proq oldin bron qilsangiz −15%.",
      en: "Plan ahead and pay less: 10% off when you book 15–30 days before arrival, and 15% off when you book more than 30 days ahead.",
    },
    tiers: [
      { when: { ru: "за 15–30 дней до заезда", uz: "kirishdan 15–30 kun oldin", en: "15–30 days before arrival" }, value: "−10%" },
      { when: { ru: "больше чем за 30 дней", uz: "30 kundan ko'proq oldin", en: "more than 30 days ahead" }, value: "−15%" },
    ],
    terms: {
      ru: [
        "−10% — при бронировании за 15–30 дней до заезда",
        "−15% — при бронировании больше чем за 30 дней до заезда",
        "Не действует на праздничные пакеты, заезд в субботу, государственные праздники и праздничные выходные Узбекистана",
        // Оферта ред. № 4, п. 6.4, третий абзац; п. 6.10 — условия без возврата
        // показываются до оплаты.
        "Без возврата: предоплата не возвращается при отмене и неявке. Даты можно перенести, если написать не позднее чем за 5 суток до заезда",
        "Не суммируется с другими акциями и специальными предложениями",
      ],
      uz: [
        "−10% — kirishdan 15–30 kun oldin bron qilinganda",
        "−15% — kirishdan 30 kundan ko'proq oldin bron qilinganda",
        "Bayram paketlariga, shanba kuni kirishga, davlat bayramlari va O'zbekistondagi bayram dam olish kunlariga amal qilmaydi",
        "Qaytarilmaydi: bekor qilinganda va kelinmaganda oldindan to'lov qaytarilmaydi. Kirishdan kamida 5 kun oldin yozsangiz, sanani ko'chirish mumkin",
        "Boshqa aksiyalar va maxsus takliflar bilan birga qo'llanilmaydi",
      ],
      en: [
        "10% off when you book 15–30 days before arrival",
        "15% off when you book more than 30 days before arrival",
        "Not valid for holiday packages, Saturday arrivals, public holidays or Uzbekistan's holiday weekends",
        "Non-refundable: the prepayment is not returned on cancellation or no-show. Dates can be moved if you write at least 5 days before arrival",
        "Does not combine with other offers or special deals",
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
    badge: { ru: "Будни · −33%", uz: "Ish kunlari · −33%", en: "Weekdays · −33%" },
    sticker: { label: "2+1", tone: "gold", icon: "moon" },
    title: {
      ru: "«2+1» — третья ночь в подарок",
      uz: "«2+1» — uchinchi kecha sovg'a",
      en: "2+1 — third night free",
    },
    description: {
      ru: "Оплачиваете две ночи, третью получаете бесплатно. Заезд в воскресенье, понедельник или вторник — три ночи в горах без спешки.",
      uz: "Ikki kecha uchun to'laysiz, uchinchisi bepul. Kirish — yakshanba, dushanba yoki seshanba kuni: tog'larda shoshilmasdan uch kecha.",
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
        "Kirish — yakshanba, dushanba yoki seshanba kunlari, aynan 3 kecha",
        "Chiqish mumkin bo'lgan eng so'nggi kun — juma",
        "Kirish yakshanba ➔ chiqish chorshanba (3 kecha)",
        "Kirish dushanba ➔ chiqish payshanba (3 kecha)",
        "Kirish seshanba ➔ chiqish juma (3 kecha)",
        "Boshqa aksiyalar va maxsus takliflar bilan birga qo'llanilmaydi",
        "Nonushta narxga kiradi",
        `Uycha to'liq band bo'lganda — kishi boshiga kechasiga ${fmt(perPersonFrom)} so'mdan: glemping ${glampingGuests} mehmonga, shale ${chaletGuests} mehmonga`,
        "Qo'shimcha o'rin har bir kecha uchun tarif bo'yicha alohida to'lanadi",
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
      uz: "Noyabr davomida shalega −20%",
      en: "20% off the Chalet all November",
    },
    description: {
      ru: "Бронируйте Chalet в ноябре и получайте скидку 20% на проживание. Большой Chalet для отдыха семьёй или компанией: отдельные спальни, кухня, санузлы и просторная терраса с видом на горы.",
      uz: "Noyabrda shaleni bron qiling va yashash narxidan 20% chegirma oling. Oila yoki do'stlar davrasida dam olish uchun katta shale: alohida yotoqxonalar, oshxona, hammomlar va tog'larga qaragan keng terrasa.",
      en: "Book the Chalet in November and get 20% off your stay. A big Chalet for a family or a group of friends: separate bedrooms, a kitchen, bathrooms and a spacious terrace facing the mountains.",
    },
    discount: {
      label: { ru: "Базовая стоимость Chalet", uz: "Shalening asosiy narxi", en: "Chalet base rate" },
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
        "Aksiya noyabr davomida shaleda yashash uchun amal qiladi",
        "Qo'shimcha o'rin amaldagi tariflar bo'yicha alohida to'lanadi",
        "Boshqa aksiyalar va maxsus takliflar bilan birga qo'llanilmaydi",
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
    slug: "birthday",
    badge: { ru: "−15% · День рождения", uz: "−15% · Tug'ilgan kun", en: "−15% · Birthday" },
    sticker: { label: "−15%", tone: "rose", icon: "gift" },
    title: {
      ru: "Скидка 15% на День Рождения",
      uz: "Tug'ilgan kunga 15% chegirma",
      en: "15% off for your birthday",
    },
    description: {
      ru: "Дарим 15% на проживание имениннику! Действует за 3 дня до и 3 дня после Дня Рождения.",
      uz: "Tug'ilgan kun egasiga yashash narxidan 15% chegirma sovg'a qilamiz! Tug'ilgan kundan 3 kun oldin va 3 kun keyin amal qiladi.",
      en: "A 15% gift off the stay for the birthday guest! Valid from 3 days before to 3 days after the birthday.",
    },
    terms: {
      ru: [
        "Действует за 3 дня до и 3 дня после Дня Рождения",
        "Нужен паспорт или ID именинника",
        "Не действует на пакетные праздничные предложения",
        "Не суммируется с другими акциями и специальными предложениями",
      ],
      uz: [
        "Tug'ilgan kundan 3 kun oldin va 3 kun keyin amal qiladi",
        "Tug'ilgan kun egasining pasporti yoki ID kartasi kerak",
        "Bayram paketlariga amal qilmaydi",
        "Boshqa aksiyalar va maxsus takliflar bilan birga qo'llanilmaydi",
      ],
      en: [
        "Valid from 3 days before to 3 days after the birthday",
        "The birthday guest's passport or ID is required",
        "Not valid for holiday package offers",
        "Does not combine with other offers or special deals",
      ],
    },
  },
  // «Всё включено» (Вс–Чт, питание по сет-меню) и «Выходной без спешки» (Сб→Вс,
  // поздний выезд) сняты владельцем 29.10.2026 — с сайта, из ответов ИИ и с
  // визитки, полностью. Возвращать только по новому слову оператора: ИИ
  // отвечает гостю, что этих акций сейчас нет (venue-facts.ts, promoBlock).
];
