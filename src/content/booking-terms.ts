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
 * Числа — из pricing.ts, тех же констант, что стоят за юридическими
 * страницами: Публичная оферта ред. № 4 от 05.12.2026, пп. 3.5–3.9
 * (предоплата 50 % за проживание, срок от 1 до 24 часов, домик всё это время
 * удерживается, остаток — при заселении), 6.2 (сообщения круглосуточно, срок —
 * от отправки), 6.4 (лестница отмены, раннее бронирование, праздники),
 * 6.7 (неявка), 6.14–6.16 (заявление на возврат — лично в офисе).
 *
 * request — под формой заявки: заявка бронью не является вовсе.
 * booking — на странице бронирования: движок бронь оформляет, но действительна
 * она всё равно только после оплаты. Писать там «это не бронирование» было бы
 * неправдой.
 *
 * 04.12.2026, Роман (CMO/CEO): «зона отмены и возврата — много текста;
 * сделать плашку с общими значениями, а при тыке — всплывающее окно, где прям
 * всё указано». С тех пор на странице видна плашка (refundSteps +
 * refundExceptions + refundWritten), а refundLines целиком — в окне
 * «Все условия отмены». refundLines не сокращать: их дословно пересказывают
 * ИИ-консьерж (venue-facts.ts) и FAQ, и они сверены с офертой.
 *
 * Ред. № 4 убрала ступень «5 суток – 48 часов» и особый порядок для ночи
 * Сб→Вс (п. 6.4 прямо называет её общим правилом), а раннее бронирование —
 * бронь, оформленную за 15+ дней до заезда, — сделала невозвратной. Поэтому
 * плашка — не «три срока до заезда», а три случая: обычная бронь за 5 суток,
 * раннее бронирование и всё, что позже 5 суток.
 */
const days = accommodationCancellation.fullRefundDays;
const early = accommodationCancellation.earlyBookingDays;
const pct = Math.round(stayRules.prepayShare * 100);
const checkIn = stayRules.checkIn;
const prepay = stayRules.prepayWithin;

export const bookingTermsCopy = {
  ru: {
    title: "Важно перед отправкой заявки",
    bookingTitle: "Важно перед бронированием",
    first: "Заявка через сайт — не бронирование и не подтверждение размещения.",
    firstBooking: "Бронирование через сайт действительно только после поступления предоплаты.",
    contact: "После заявки с вами свяжется наш сотрудник: уточнит детали и согласует способ оплаты.",
    contactBooking: "После бронирования с вами свяжется наш сотрудник: уточнит детали и согласует способ оплаты.",
    lines: [
      `Предоплата за проживание — ${pct} % стоимости, вносится в срок ${prepay.ru} с момента оформления брони: точный срок сообщат в подтверждении, по платёжной ссылке — не больше 24 часов. Если оплата не поступила в срок, бронь аннулируется автоматически.`,
      "Бронь считается подтверждённой только после оплаты и подтверждения от сотрудника.",
      "Пока идёт срок на оплату, домик удерживается за вами. Остаток стоимости проживания оплачивается при заселении.",
    ],
    refundTitle: "Отмена и возврат",
    refundLines: [
      `Отмена не позднее чем за ${days} суток до заезда (отсчёт от ${checkIn} дня заезда) — предоплата возвращается полностью либо, по вашему выбору, переносится на другие даты. Правило одно для всех дней недели, включая ночи с пятницы на субботу и с субботы на воскресенье.`,
      `Менее чем за ${days} суток до заезда или неявка — предоплата (${pct} % стоимости проживания) не возвращается. Перенос не гарантируется: возможен по согласованию, если есть свободные домики, по тарифу новых дат с доплатой при необходимости; предоплату тогда могут сохранить внутренним ваучером.`,
      `Раннее бронирование — бронь, оформленная за ${early} и более дней до заезда: предоплата не возвращается при любом сроке отмены и при неявке. Можно только перенести даты, на более позднюю или более раннюю, если написать не позднее чем за ${days} суток до заезда. При переносе на более ранний период скидка за раннее бронирование отменяется, разница доплачивается по действующему тарифу.`,
      // Оферта ред. № 4, п. 6.4, четвёртый абзац.
      "Ночи, приходящиеся на официальные праздничные дни, и бронь по праздничным предложениям: предоплата не возвращается при любом сроке отмены и при неявке, перенос не производится, если условия предложения прямо не говорят иное. Бронь по иным пакетам не переносится, а отмена и неявка по ней — по общим правилам выше.",
      `Неявка: если вы не заехали и не связались с администрацией до 18:00 дня заезда, бронь аннулируется. При брони на 2 ночи и более, если вы до 18:00 предупредили о позднем заезде и администратор это подтвердил, домик ждёт вас до 12:00 следующего дня.`,
      "Отмена и перенос дат — только письменно: в Telegram @chimgandarbaza, WhatsApp +998 70 176 00 11 или через форму на сайте; по телефону не принимаются. Сообщения принимаются круглосуточно, срок считается от момента отправки — сохраните подтверждение. Рассматривают их в будни с 09:00 до 17:00.",
      "Заявление на возврат подаётся лично в офисе в Ташкенте: улица Моштабиб, 7, пн–пт с 09:00 до 17:00; из других городов и стран порядок дистанционной подачи сообщат по запросу. Заявление рассматривают до 15 календарных дней, деньги возвращаются тем же способом, которым вы платили, в течение 15 банковских дней.",
    ],
    // Плашка: три случая — сводка первых трёх refundLines.
    refundSteps: [
      { when: `Бронь оформлена менее чем за ${early} дней до заезда, отмена — за ${days} суток и раньше`, what: "Предоплата возвращается полностью" },
      { when: `Раннее бронирование — оформлено за ${early} дней до заезда и раньше`, what: `Не возвращается; даты можно перенести, если написать за ${days} суток` },
      { when: `Менее ${days} суток до заезда или неявка`, what: "Предоплата не возвращается" },
    ],
    refundExceptions:
      "Без возврата и без переноса при любом сроке: ночи на официальные праздники и праздничные предложения.",
    refundWritten:
      "Отменить или перенести даты можно только письменно — в Telegram, WhatsApp или через форму на сайте. Заявление на возврат — лично в офисе в Ташкенте.",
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
    title: "Ariza yuborişdan oldin muhim",
    bookingTitle: "Bron qilişdan oldin muhim",
    first: "Sayt orqali ariza — bu bron ham, joylaştiriş tasdiği ham emas.",
    firstBooking: "Sayt orqali bron faqat oldindan tölov tuşgandan keyin kuçga kiradi.",
    contact: "Arizadan söng xodimimiz siz bilan boğlanadi: tafsilotlarni aniqlaydi va tölov usulini kelişadi.",
    contactBooking: "Bron qilganingizdan söng xodimimiz siz bilan boğlanadi: tafsilotlarni aniqlaydi va tölov usulini kelişadi.",
    lines: [
      `Yaşaş uçun oldindan tölov — narxning ${pct} foizi, bron rasmiylaştirilgandan keyin ${prepay.uz} bölgan muddatda kiritiladi: aniq muddat tasdiqda aytiladi, tölov havolasi orqali — 24 soatdan köp emas. Tölov muddatida tuşmasa, bron avtomatik bekor qilinadi.`,
      "Bron faqat tölovdan va xodim tasdiğidan keyin tasdiqlangan hisoblanadi.",
      "Tölov muddati davomida uyça siz uçun saqlab turiladi. Yaşaş narxining qolgan qismi joylaşiş paytida tölanadi.",
    ],
    refundTitle: "Bekor qiliş va qaytariş",
    refundLines: [
      `Kirişdan kamida ${days} kun oldin bekor qilinsa (kiriş kuni soat ${checkIn} dan hisoblanadi) — oldindan tölov töliq qaytariladi yoki xohişingizga köra boşqa sanalarga köçiriladi. Qoida haftaning barça kunlari uçun bir xil, jumadan şanbaga va şanbadan yakşanbaga ötar keçalar ham şunga kiradi.`,
      `Kirişga ${days} kundan kam qolganda yoki kelinmaganda — oldindan tölov (yaşaş narxining ${pct} foizi) qaytarilmaydi. Köçiriş kafolatlanmaydi: böş uyça bölsa, kelişuv böyiça, yangi sanalar tarifi böyiça va kerak bölsa qöşimça tölov bilan mumkin; bunda oldindan tölov içki vauçer sifatida saqlanişi mumkin.`,
      `Erta bron — kirişdan ${early} va undan köp kun oldin rasmiylaştirilgan bron: bekor qiliş muddatidan qat'i nazar va kelinmaganda oldindan tölov qaytarilmaydi. Faqat sanani keçroq yoki ertaroq sanaga köçiriş mumkin — kirişdan kamida ${days} kun oldin yozsangiz. Ertaroq davrga köçirilganda erta bron çegirmasi bekor qilinadi va farq amaldagi tarif böyiça tölanadi.`,
      "Rasmiy bayram kunlariga töğri keladigan keçalar va bayram takliflari böyiça bron: bekor qiliş muddatidan qat'i nazar va kelinmaganda oldindan tölov qaytarilmaydi, taklif şartlarida boşqaça aytilmagan bölsa, köçirilmaydi. Boşqa paketlar böyiça bron köçirilmaydi, bekor qiliş va kelmaslik esa yuqoridagi umumiy qoidalar böyiça.",
      "Kelmaslik: kiriş kuni soat 18:00 gaça kelmasangiz va ma'muriyat bilan boğlanmasangiz, bron bekor qilinadi. 2 va undan köp keçalik bronda 18:00 gaça keç kelişingizni aytsangiz va administrator buni tasdiqlasa, uyça sizni ertasi kuni soat 12:00 gaça kutadi.",
      "Bekor qiliş va sanani köçiriş — faqat yozma ravişda: Telegram @chimgandarbaza, WhatsApp +998 70 176 00 11 yoki saytdagi forma orqali; telefon orqali qabul qilinmaydi. Xabarlar keça-kunduz qabul qilinadi, muddat yuborilgan paytdan hisoblanadi — yuborilganini tasdiqlovçi dalilni saqlang. Ular iş kunlari 09:00 dan 17:00 gaça körib çiqiladi.",
      "Pulni qaytariş uçun ariza şaxsan Toşkentdagi ofisga topşiriladi: Moştabib köçasi, 7, duşanba–juma 09:00 dan 17:00 gaça; boşqa şahar va mamlakatlardan masofadan topşiriş tartibi sörov böyiça aytiladi. Ariza 15 kalendar kungaça körib çiqiladi, pul siz qanday tölagan bölsangiz, şu usulda 15 bank kuni içida qaytariladi.",
    ],
    refundSteps: [
      { when: `Bron kirişdan ${early} kundan kam oldin qilingan, bekor qiliş — kamida ${days} kun oldin`, what: "Oldindan tölov töliq qaytariladi" },
      { when: `Erta bron — kirişdan ${early} va undan köp kun oldin qilingan`, what: `Qaytarilmaydi; kamida ${days} kun oldin yozsangiz, sanani köçiriş mumkin` },
      { when: `Kirişga ${days} kundan kam qolganda yoki kelinmaganda`, what: "Oldindan tölov qaytarilmaydi" },
    ],
    refundExceptions:
      "Muddatidan qat'i nazar qaytarilmaydi va köçirilmaydi: rasmiy bayram kunlaridagi keçalar va bayram takliflari.",
    refundWritten:
      "Bekor qiliş va sanani köçiriş — faqat yozma ravişda: Telegram, WhatsApp yoki saytdagi forma orqali. Pulni qaytariş uçun ariza — şaxsan Toşkentdagi ofisda.",
    refundMore: "Bekor qilişning barça şartlari",
    refundDone: "Tuşunarli",
    refundClose: "Yopiş",
    refundFullText: "Bekor qiliş va qaytariş qoidalarining töliq matni",
    read: "Yuborişdan oldin quyidagilar bilan tanişing:",
    readBooking: "Bron qilişdan oldin quyidagilar bilan tanişing:",
    offer: "ommaviy oferta",
    and: "hamda",
    refund: "bekor qiliş va qaytariş qoidalari",
    agree: "Ariza yuboriş orqali siz uşbu şartlarni öqiganingizni va roziligingizni tasdiqlaysiz.",
    agreeBooking: "Bronni rasmiylaştiriş orqali siz uşbu şartlarni öqiganingizni va roziligingizni tasdiqlaysiz.",
  },
  en: {
    title: "Before you send a request",
    bookingTitle: "Before you book",
    first: "A request through the site is not a booking and not a confirmation of your stay.",
    firstBooking: "A booking through the site becomes valid only once the prepayment arrives.",
    contact: "Once it arrives, our staff will contact you to confirm the details and agree on payment.",
    contactBooking: "Once you book, our staff will contact you to confirm the details and agree on payment.",
    lines: [
      `The prepayment for a stay is ${pct}% of its cost, due within ${prepay.en} of making the booking: the exact deadline is given in the confirmation, and by payment link it is never more than 24 hours. If it does not arrive in time, the booking is cancelled automatically.`,
      "A booking is confirmed only after payment and confirmation from our staff.",
      "While the payment window is open, the cabin is held for you. The rest of the stay is paid at check-in.",
    ],
    refundTitle: "Cancellation and refunds",
    refundLines: [
      `Cancel at least ${days} days before arrival (counted from ${checkIn} on the arrival day) — the prepayment is refunded in full or, if you prefer, moved to other dates. The rule is the same for every day of the week, Friday-to-Saturday and Saturday-to-Sunday nights included.`,
      `Less than ${days} days before arrival, or a no-show — the prepayment (${pct}% of the stay) is not refunded. A date change is not guaranteed: it is possible by agreement if a cabin is free, at the new dates' rate with any difference paid; the prepayment may then be kept as an internal voucher.`,
      `Early booking — a booking made ${early} or more days before arrival: the prepayment is not refunded whenever you cancel or if you do not show up. You can only move the dates, later or earlier, by writing to us at least ${days} days before arrival. Moving to an earlier period cancels the early-booking discount, and the difference is paid at the current rate.`,
      "Nights falling on official public holidays and holiday offers: the prepayment is not refunded whenever you cancel or if you do not show up, and the dates cannot be moved unless the offer's own terms say otherwise. Other packages cannot be moved to new dates; their cancellations and no-shows follow the general rules above.",
      "No-show: if you have not checked in or contacted the front desk by 18:00 on the arrival day, the booking is cancelled. For bookings of 2 nights or more, if you warned us of a late arrival before 18:00 and the front desk confirmed it, the cabin is held until 12:00 the next day.",
      "Cancellations and date changes are accepted in writing only — Telegram @chimgandarbaza, WhatsApp +998 70 176 00 11 or the form on the site; not by phone. Messages are accepted around the clock and the deadline counts from when you send yours, so keep proof of sending. They are handled Mon–Fri, 09:00–17:00.",
      "Refund applications are made in person at our office in Tashkent: 7 Moshtabib Street, Mon–Fri 09:00–17:00; guests from other cities and countries can ask how to apply remotely. An application is reviewed within 15 calendar days, and the money goes back the same way you paid within 15 banking days.",
    ],
    refundSteps: [
      { when: `Booked less than ${early} days ahead, cancelled ${days}+ days before arrival`, what: "The prepayment is refunded in full" },
      { when: `Early booking — made ${early}+ days before arrival`, what: `Not refunded; dates can be moved if you write ${days}+ days ahead` },
      { when: `Less than ${days} days before arrival, or a no-show`, what: "The prepayment is not refunded" },
    ],
    refundExceptions:
      "Non-refundable and not transferable whenever you cancel: nights on official public holidays and holiday offers.",
    refundWritten:
      "Cancellations and date changes are accepted in writing only: Telegram, WhatsApp or the form on the site. Refund applications are made in person at our office in Tashkent.",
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
