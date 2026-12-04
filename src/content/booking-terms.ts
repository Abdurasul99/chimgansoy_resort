import { accommodationCancellation, stayRules } from "./pricing";

/**
 * Условия брони и возврата — так, как их читает гость перед оплатой.
 *
 * Отдельный модуль, потому что этот текст читают двое: гость — в блоке
 * «Важно перед бронированием» (BookingTermsNotice), и ИИ-консьерж — в своей
 * сводке (venue-facts.ts). Пока текст жил внутри компонента, консьерж его не
 * знал и на «правила возврата» отвечал своим пересказом, а гость на соседнем
 * экране читал другое. Теперь правка здесь доходит до обоих.
 *
 * До 23.10.2026 в блоке не было ни срока оплаты, ни самих правил отмены — только
 * ссылка на них. Гость на странице бронирования не узнавал, что у него час на
 * оплату и что отмена за 5 суток возвращает всё. Числа — из pricing.ts, тех же
 * констант, что стоят за юридическими страницами: Публичная оферта ред. № 3
 * от 02.12.2026 (на сайте с 03.12.2026), пп. 3.6 (час на оплату), 6.4 (лестница
 * отмены), 6.6 (что считается «стоимостью ночи»), 6.7 (неявка) и 6.16 (возврат).
 *
 * request — под формой заявки: заявка бронью не является вовсе.
 * booking — на странице бронирования: движок бронь оформляет, но держится она
 * всё равно на оплате. Писать там «это не бронирование» было бы неправдой.
 *
 * 04.12.2026, Роман (CMO/CEO): «зона отмены и возврата — пздц много текста;
 * сделать плашку с общими значениями, а при тыке — всплывающее окно, где прям
 * всё указано». С тех пор на странице видна плашка (refundSteps +
 * refundExceptions + refundWritten), а refundLines целиком — в окне
 * «Все условия отмены». refundLines не сокращать: их дословно пересказывают
 * ИИ-консьерж (venue-facts.ts) и FAQ, и они сверены с офертой.
 */
const days = accommodationCancellation.fullRefundDays;
const hours = accommodationCancellation.halfRefundHours;
const pct = Math.round(accommodationCancellation.halfRefundShare * 100);
const checkIn = stayRules.checkIn;
const prepay = stayRules.prepayWithin;

export const bookingTermsCopy = {
  ru: {
    title: "Важно перед отправкой заявки",
    bookingTitle: "Важно перед бронированием",
    first: "Заявка через сайт — не бронирование и не подтверждение размещения.",
    firstBooking: "Бронирование через сайт закрепляет за вами домик только после оплаты.",
    contact: "После заявки с вами свяжется наш сотрудник: уточнит детали и согласует способ оплаты.",
    contactBooking: "После бронирования с вами свяжется наш сотрудник: уточнит детали и согласует способ оплаты.",
    lines: [
      `Предоплата — 100 % стоимости в течение ${prepay.ru} с момента оформления брони. Если оплата не поступила в срок, бронь аннулируется автоматически.`,
      "Бронь считается подтверждённой только после оплаты и подтверждения от сотрудника.",
      "До оплаты выбранный домик остаётся доступным для других гостей.",
    ],
    refundTitle: "Отмена и возврат",
    refundLines: [
      `Отмена не позднее чем за ${days} суток до заезда (отсчёт от ${checkIn} дня заезда) — предоплата возвращается полностью.`,
      `Менее чем за ${days} суток, но не позднее чем за ${hours} часов — удерживается не более ${pct} % стоимости первой ночи по тарифу (без туристского сбора и доплат за доп. места), остальное возвращается. Если предоплата меньше этой суммы, удерживается вся предоплата, доплачивать не нужно.`,
      `Менее чем за ${hours} часов до заезда или неявка — предоплата не возвращается.`,
      // Владелец, 12.11.2026 — дословно его формулировка.
      "Внимание: предоплата за бронирование с субботы на воскресенье является невозвратной без исключений (независимо от сроков отмены).",
      // Оферта ред. № 3, п. 6.4, четвёртый абзац — та же норма для праздников.
      "Так же невозвратны и не переносятся ночи, приходящиеся на официальные праздничные дни, и бронь по праздничным предложениям. Бронь по иным пакетам не переносится, а отмена и неявка по ней — по общим правилам выше.",
      `Неявка: если вы не заехали и не связались с администрацией до 18:00 дня заезда, бронь аннулируется. При брони на 2 ночи и более, если вы до 18:00 предупредили о позднем заезде и администратор это подтвердил, домик ждёт вас до 12:00 следующего дня.`,
      "Отмена и перенос дат — только письменно: в Telegram @chimgandarbaza, WhatsApp +998 70 176 00 11 или через форму на сайте. По телефону не принимаются. Остаток предоплаты возвращается тем же способом, которым вы платили.",
    ],
    // Плашка: три ступени по сроку до заезда — сводка первых трёх refundLines.
    refundSteps: [
      { when: `За ${days} суток до заезда и раньше`, what: "Предоплата возвращается полностью" },
      { when: `От ${days} суток до ${hours} часов`, what: `Удерживается не более ${pct} % стоимости первой ночи` },
      { when: `Менее ${hours} часов или неявка`, what: "Предоплата не возвращается" },
    ],
    refundExceptions:
      "Без возврата при любом сроке: бронь с субботы на воскресенье, праздничные дни и праздничные предложения.",
    refundWritten: "Отменить или перенести даты можно только письменно — в Telegram, WhatsApp или через форму на сайте.",
    refundMore: "Все условия отмены",
    refundDone: "Понятно",
    refundClose: "Закрыть",
    refundFullText: "Полный текст правил отмены и возврата",
    read: "Перед отправкой ознакомьтесь с",
    readBooking: "Перед бронированием ознакомьтесь с",
    offer: "публичной офертой",
    and: "и",
    refund: "правилами отмены и возврата",
    agree: "Отправляя заявку, вы подтверждаете, что прочитали эти условия и согласны с ними.",
    agreeBooking: "Оформляя бронь, вы подтверждаете, что прочитали эти условия и согласны с ними.",
  },
  uz: {
    title: "Ariza yuborishdan oldin muhim",
    bookingTitle: "Bron qilishdan oldin muhim",
    first: "Sayt orqali ariza — bu bron ham, joylashtirish tasdig'i ham emas.",
    firstBooking: "Sayt orqali bron uychani sizga faqat to'lovdan keyin biriktiradi.",
    contact: "Arizadan so'ng xodimimiz siz bilan bog'lanadi: tafsilotlarni aniqlaydi va to'lov usulini kelishadi.",
    contactBooking: "Bron qilganingizdan so'ng xodimimiz siz bilan bog'lanadi: tafsilotlarni aniqlaydi va to'lov usulini kelishadi.",
    lines: [
      `Oldindan to'lov — narxning 100 foizi, bron rasmiylashtirilgandan keyin ${prepay.uz} ichida. To'lov muddatida tushmasa, bron avtomatik bekor qilinadi.`,
      "Bron faqat to'lovdan va xodim tasdig'idan keyin tasdiqlangan hisoblanadi.",
      "To'lovgacha tanlangan uycha boshqa mehmonlar uchun ochiq qoladi.",
    ],
    refundTitle: "Bekor qilish va qaytarish",
    refundLines: [
      `Kirishdan kamida ${days} kun oldin bekor qilinsa (kirish kuni soat ${checkIn} dan hisoblanadi) — oldindan to'lov to'liq qaytariladi.`,
      `${days} kundan kam, lekin kamida ${hours} soat oldin — birinchi kechaning tarif bo'yicha narxidan (turistik yig'im va qo'shimcha o'rinlar uchun to'lovlarsiz) ko'pi bilan ${pct} foizi ushlab qolinadi, qolgani qaytariladi. Oldindan to'lov bu summadan kam bo'lsa, butun oldindan to'lov ushlab qolinadi, qo'shimcha to'lash shart emas.`,
      `Kirishga ${hours} soatdan kam qolganda yoki kelinmaganda — oldindan to'lov qaytarilmaydi.`,
      "Diqqat: shanbadan yakshanbaga o'tar kechaga qilingan bron uchun oldindan to'lov hech qanday istisnosiz qaytarilmaydi (bekor qilish muddatidan qat'i nazar).",
      "Rasmiy bayram kunlariga to'g'ri keladigan kechalar va bayram takliflari bo'yicha bron ham xuddi shunday qaytarilmaydi va ko'chirilmaydi. Boshqa paketlar bo'yicha bron ko'chirilmaydi, bekor qilish va kelmaslik esa yuqoridagi umumiy qoidalar bo'yicha.",
      "Kelmaslik: kirish kuni soat 18:00 gacha kelmasangiz va ma'muriyat bilan bog'lanmasangiz, bron bekor qilinadi. 2 va undan ko'p kechalik bronda 18:00 gacha kech kelishingizni aytsangiz va administrator buni tasdiqlasa, uycha sizni ertasi kuni soat 12:00 gacha kutadi.",
      "Bekor qilish va sanani ko'chirish — faqat yozma ravishda: Telegram @chimgandarbaza, WhatsApp +998 70 176 00 11 yoki saytdagi forma orqali. Telefon orqali qabul qilinmaydi. Oldindan to'lov qoldig'i siz qanday to'lagan bo'lsangiz, shu usulda qaytariladi.",
    ],
    refundSteps: [
      { when: `Kirishdan kamida ${days} kun oldin`, what: "Oldindan to'lov to'liq qaytariladi" },
      { when: `${days} kundan kam, lekin kamida ${hours} soat oldin`, what: `Birinchi kecha narxining ko'pi bilan ${pct} foizi ushlab qolinadi` },
      { when: `Kirishga ${hours} soatdan kam qolganda yoki kelinmaganda`, what: "Oldindan to'lov qaytarilmaydi" },
    ],
    refundExceptions:
      "Muddatidan qat'i nazar qaytarilmaydi: shanbadan yakshanbaga o'tar kechaga bron, rasmiy bayram kunlari va bayram takliflari.",
    refundWritten: "Bekor qilish va sanani ko'chirish — faqat yozma ravishda: Telegram, WhatsApp yoki saytdagi forma orqali.",
    refundMore: "Bekor qilishning barcha shartlari",
    refundDone: "Tushunarli",
    refundClose: "Yopish",
    refundFullText: "Bekor qilish va qaytarish qoidalarining to'liq matni",
    read: "Yuborishdan oldin quyidagilar bilan tanishing:",
    readBooking: "Bron qilishdan oldin quyidagilar bilan tanishing:",
    offer: "ommaviy oferta",
    and: "hamda",
    refund: "bekor qilish va qaytarish qoidalari",
    agree: "Ariza yuborish orqali siz ushbu shartlarni o'qiganingizni va roziligingizni tasdiqlaysiz.",
    agreeBooking: "Bronni rasmiylashtirish orqali siz ushbu shartlarni o'qiganingizni va roziligingizni tasdiqlaysiz.",
  },
  en: {
    title: "Before you send a request",
    bookingTitle: "Before you book",
    first: "A request through the site is not a booking and not a confirmation of your stay.",
    firstBooking: "A booking through the site holds the cabin for you only once it is paid.",
    contact: "Once it arrives, our staff will contact you to confirm the details and agree on payment.",
    contactBooking: "Once you book, our staff will contact you to confirm the details and agree on payment.",
    lines: [
      `Prepayment is 100% of the cost, due within ${prepay.en} of making the booking. If it does not arrive in time, the booking is cancelled automatically.`,
      "A booking is confirmed only after payment and confirmation from our staff.",
      "Until then the cabin you picked stays available to other guests.",
    ],
    refundTitle: "Cancellation and refunds",
    refundLines: [
      `Cancel at least ${days} days before arrival (counted from ${checkIn} on the arrival day) — the prepayment is refunded in full.`,
      `Less than ${days} days but at least ${hours} hours before — up to ${pct}% of the first night's rate (excluding the tourist levy and extra-bed charges) is withheld, the rest is refunded. If the prepayment is less than that, all of it is withheld and nothing more is due.`,
      `Less than ${hours} hours before arrival, or a no-show — the prepayment is not refunded.`,
      "Please note: the prepayment for a Saturday-to-Sunday night is non-refundable without exception, regardless of when you cancel.",
      "The same applies to nights falling on official public holidays and to holiday offers: non-refundable and not transferable. Other packages cannot be moved to new dates; their cancellations and no-shows follow the general rules above.",
      "No-show: if you have not checked in or contacted the front desk by 18:00 on the arrival day, the booking is cancelled. For bookings of 2 nights or more, if you warned us of a late arrival before 18:00 and the front desk confirmed it, the cabin is held until 12:00 the next day.",
      "Cancellations and date changes are accepted in writing only — Telegram @chimgandarbaza, WhatsApp +998 70 176 00 11 or the form on the site. Not by phone. The rest of the prepayment is refunded the same way you paid.",
    ],
    refundSteps: [
      { when: `At least ${days} days before arrival`, what: "The prepayment is refunded in full" },
      { when: `Less than ${days} days, at least ${hours} hours`, what: `Up to ${pct}% of the first night's rate is withheld` },
      { when: `Less than ${hours} hours, or a no-show`, what: "The prepayment is not refunded" },
    ],
    refundExceptions:
      "Non-refundable whenever you cancel: a Saturday-to-Sunday night, official public holidays and holiday offers.",
    refundWritten: "Cancellations and date changes are accepted in writing only: Telegram, WhatsApp or the form on the site.",
    refundMore: "All cancellation terms",
    refundDone: "Got it",
    refundClose: "Close",
    refundFullText: "Full cancellation and refund policy",
    read: "Before sending, please read the",
    readBooking: "Before booking, please read the",
    offer: "public offer",
    and: "and the",
    refund: "cancellation and refund rules",
    agree: "By sending a request you confirm that you have read these terms and agree to them.",
    agreeBooking: "By making a booking you confirm that you have read these terms and agree to them.",
  },
} as const;
