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
 * С 18.12.2026 — по Публичной оферте ред. № 6 и Политике возврата и отмены
 * ред. № 2 (обе от 18.12.2026); русский текст блока «Важно перед
 * бронированием» — черновик владельца от того же дня, слово в слово:
 *  • через сайт оплачивается 100 %, через Telegram/WhatsApp — предоплата 50 %,
 *    включая доплату за дополнительных гостей (п. 1.2 Политики);
 *  • удержание — от внесённой суммы, срок — от 15:00 дня заезда;
 *  • вернулась ступень «менее 5 суток, но не позже 48 часов — удерживается
 *    50 %» (в ред. № 4–5 её не было);
 *  • праздничные дни — официальные праздники РУз и 31.12–10.01;
 *  • туристский сбор — в том же блоке (раньше отдельной плашкой под ним).
 *
 * request — под формой заявки: заявка бронью не является вовсе.
 * booking — на странице бронирования: движок бронь оформляет, но действительна
 * она всё равно только после оплаты. Писать там «это не бронирование» было бы
 * неправдой.
 *
 * 04.12.2026, Роман (CMO/CEO): «зона отмены и возврата — много текста;
 * сделать плашку с общими значениями, а при тыке — всплывающее окно, где прям
 * всё указано». На странице видна плашка (refundIntro + refundSteps +
 * refundWritten), а refundLines целиком — в окне «Все условия отмены».
 * refundLines не сокращать: их дословно пересказывают ИИ-консьерж
 * (venue-facts.ts) и FAQ, и они сверены с Политикой ред. № 2.
 */
const days = accommodationCancellation.fullRefundDays;
const hours = accommodationCancellation.partialRefundHours;
const hold = Math.round(accommodationCancellation.partialHoldShare * 100);
const early = accommodationCancellation.earlyBookingDays;
const pct = Math.round(stayRules.prepayShare * 100);
const checkIn = stayRules.checkIn;
const prepay = stayRules.prepayWithin;

export const bookingTermsCopy = {
  ru: {
    title: "Важно перед отправкой заявки",
    bookingTitle: "Важно перед бронированием",
    first: "Заявка через сайт — не бронирование и не подтверждение размещения.",
    firstBooking: "Бронь действительна только после поступления оплаты.",
    contact: "После заявки с вами свяжется наш сотрудник: уточнит детали и согласует способ оплаты.",
    contactBooking: "После бронирования с вами свяжется наш сотрудник и уточнит детали.",
    // Страница бронирования: черновик владельца 18.12.2026.
    bookingLines: [
      "При бронировании через сайт оплачивается 100 % стоимости брони.",
      `При бронировании через Telegram или WhatsApp предоплата — ${pct} % стоимости брони, включая доплату за дополнительных гостей. Срок оплаты — ${prepay.ru} с момента оформления, точный срок указываем в подтверждении; по платёжной ссылке — не больше 24 часов. Остаток оплачивается при заселении.`,
      "Если оплата не поступила в срок, бронь аннулируется автоматически. Пока идёт срок оплаты, домик закреплён за вами.",
    ],
    // Под формой заявки: бронь потом оформляет администратор — значит, 50 %.
    lines: [
      `Предоплата — ${pct} % стоимости брони, включая доплату за дополнительных гостей. Срок оплаты — ${prepay.ru} с момента оформления, точный срок указываем в подтверждении; по платёжной ссылке — не больше 24 часов. Остаток оплачивается при заселении.`,
      "Бронь действительна только после поступления оплаты. Если оплата не поступила в срок, бронь аннулируется автоматически; пока идёт срок оплаты, домик закреплён за вами.",
    ],
    refundTitle: "Отмена и возврат",
    refundIntro: `Срок считается от ${checkIn} дня заезда. Удержание считается от внесённой суммы.`,
    refundLines: [
      `Сроки считаются от ${checkIn} дня заезда. Удержание считается от внесённой суммы: при бронировании через сайт это вся оплаченная сумма (100 %), через Telegram или WhatsApp — предоплата ${pct} %.`,
      `Отмена не позднее чем за ${days} суток до заезда — внесённая сумма возвращается полностью либо, по вашему выбору, переносится на другие даты. Правило одно для всех дней недели, включая ночи с пятницы на субботу и с субботы на воскресенье.`,
      `Менее чем за ${days} суток, но не позднее чем за ${hours} часов до заезда — удерживается ${hold} % внесённой суммы, остальное возвращается. Перенос не гарантируется: возможен по согласованию, если есть свободные домики, по тарифу новых дат с доплатой при необходимости; удержанную сумму тогда могут сохранить внутренним ваучером.`,
      `Менее чем за ${hours} часов до заезда или неявка — удерживается 100 % внесённой суммы. Перенос — на тех же условиях, по согласованию.`,
      `Раннее бронирование — бронь, оформленная за ${early} и более дней до заезда: бесплатной отмены нет, при любом сроке отмены и при неявке удерживается 100 % внесённой суммы. Можно только перенести даты, на более позднюю или более раннюю, если написать не позднее чем за ${days} суток до заезда. При переносе на более ранний период скидка за раннее бронирование отменяется, разница доплачивается по действующему тарифу.`,
      "Праздничные дни — официальные праздничные и нерабочие дни Узбекистана и период с 31 декабря по 10 января включительно — и праздничные предложения: при любом сроке отмены и при неявке удерживается 100 % внесённой суммы, перенос не производится, если условия предложения прямо не говорят иное. Бронь по иным пакетам не переносится, а отмена и неявка по ней — по общим правилам выше.",
      "Неявка: если вы не заехали и не связались с администрацией до 18:00 дня заезда, бронь аннулируется. При брони на 2 ночи и более, если вы до 18:00 предупредили о позднем заезде и администратор это подтвердил, домик ждёт вас до 12:00 следующего дня.",
      "Отмена и перенос дат — только письменно: в Telegram @chimgandarbaza, WhatsApp +998 70 176 00 11 или через форму на сайте; по телефону не принимаются. Сообщения принимаются круглосуточно, срок считается от момента отправки — сохраните подтверждение. Рассматривают их в будни с 09:00 до 17:00.",
      "Заявление на возврат подаётся лично в офисе в Ташкенте: улица Моштабиб, 7, пн–пт с 09:00 до 17:00; гостям из других городов и стран порядок дистанционной подачи сообщим по запросу. Заявление рассматривают до 15 календарных дней, деньги возвращаются тем же способом, которым вы платили, в течение 15 банковских дней.",
    ],
    // Плашка: пять случаев черновика владельца, по порядку.
    refundSteps: [
      { when: `За ${days} суток и раньше`, what: "Внесённая сумма возвращается полностью" },
      { when: `Менее ${days} суток, но не позднее чем за ${hours} часов`, what: `Удерживается ${hold} % внесённой суммы` },
      { when: `Менее чем за ${hours} часов или неявка`, what: "Удерживается 100 % внесённой суммы" },
      {
        when: `Раннее бронирование (оформлено за ${early} дней до заезда и раньше)`,
        what: `Бесплатной отмены нет, удерживается 100 % внесённой суммы; даты можно перенести, если написать не позднее чем за ${days} суток`,
      },
      {
        when: "Праздничные дни (официальные праздники Узбекистана и период с 31 декабря по 10 января) и праздничные предложения",
        what: "Без возврата и без переноса при любом сроке",
      },
    ],
    refundWritten:
      "Отменить или перенести даты можно только письменно — в Telegram, WhatsApp или через форму на сайте. Заявление на возврат подаётся лично в офисе в Ташкенте; гостям из других городов и стран порядок дистанционной подачи сообщим по запросу.",
    refundMore: "Все условия отмены",
    refundDone: "Понятно",
    refundClose: "Закрыть",
    refundFullText: "Полный текст политики возврата и отмены",
    read: "Перед отправкой ознакомьтесь с",
    readBooking: "Перед бронированием ознакомьтесь с",
    offer: "публичной офертой",
    and: "и",
    refund: "политикой возврата и отмены",
    agree: "Отправляя заявку, вы подтверждаете, что прочитали эти условия и согласны с ними.",
    agreeBooking: "Оформляя бронь, вы подтверждаете, что прочитали эти условия и согласны с ними.",
    taxTitle: "Туристский сбор",
    taxLines: (sum: string) => [
      `Иностранные граждане и лица без гражданства — ${sum} сум за ночь с человека по ставке на дату заезда. Сбор не входит в стоимость проживания, не оплачивается онлайн и вносится на ресепшене при заселении.`,
      "Для граждан и резидентов Узбекистана сбор уже включён в стоимость проживания.",
      "Дети до 16 лет освобождены от сбора по закону.",
    ],
  },
  uz: {
    title: "Ariza yuborişdan oldin muhim",
    bookingTitle: "Bron qilişdan oldin muhim",
    first: "Sayt orqali ariza — bu bron ham, joylaştiriş tasdiği ham emas.",
    firstBooking: "Bron faqat tölov tuşgandan keyin haqiqiy hisoblanadi.",
    contact: "Arizadan söng xodimimiz siz bilan boğlanadi: tafsilotlarni aniqlaydi va tölov usulini kelişadi.",
    contactBooking: "Bron qilganingizdan söng xodimimiz siz bilan boğlanadi va tafsilotlarni aniqlaydi.",
    bookingLines: [
      "Sayt orqali bron qilinganda bron narxining 100 foizi tölanadi.",
      `Telegram yoki WhatsApp orqali bron qilinganda oldindan tölov — bron narxining ${pct} foizi, qöşimça mehmonlar uçun qöşimça tölov ham şunga kiradi. Tölov muddati — rasmiylaştirilgandan keyin ${prepay.uz}, aniq muddatni tasdiqda aytamiz; tölov havolasi orqali — 24 soatdan köp emas. Qolgan qismi joylaşiş paytida tölanadi.`,
      "Tölov muddatida tuşmasa, bron avtomatik bekor qilinadi. Tölov muddati davomida uyça siz uçun saqlab turiladi.",
    ],
    lines: [
      `Oldindan tölov — bron narxining ${pct} foizi, qöşimça mehmonlar uçun qöşimça tölov ham şunga kiradi. Tölov muddati — rasmiylaştirilgandan keyin ${prepay.uz}, aniq muddatni tasdiqda aytamiz; tölov havolasi orqali — 24 soatdan köp emas. Qolgan qismi joylaşiş paytida tölanadi.`,
      "Bron faqat tölov tuşgandan keyin haqiqiy hisoblanadi. Tölov muddatida tuşmasa, bron avtomatik bekor qilinadi; tölov muddati davomida uyça siz uçun saqlab turiladi.",
    ],
    refundTitle: "Bekor qiliş va qaytariş",
    refundIntro: `Muddat kiriş kuni soat ${checkIn} dan hisoblanadi. Uşlab qolinadigan summa kiritilgan summadan hisoblanadi.`,
    refundLines: [
      `Muddatlar kiriş kuni soat ${checkIn} dan hisoblanadi. Uşlab qolinadigan summa kiritilgan summadan hisoblanadi: sayt orqali bron qilinganda bu tölangan butun summa (100 foiz), Telegram yoki WhatsApp orqali — ${pct} foizlik oldindan tölov.`,
      `Kirişdan kamida ${days} kun oldin bekor qilinsa — kiritilgan summa töliq qaytariladi yoki xohişingizga köra boşqa sanalarga köçiriladi. Qoida haftaning barça kunlari uçun bir xil, jumadan şanbaga va şanbadan yakşanbaga ötar keçalar ham şunga kiradi.`,
      `Kirişga ${days} kundan kam, lekin kamida ${hours} soat qolganda — kiritilgan summaning ${hold} foizi uşlab qolinadi, qolgani qaytariladi. Köçiriş kafolatlanmaydi: böş uyça bölsa, kelişuv böyiça, yangi sanalar tarifi böyiça va kerak bölsa qöşimça tölov bilan mumkin; bunda uşlab qolingan summa içki vauçer sifatida saqlanişi mumkin.`,
      `Kirişga ${hours} soatdan kam qolganda yoki kelinmaganda — kiritilgan summaning 100 foizi uşlab qolinadi. Köçiriş — xuddi şu şartlarda, kelişuv böyiça.`,
      `Erta bron — kirişdan ${early} va undan köp kun oldin rasmiylaştirilgan bron: bepul bekor qiliş yöq, bekor qiliş muddatidan qat'i nazar va kelinmaganda kiritilgan summaning 100 foizi uşlab qolinadi. Faqat sanani keçroq yoki ertaroq sanaga köçiriş mumkin — kirişdan kamida ${days} kun oldin yozsangiz. Ertaroq davrga köçirilganda erta bron çegirmasi bekor qilinadi va farq amaldagi tarif böyiça tölanadi.`,
      "Bayram kunlari — Özbekistonning rasmiy bayram va dam oliş kunlari hamda 31 dekabrdan 10 yanvargaça (10 yanvar ham) bölgan davr — va bayram takliflari: bekor qiliş muddatidan qat'i nazar va kelinmaganda kiritilgan summaning 100 foizi uşlab qolinadi, taklif şartlarida boşqaça aytilmagan bölsa, köçirilmaydi. Boşqa paketlar böyiça bron köçirilmaydi, bekor qiliş va kelmaslik esa yuqoridagi umumiy qoidalar böyiça.",
      "Kelmaslik: kiriş kuni soat 18:00 gaça kelmasangiz va ma'muriyat bilan boğlanmasangiz, bron bekor qilinadi. 2 va undan köp keçalik bronda 18:00 gaça keç kelişingizni aytsangiz va administrator buni tasdiqlasa, uyça sizni ertasi kuni soat 12:00 gaça kutadi.",
      "Bekor qiliş va sanani köçiriş — faqat yozma ravişda: Telegram @chimgandarbaza, WhatsApp +998 70 176 00 11 yoki saytdagi forma orqali; telefon orqali qabul qilinmaydi. Xabarlar keça-kunduz qabul qilinadi, muddat yuborilgan paytdan hisoblanadi — yuborilganini tasdiqlovçi dalilni saqlang. Ular iş kunlari 09:00 dan 17:00 gaça körib çiqiladi.",
      "Pulni qaytariş uçun ariza şaxsan Toşkentdagi ofisga topşiriladi: Moştabib köçasi, 7, duşanba–juma 09:00 dan 17:00 gaça; boşqa şahar va mamlakatlardan kelgan mehmonlarga masofadan topşiriş tartibini sörov böyiça aytamiz. Ariza 15 kalendar kungaça körib çiqiladi, pul siz qanday tölagan bölsangiz, şu usulda 15 bank kuni içida qaytariladi.",
    ],
    refundSteps: [
      { when: `Kirişdan ${days} kun va undan oldin`, what: "Kiritilgan summa töliq qaytariladi" },
      { when: `${days} kundan kam, lekin kamida ${hours} soat oldin`, what: `Kiritilgan summaning ${hold} foizi uşlab qolinadi` },
      { when: `${hours} soatdan kam qolganda yoki kelinmaganda`, what: "Kiritilgan summaning 100 foizi uşlab qolinadi" },
      {
        when: `Erta bron (kirişdan ${early} kun va undan oldin qilingan)`,
        what: `Bepul bekor qiliş yöq, kiritilgan summaning 100 foizi uşlab qolinadi; kamida ${days} kun oldin yozsangiz, sanani köçiriş mumkin`,
      },
      {
        when: "Bayram kunlari (Özbekistonning rasmiy bayramlari va 31 dekabrdan 10 yanvargaça bölgan davr) va bayram takliflari",
        what: "Muddatidan qat'i nazar qaytarilmaydi va köçirilmaydi",
      },
    ],
    refundWritten:
      "Bekor qiliş yoki sanani köçiriş — faqat yozma ravişda: Telegram, WhatsApp yoki saytdagi forma orqali. Pulni qaytariş uçun ariza şaxsan Toşkentdagi ofisga topşiriladi; boşqa şahar va mamlakatlardan kelgan mehmonlarga masofadan topşiriş tartibini sörov böyiça aytamiz.",
    refundMore: "Bekor qilişning barça şartlari",
    refundDone: "Tuşunarli",
    refundClose: "Yopiş",
    refundFullText: "Qaytariş va bekor qiliş siyosatining töliq matni",
    read: "Yuborişdan oldin quyidagilar bilan tanişing:",
    readBooking: "Bron qilişdan oldin quyidagilar bilan tanişing:",
    offer: "ommaviy oferta",
    and: "hamda",
    refund: "qaytariş va bekor qiliş siyosati",
    agree: "Ariza yuboriş orqali siz uşbu şartlarni öqiganingizni va roziligingizni tasdiqlaysiz.",
    agreeBooking: "Bronni rasmiylaştiriş orqali siz uşbu şartlarni öqiganingizni va roziligingizni tasdiqlaysiz.",
    taxTitle: "Turistik yiğim",
    taxLines: (sum: string) => [
      `Çet el fuqarolari va fuqaroligi bölmagan şaxslar — kiriş sanasidagi stavka böyiça bir keça uçun har bir kişidan ${sum} söm. Yiğim yaşaş narxiga kirmaydi, onlayn tölanmaydi va joylaşiş paytida qabulxonada tölanadi.`,
      "Özbekiston fuqarolari va rezidentlari uçun yiğim yaşaş narxiga allaqaçon kiritilgan.",
      "16 yoşgaça bolalar qonun böyiça yiğimdan ozod qilingan.",
    ],
  },
  en: {
    title: "Before you send a request",
    bookingTitle: "Before you book",
    first: "A request through the site is not a booking and not a confirmation of your stay.",
    firstBooking: "A booking is valid only once payment has arrived.",
    contact: "Once it arrives, our staff will contact you to confirm the details and agree on payment.",
    contactBooking: "Once you book, our staff will contact you to confirm the details.",
    bookingLines: [
      "Booking through the site, you pay 100% of the booking cost.",
      `Booking through Telegram or WhatsApp, the prepayment is ${pct}% of the booking cost, extra-guest charges included. It is due within ${prepay.en} of making the booking — we give the exact deadline in the confirmation; by payment link it is never more than 24 hours. The rest is paid at check-in.`,
      "If payment does not arrive in time, the booking is cancelled automatically. While the payment window is open, the cabin is held for you.",
    ],
    lines: [
      `The prepayment is ${pct}% of the booking cost, extra-guest charges included. It is due within ${prepay.en} of making the booking — we give the exact deadline in the confirmation; by payment link it is never more than 24 hours. The rest is paid at check-in.`,
      "A booking is valid only once payment has arrived. If it does not arrive in time, the booking is cancelled automatically; while the payment window is open, the cabin is held for you.",
    ],
    refundTitle: "Cancellation and refunds",
    refundIntro: `Deadlines count from ${checkIn} on the arrival day. Deductions are a share of the amount you paid.`,
    refundLines: [
      `Deadlines count from ${checkIn} on the arrival day. Deductions are a share of the amount paid: for a booking made on the site that is the whole payment (100%); through Telegram or WhatsApp, the ${pct}% prepayment.`,
      `Cancel at least ${days} days before arrival — the amount paid is refunded in full or, if you prefer, moved to other dates. The rule is the same for every day of the week, Friday-to-Saturday and Saturday-to-Sunday nights included.`,
      `Less than ${days} days but at least ${hours} hours before arrival — ${hold}% of the amount paid is kept and the rest is refunded. A date change is not guaranteed: it is possible by agreement if a cabin is free, at the new dates' rate with any difference paid; the amount kept may then be held as an internal voucher.`,
      `Less than ${hours} hours before arrival, or a no-show — 100% of the amount paid is kept. A date change is possible on the same terms, by agreement.`,
      `Early booking — a booking made ${early} or more days before arrival: there is no free cancellation, and 100% of the amount paid is kept whenever you cancel or if you do not show up. You can only move the dates, later or earlier, by writing to us at least ${days} days before arrival. Moving to an earlier period cancels the early-booking discount, and the difference is paid at the current rate.`,
      "Holidays — official public holidays and days off in Uzbekistan and the period from 31 December to 10 January inclusive — and holiday offers: 100% of the amount paid is kept whenever you cancel or if you do not show up, and the dates cannot be moved unless the offer's own terms say otherwise. Other packages cannot be moved to new dates; their cancellations and no-shows follow the general rules above.",
      "No-show: if you have not checked in or contacted the front desk by 18:00 on the arrival day, the booking is cancelled. For bookings of 2 nights or more, if you warned us of a late arrival before 18:00 and the front desk confirmed it, the cabin is held until 12:00 the next day.",
      "Cancellations and date changes are accepted in writing only — Telegram @chimgandarbaza, WhatsApp +998 70 176 00 11 or the form on the site; not by phone. Messages are accepted around the clock and the deadline counts from when you send yours, so keep proof of sending. They are handled Mon–Fri, 09:00–17:00.",
      "Refund applications are made in person at our office in Tashkent: 7 Moshtabib Street, Mon–Fri 09:00–17:00; guests from other cities and countries can ask us how to apply remotely. An application is reviewed within 15 calendar days, and the money goes back the same way you paid within 15 banking days.",
    ],
    refundSteps: [
      { when: `${days}+ days before arrival`, what: "The amount paid is refunded in full" },
      { when: `Less than ${days} days but at least ${hours} hours before`, what: `${hold}% of the amount paid is kept` },
      { when: `Less than ${hours} hours before, or a no-show`, what: "100% of the amount paid is kept" },
      {
        when: `Early booking (made ${early}+ days before arrival)`,
        what: `No free cancellation, 100% of the amount paid is kept; dates can be moved if you write at least ${days} days ahead`,
      },
      {
        when: "Holidays (official public holidays of Uzbekistan and 31 December – 10 January) and holiday offers",
        what: "No refund and no date change, whenever you cancel",
      },
    ],
    refundWritten:
      "Cancellations and date changes are accepted in writing only — Telegram, WhatsApp or the form on the site. Refund applications are made in person at our office in Tashkent; guests from other cities and countries can ask us how to apply remotely.",
    refundMore: "All cancellation terms",
    refundDone: "Got it",
    refundClose: "Close",
    refundFullText: "Full refund and cancellation policy",
    read: "Before sending, please read the",
    readBooking: "Before booking, please read the",
    offer: "public offer",
    and: "and the",
    refund: "refund and cancellation policy",
    agree: "By sending a request you confirm that you have read these terms and agree to them.",
    agreeBooking: "By making a booking you confirm that you have read these terms and agree to them.",
    taxTitle: "Tourist levy",
    taxLines: (sum: string) => [
      `Foreign nationals and stateless persons — ${sum} UZS per person per night, at the rate in force on the arrival date. The levy is not part of the room rate, is not paid online and is collected at reception on check-in.`,
      "For citizens and residents of Uzbekistan the levy is already included in the room rate.",
      "Children under 16 are exempt by law.",
    ],
  },
} as const;
