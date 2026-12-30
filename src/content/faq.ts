import { activities } from "./activities";
import type { LocalizedString } from "./types";
import { lateCheckOutNote, poolPricing, stayRules, topchanPricing, tubingPricing } from "./pricing";
import { money } from "@/lib/venue-facts";
import { poolClosure } from "./pool-closure";
import { topchanClosure } from "./topchan-closure";
import { bookingTermsCopy } from "./booking-terms";
import { resolvePricing, type LivePricing } from "@/lib/pricing-resolve";

/**
 * Что держит домик и что вернут при отмене — теми же фразами, что в блоке
 * «Важно перед бронированием». До 23.10.2026 здесь стояло «Предоплата
 * невозвратная» — на сайте и в разметке для Google, — хотя подписанная Политика
 * возврата возвращает всё за 5 суток до заезда. С оферты ред. № 6 (18.12.2026,
 * п. 6.4): за 5 суток — полный возврат, до 48 часов — удерживается 50 %, позже
 * — 100 %; раннее бронирование и праздники — без возврата при любом сроке.
 */
const stayRefund = (locale: keyof typeof bookingTermsCopy) => {
  const t = bookingTermsCopy[locale];
  // Срок, удержание от внесённого, три ступени, раннее бронирование, праздники.
  return [t.bookingLines[2], ...t.refundLines.slice(0, 6)].join(" ");
};

export type FaqItem = {
  question: LocalizedString;
  answer: LocalizedString;
};

/**
 * Homepage FAQ — also emitted as FAQPage JSON-LD, so these answers can end up
 * in Google's rich results. Keep them factually identical to
 * src/lib/venue-facts.ts, which is what both AI assistants answer from.
 *
 * Every entry here used to describe a day-only venue, opening with "we
 * currently run as a day-only venue" — which contradicted the rest of the site
 * and venue-facts.ts, and was the version Google had indexed. Stays lead now;
 * the day visit is the last entry, not the premise.
 */
/**
 * Built from the live tariff rather than declared as data.
 *
 * The answers quote prices, and they double as FAQPage JSON-LD — a figure that
 * lags behind the admin is wrong in Google's rich result too, which a guest
 * reads before the site.
 */
export function faqItems(live: LivePricing = resolvePricing()): FaqItem[] {
  const P = {
    poolAdultWeekday: money(live.pool.adult.weekday),
    poolAdultWeekend: money(live.pool.adult.weekend),
    poolChildWeekday: money(live.pool.child.weekday),
    poolChildWeekend: money(live.pool.child.weekend),
    towel: money(live.pool.extras.towel),
    bungalow4: money(live.pool.extras.bungalow4),
    bungalow10: money(live.pool.extras.bungalow10),
    topchanWeekday: money(live.topchan.weekday),
    topchanWeekend: money(live.topchan.weekend),
    parking: money(live.parking),
    parkingWeekend: money(live.parkingWeekend),
    ride2: money(live.tubing.packages.find((p) => p.rides === 2)?.price ?? 0),
    ride4: money(live.tubing.packages.find((p) => p.rides === 4)?.price ?? 0),
    taxResident: money(live.touristTax.resident),
    taxForeign: money(live.touristTax.nonResident),
    // Часы — не из тарифа: их правит не админка, а константа в pricing.ts.
    poolHours: poolPricing.hours,
    poolHoursGuests: poolPricing.hoursForStayingGuests,
    poolAfterCheckout: money(live.pool.afterCheckOut),
    topchanHours: topchanPricing.hours,
    tubingHours: tubingPricing.hours,
    prepay: stayRules.prepayWithin,
    prepayPct: Math.round(stayRules.prepayShare * 100),
    breakfast: stayRules.breakfast,
    checkIn: stayRules.checkIn,
    checkOut: stayRules.checkOut,
    rides: tubingPricing.includedRidesPerGuest,
  };

  const poolClosed = poolClosure.closed;
  const topchanClosed = topchanClosure.closed;
  // Топчан сейчас одна цена всю неделю — тогда и пишем одну, а не «X в будни
  // и X в выходные».
  const topchanRu =
    P.topchanWeekday === P.topchanWeekend
      ? `${P.topchanWeekday} сум за топчан целиком в любой день`
      : `${P.topchanWeekday} сум в будни (Пн–Чт) и ${P.topchanWeekend} в выходные (Пт–Вс) за топчан целиком`;
  const topchanUz =
    P.topchanWeekday === P.topchanWeekend
      ? `istalgan kuni butun topçan uçun ${P.topchanWeekday} söm`
      : `iş kunlari (Du–Pay) ${P.topchanWeekday} söm, dam oliş kunlari (Ju–Yak) ${P.topchanWeekend} söm butun topçan uçun`;
  const topchanEn =
    P.topchanWeekday === P.topchanWeekend
      ? `${P.topchanWeekday} UZS for the whole platform on any day`
      : `${P.topchanWeekday} UZS Mon–Thu and ${P.topchanWeekend} Fri–Sun for the whole platform`;

  /**
   * Вопрос про бассейн — пока он закрыт, его место занимает «что входит в
   * проживание»: ответ «Да, бассейн включён» с ценами и часами обещал бы то,
   * чего сейчас нет (оператор, 30.09.2026: «проверить и обновить»). Вернётся
   * сам вместе с флагом closed: false.
   */
  const poolItem: FaqItem = poolClosed
    ? {
        question: {
          ru: "Что входит в стоимость проживания?",
          uz: "Yaşaş narxiga nimalar kiradi?",
          en: "What is included in the stay?",
        },
        answer: {
          ru: `Завтрак ${P.breakfast} — гостям глэмпинга, шале и юрты. Каждому проживающему — ${P.rides} бесплатный спуск с тюбинг-горки за каждые сутки (если горка работает), парковка у домика и Wi-Fi. Обед и ужин — в ресторане по меню.`,
          uz: `Nonuşta ${P.breakfast} — glemping, şale va yurta mehmonlariga. Har bir yaşovçiga tyubing tepaligida har kuni ${P.rides} marta bepul uçiş (tepalik işlayotgan bölsa), uyça yonida avtoturargoh va Wi-Fi. Tuşlik va keçki ovqat — restoranda menyu böyiça.`,
          en: `Breakfast ${P.breakfast} for glamping, chalet and yurt guests alike. Every staying guest gets ${P.rides} free ride on the tubing hill for each day of the stay (when the hill is running), parking by the cabin and Wi-Fi. Lunch and dinner are from the restaurant menu.`,
        },
      }
    : {
        question: {
          ru: "Бассейн входит в стоимость проживания?",
          uz: "Basseyn yaşaş narxiga kiradimi?",
          en: "Is the pool included in the room rate?",
        },
        answer: {
          ru: `Да. Гостям шале и глэмпинга бассейн включён в стоимость — отдельно бронировать не нужно. Без проживания — дневной билет: взрослые и дети от 15 лет ${P.poolAdultWeekday} сум в будни (Пн–Чт) и ${P.poolAdultWeekend} сум в выходные (Пт–Вс); дети 5–15 лет — ${P.poolChildWeekday} и ${P.poolChildWeekend} сум; до 5 лет бесплатно со взрослыми. Полотенце ${P.towel} сум, бунгало Standard до 4 чел. — ${P.bungalow4} сум (таких 8), бунгало Family до 10 чел. — ${P.bungalow10} сум (таких 4); входные билеты в аренду бунгало не входят. Бассейн работает ежедневно ${P.poolHours} для посетителей и с ${P.poolHoursGuests} для проживающих. В день заезда бассейном можно пользоваться, ожидая заселения, — бесплатно при подтверждённой броне; после выезда день бассейна стоит ${P.poolAfterCheckout} сум. Заявка — формой на странице бассейна.`,
          uz: `Ha. Şale va glemping mehmonlari uçun basseyn narxga kiritilgan — alohida bron qiliş şart emas. Tunamasdan — kunlik çipta: kattalar va 15 yoşdan boşlab bolalar iş kunlari (Du–Pa) ${P.poolAdultWeekday} söm, dam oliş kunlari (Ju–Ya) ${P.poolAdultWeekend} söm; 5–15 yoşli bolalar — ${P.poolChildWeekday} va ${P.poolChildWeekend} söm; 5 yoşgaça kattalar bilan bepul. Soçiq ${P.towel} söm, Standard bungalo 4 kişigaça — ${P.bungalow4} söm (8 ta bor), Family bungalo 10 kişigaça — ${P.bungalow10} söm (4 ta bor); kiriş çiptalari bungalo ijarasiga kirmaydi. Basseyn har kuni taşrif buyuruvçilar uçun ${P.poolHours}, yaşovçilar uçun ${P.poolHoursGuests} işlaydi. Kiriş kuni joylaşişni kutib turganda basseyndan foydalaniş mumkin — tasdiqlangan bron bilan bepul; çiqişdan keyin basseynda bir kun — ${P.poolAfterCheckout} söm. Ariza — basseyn sahifasidagi şakl orqali.`,
          en: `Yes. For chalet and glamping guests the pool is included in the rate — no separate booking needed. Without a stay — a day pass: adults and ages 15+ pay ${P.poolAdultWeekday} UZS Mon–Thu and ${P.poolAdultWeekend} UZS Fri–Sun; children 5–15 pay ${P.poolChildWeekday} and ${P.poolChildWeekend}; under-fives are free with an adult. Towel ${P.towel}, a Standard bungalow for up to 4 costs ${P.bungalow4} UZS (there are 8 of them), a Family bungalow for up to 10 costs ${P.bungalow10} UZS (there are 4); entry tickets are not included in a bungalow. The pool is open ${P.poolHours} for visitors and ${P.poolHoursGuests} for staying guests. On arrival day you may use it while waiting to check in — free with a confirmed booking; after check-out a pool day costs ${P.poolAfterCheckout} UZS. Requests go through the form on the pool page.`,
        },
      };

  // Багги, «Снежок», санки — с ценой «от» каждой; скрытая в панели выпадает.
  const snow = activities
    .filter((a) => live.activities[a.slug].length)
    .map((a) => ({ short: a.short, from: money(Math.min(...live.activities[a.slug].map((t) => t.price))) }));
  const snowRu = snow.length ? ` На снегу — ${snow.map((a) => `${a.short.ru.replace(/^[А-Я]/, (c) => c.toLowerCase())} от ${a.from} сум`).join(", ")}.` : "";
  const snowUz = snow.length ? ` Qorda — ${snow.map((a) => `${a.short.uz.replace(/^[A-ZÇÖĞŞ]/, (c) => c.toLowerCase())} ${a.from} sömdan`).join(", ")}.` : "";
  const snowEn = snow.length ? ` On the snow: ${snow.map((a) => `${a.short.en.toLowerCase().replace("snezhok", "Snezhok")} from ${a.from} UZS`).join(", ")}.` : "";

  // Пока бассейн закрыт, ответ «на день» о нём молчит (оператор, 12.10.2026:
  // «из поля видимости»). Пробел — в начале фразы, чтобы пустая не оставляла двойного.
  const poolDayRu = poolClosed
    ? ""
    : ` Бассейн — ${P.poolAdultWeekday} и ${P.poolAdultWeekend} сум с человека, дети 5–15 вдвое дешевле, до 5 лет бесплатно, ${P.poolHours}.`;
  const poolDayUz = poolClosed
    ? ""
    : ` Basseyn — bir kişidan ${P.poolAdultWeekday} va ${P.poolAdultWeekend} söm, 5–15 yoş ikki baravar arzon, 5 yoşgaça bepul, ${P.poolHours}.`;
  const poolDayEn = poolClosed
    ? ""
    : ` The pool is ${P.poolAdultWeekday} and ${P.poolAdultWeekend} UZS per person, half price for ages 5–15, free under five, ${P.poolHours}.`;

  return [
    {
      question: {
        ru: "Какие есть варианты проживания?",
        uz: "Qanday yaşaş formatlari bor?",
        en: "What stay formats do you have?",
      },
      answer: {
        ru: `Три варианта: глэмпинг, шале и юрта. Глэмпинг A-frame — стандарт 2 гостя, максимум 3 (третье место за доплату), 32 м², своя терраса, двуспальная кровать 180×200, собственный санузел с душем, кондиционер, тёплый пол, телевизор и Wi-Fi. Шале — стандарт 4 гостя, максимум 6 (пятое и шестое места за доплату), 91 м², две спальни (двуспальная 180×200 и две односпальные 90×200), туалет и душ в каждой спальне, кухня-зал с диваном, тёплый пол и терраса. Юрта — стандарт 2 гостя, максимум 3 (третье место за доплату), 27,8 м², двуспальная кровать 180×200, диван, душ, тёплый пол и терраса с видом на закат. Ванн нет нигде — везде душ. Завтрак входит в стоимость проживания в любом домике и подаётся ${P.breakfast}. Заезд с ${P.checkIn}, выезд до ${P.checkOut}. ${lateCheckOutNote.ru}`,
        uz: `Uç xil variant: glemping, şale va yurta. A-frame glemping — standart 2 mehmon, maksimum 3 (uçinçi örin qöşimça tölov bilan), 32 m², xususiy terrasa, 180×200 ikki kişilik karavot, duşli xususiy hammom, konditsioner, issiq pol, televizor va Wi-Fi. Şale — standart 4 mehmon, maksimum 6 (beşinçi va oltinçi örinlar qöşimça tölov bilan), 91 m², ikkita yotoqxona (180×200 ikki kişilik va ikkita 90×200 bir kişilik), har bir yotoqxonada hojatxona va duş, divanli oşxona-zal, issiq pol va terrasa. Yurta — standart 2 mehmon, maksimum 3 (uçinçi örin qöşimça tölov bilan), 27,8 m², 180×200 ikki kişilik karavot, divan, duş, issiq pol va quyoş botişi körinadigan terrasa. Heç qayerda vanna yöq — hamma joyda duş. Nonuşta barça uyçalarda yaşaş narxiga kiritilgan va ${P.breakfast} beriladi. Kiriş ${P.checkIn} dan, çiqiş ${P.checkOut} gaça. ${lateCheckOutNote.uz}`,
        en: `Three options: glamping, a chalet and a yurt. A-frame glamping — the rate covers 2 guests, up to 3 in total (the third place is charged), 32 m² with a private terrace, a 180×200 double bed, an ensuite shower room, air conditioning, a heated floor, a TV and Wi-Fi. The chalet — the rate covers 4 guests, up to 6 in total (the fifth and sixth places are charged), 91 m², two bedrooms (one 180×200 double, one with two 90×200 singles), a toilet and shower in each bedroom, a kitchen-lounge with a sofa, heated floors and a terrace. The yurt — the rate covers 2 guests, up to 3 in total (the third place is charged), 27.8 m², a 180×200 double bed, a sofa, a shower, a heated floor and a terrace facing the sunset. There are no baths anywhere — every unit has a shower. Breakfast is included with every stay and is served ${P.breakfast}. Check-in from ${P.checkIn}, check-out by ${P.checkOut}. ${lateCheckOutNote.en}`,
      },
    },
    poolItem,
    {
      question: {
        ru: "Как работает бронирование?",
        uz: "Bron qiliş qanday işlaydi?",
        en: "How does booking work?",
      },
      // Онлайн-движок на /bron оператор скрыл: бронь — через «Забронировать в
      // один клик» на странице домика, а подтверждает администратор.
      answer: {
        ru: `Выберите домик и нажмите «Забронировать в один клик» на его странице. Укажите даты, число гостей и телефон — администратор перезвонит и подтвердит бронь. Предоплата за проживание — ${P.prepayPct} % стоимости, вносится в срок ${P.prepay.ru} с момента оформления брони (точный срок сообщат в подтверждении). ${stayRefund("ru")} Туристский сбор с иностранных граждан и лиц без гражданства — ${P.taxForeign} сум за ночь с человека по ставке на дату заезда: он не входит в стоимость проживания, не оплачивается онлайн и вносится на ресепшене при заселении. Для граждан и резидентов Узбекистана сбор уже включён в стоимость проживания; дети до 16 лет освобождены от сбора по закону. Можно также написать в WhatsApp или Telegram.`,
        uz: `Uyçani tanlang va uning sahifasida «Bir bosişda bron qiliş» tugmasini bosing: sanalar, mehmonlar soni va telefon — administrator qönğiroq qilib bronni tasdiqlaydi. Yaşaş uçun oldindan tölov — narxning ${P.prepayPct} foizi, bron rasmiylaştirilgandan keyin ${P.prepay.uz} bölgan muddatda kiritiladi (aniq muddat tasdiqda aytiladi) — muddatida tölanmagan bron avtomatik bekor qilinadi. ${stayRefund("uz")} Çet el fuqarolari va fuqaroligi bölmagan şaxslar uçun turistik yiğim — kiriş sanasidagi stavka böyiça bir keça uçun har bir kişidan ${P.taxForeign} söm: u yaşaş narxiga kirmaydi, onlayn tölanmaydi va joylaşiş paytida qabulxonada tölanadi. Özbekiston fuqarolari va rezidentlari uçun yiğim yaşaş narxiga allaqaçon kiritilgan; 16 yoşgaça bolalar qonun böyiça yiğimdan ozod qilingan. WhatsApp yoki Telegram orqali ham yozişingiz mumkin.`,
        en: `Choose a cabin and press "Book in one click" on its page: dates, number of guests and a phone number — the administrator will call back and confirm. A prepayment of ${P.prepayPct}% of the stay is due within ${P.prepay.en} of making the booking (the exact deadline is given in the confirmation) — an unpaid booking is cancelled automatically. ${stayRefund("en")} The tourist levy for foreign nationals and stateless persons is ${P.taxForeign} UZS per person per night at the rate in force on the arrival date: it is not part of the room rate, is not paid online and is collected at reception on check-in. For citizens and residents of Uzbekistan it is already included in the room rate; children under 16 are exempt by law. You can also message us on WhatsApp or Telegram.`,
      },
    },
    {
      question: {
        ru: "Подходит для семей с детьми и компаний?",
        uz: "Bolali oilalar va döstlar guruhi uçun mosmi?",
        en: "Is it suitable for families and groups?",
      },
      // Шале — 4 гостя по тарифу, до 6 с доплатой: «рассчитано на 6» читалось
      // как «шестеро без доплаты».
      answer: {
        ru: `Да. Шале — 4 гостя по тарифу, до 6 с доплатой: две отдельные спальни и кухня-зал, удобно с детьми или с друзьями. На 9 гектарах — детская площадка, прогулочные зоны, ${topchanClosed ? "" : "пикник-зона с топчанами, "}тюбинг-горка (детям — с 5 лет и от 110 см, в паре со взрослым) и ресторан${poolClosed ? "" : ", бассейн с детской чашей"}. Для компании можно взять несколько домиков — напишите администратору, поможем собрать бронь. Питомцев, к сожалению, на территорию не допускаем.`,
        uz: `Ha. Şale — tarif böyiça 4 mehmon, qöşimça tölov bilan 6 tagaça: ikkita alohida yotoqxona va oşxona-zal — bolalar yoki döstlar bilan qulay. 9 gektar hududda bolalar maydonçasi, sayr zonalari, ${topchanClosed ? "" : "topçanli piknik zonasi, "}tyubing tepaligi (bolalar — 5 yoşdan va 110 sm dan, katta yoşli bilan juft bölib) va restoran${poolClosed ? "" : ", bolalar basseyni bilan basseyn"} bor. Katta guruh uçun bir neçta uyça oliş mumkin — administratorga yozing, bronni rasmiylaştirişga yordam beramiz. Afsuski, uy hayvonlarini hududga kirita olmaymiz.`,
        en: `Yes. The chalet takes 4 guests on the rate and up to 6 with a surcharge: two separate bedrooms plus a kitchen-lounge — comfortable with kids or with friends. The nine hectares include a kids playground, walking areas, ${topchanClosed ? "" : "a picnic area with topchans, "}the tubing hill (children from age 5 and 110 cm, paired with an adult) and the restaurant${poolClosed ? "" : ", plus a pool with a children's pool"}. For a larger group you can take several cabins — message the administrator and we'll put the booking together. Pets, unfortunately, are not allowed on the grounds.`,
      },
    },
    {
      question: {
        ru: "Что у вас зимой?",
        uz: "Qişda nimalar bor?",
        en: "What's it like in winter?",
      },
      answer: {
        ru: `Работаем круглый год. В шале тёплый пол, в глэмпинге кондиционер с обогревом, а из панорамного окна видны снежные вершины Чимгана.${snowRu} Тюбинг-горка открыта круглый год, ресторан работает${topchanClosed ? "" : ", топчан, мангал и казан можно арендовать"}. Точные условия зависят от погоды — лучше уточнить перед поездкой.`,
        uz: `Yil davomida işlaymiz. Şaleda issiq pol, glempingda isitiş rejimli konditsioner, panoramali derazadan esa Çimyonning qorli çöqqilari körinadi.${snowUz} Tyubing tepaligi yil davomida oçiq, restoran işlaydi${topchanClosed ? "" : ", topçan, mangal va qozonni ijaraga oliş mumkin"}. Aniq şaroitlar ob-havoga boğliq — safardan oldin aniqlaştiriş yaxşiroq.`,
        en: `We're open year-round. The chalets have heated floors, the glamping cabins have air conditioning with heating, and the panoramic window looks out on the snowy Chimgan peaks.${snowEn} The tubing hill runs all year and the restaurant is open${topchanClosed ? "" : "; a topchan, a BBQ grill and a kazan can be rented"}. Exact conditions depend on the weather — best to confirm before you travel.`,
      },
    },
    {
      question: {
        ru: "Можно приехать на день, без ночёвки?",
        uz: "Tunamasdan, bir kunga keliş mumkinmi?",
        en: "Can we come for the day, without staying over?",
      },
      answer: {
        ru: `Да. Ресторан открыт для всех — можно приехать просто пообедать или поужинать.${topchanClosed ? "" : ` Топчан в пикник-зоне — ${topchanRu}, до 8 гостей, работает ${P.topchanHours}.`} Тюбинг-горка — ${P.ride2} сум за 2 спуска и ${P.ride4} за 4, цена одна всю неделю, горка работает ${P.tubingHours}, кататься можно только с инструктором.${poolDayRu} Вход на территорию бесплатный; парковка — ${P.parking} сум за автомобиль в пн–чт и ${P.parkingWeekend} сум в пт–вс и праздничные дни (проживающим бесплатно). ${topchanClosed ? "У тюбинга своя форма заявки на сайте — администратор перезвонит и подтвердит." : "У топчана и тюбинга своя форма заявки на сайте — администратор перезвонит и подтвердит. Заявку лучше оставить заранее: топчан закрепляется только после подтверждения, и приехавшим без заявки свободный не гарантирован."}`,
        uz: `Ha. Restoran hamma uçun oçiq — şunçaki tuşlik yoki keçki ovqat uçun keliş mumkin.${topchanClosed ? "" : ` Piknik zonasidagi topçan — ${topchanUz}, 8 kişigaça, ${P.topchanHours} işlaydi.`} Tyubing tepaligi — 2 marta uçiş ${P.ride2} söm, 4 marta ${P.ride4} söm, narx butun hafta bir xil, tepalik ${P.tubingHours} işlaydi, faqat instruktor bilan uçiş mumkin.${poolDayUz} Hududga kiriş bepul; avtoturargoh — Du–Pa avtomobil uçun ${P.parking} söm, Ju–Ya va bayram kunlari ${P.parkingWeekend} söm (yaşovçilar uçun bepul). ${topchanClosed ? "Tyubing uçun saytda alohida ariza şakli bor — administrator qönğiroq qilib tasdiqlaydi." : "Topçan va tyubing uçun saytda alohida ariza şakllari bor — administrator qönğiroq qilib tasdiqlaydi. Arizani oldindan qoldirgan ma'qul: topçan faqat tasdiqlangandan keyin biriktiriladi, arizasiz kelganlarga böş joy kafolatlanmaydi."}`,
        en: `Yes. The restaurant is open to everyone — you can come just for lunch or dinner.${topchanClosed ? "" : ` A topchan in the picnic area is ${topchanEn}, seating up to 8, open ${P.topchanHours}.`} The tubing hill is ${P.ride2} UZS for 2 rides and ${P.ride4} for 4, one price all week, running ${P.tubingHours}, with riding only when an instructor is present.${poolDayEn} Entry to the grounds is free; parking is ${P.parking} UZS per car Mon–Thu and ${P.parkingWeekend} UZS Fri–Sun and on public holidays (free for staying guests). ${topchanClosed ? "The tubing hill has its own request form on the site, and the administrator calls back to confirm." : "The topchan and tubing each have their own request form on the site, and the administrator calls back to confirm. Send it ahead: a topchan is held only once confirmed, and arriving without a request does not guarantee a free one."}`,
      },
    },
  ];
}
