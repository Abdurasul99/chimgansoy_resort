import { contacts } from "@/content/contacts";
import { stayRules } from "@/content/pricing";
import { head, put } from "@/lib/blob-store";
import { storeConfigured } from "@/lib/requests-store";
import { cancelTermsLine, sum, type BookingMeta, type BookingOption } from "@/lib/stay-quote";
import { todayTashkent } from "@/lib/promo-nights";
import { toOldUzbek } from "@/lib/uz-alphabet";

/**
 * Заявка на бронь из Telegram-бота @ChimganDarbazaChatBot.
 *
 * Владелец, 09.12.2026: «бот должен взять заявку и передать в основной
 * бизнес-аккаунт: такой-то человек бронирует, просим подтвердить бронь на
 * такую-то сумму, вот его данные — позвоним ему». Гость даёт согласие на
 * обработку персональных данных, затем ФИО, телефон и почту.
 *
 * Анкету ведёт КОД, а не ИИ: имя, телефон и почта гостя не уходят в Groq, не
 * попадают в историю разговора и в журнал «Q … | A …». Сумма — из расчёта,
 * который гость только что видел (stay-quote, BookingMeta), а не со слов
 * модели.
 *
 * Здесь — тексты, проверка ответов гостя и сообщение администратору. Состояние
 * анкеты и отправка — в assistant-bot.ts.
 */

export type Lang = "ru" | "uz" | "en";
export type BookingStep = "room" | "consent" | "name" | "phone" | "email" | "confirm";

export type BookingDraft = {
  step: BookingStep;
  meta: BookingMeta;
  option?: BookingOption;
  name?: string;
  phone?: string;
  /** "" — гость сказал, что почты нет. */
  email?: string;
  consentAt?: string;
  /**
   * Комментарий гостя администратору — время приезда, пожелания, «пока
   * думаем» (Роман, 16.12.2026: «данные или комментарии о готовности оставить
   * заявку»). Пишется на последнем шаге одним сообщением.
   */
  comment?: string;
  /** Даты и состав уже показаны гостю в начале анкеты. */
  introShown?: boolean;
  at: number;
};

const SITE = "https://chimgandarbaza.uz";

const ROOM: Record<BookingOption["slug"], Record<Lang, string>> = {
  glamping: { ru: "Глэмпинг A-frame", uz: "Glemping A-frame", en: "A-frame glamping" },
  cottage: { ru: "Шале", uz: "Şale", en: "Chalet" },
  yurt: { ru: "Юрта", uz: "Yurta", en: "Yurt" },
};

const PACKAGE: Record<Lang, string> = { ru: "Новогодний пакет", uz: "Yangi yil paketi", en: "New Year package" };
const CURRENCY: Record<Lang, string> = { ru: "сум", uz: "söm", en: "UZS" };
const ABOUT: Record<Lang, string> = { ru: "около ", uz: "taxminan ", en: "about " };

/** «2 шале», «2 глэмпинга A-frame», «2 юрты» — несколько домиков одного типа (компания не помещается в один). */
const SEVERAL: Record<BookingOption["slug"], Record<Lang, (n: number) => string>> = {
  glamping: {
    ru: (n) => `${n} ${n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? "глэмпинга" : "глэмпингов"} A-frame`,
    uz: (n) => `${n} ta glemping A-frame`,
    en: (n) => `${n} A-frame glampings`,
  },
  cottage: { ru: (n) => `${n} шале`, uz: (n) => `${n} ta şale`, en: (n) => `${n} chalets` },
  yurt: {
    ru: (n) => `${n} ${n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? "юрты" : "юрт"}`,
    uz: (n) => `${n} ta yurta`,
    en: (n) => `${n} yurts`,
  },
};

export function roomLabel(o: BookingOption, lang: Lang): string {
  const what = o.houses > 1 ? SEVERAL[o.slug][lang](o.houses) : ROOM[o.slug][lang];
  return o.package ? `${PACKAGE[lang]} — ${what.charAt(0).toLowerCase()}${what.slice(1)}` : what;
}

export function amountText(o: BookingOption, lang: Lang): string {
  return `${o.approx ? ABOUT[lang] : ""}${sum(o.amount)} ${CURRENCY[lang]}`;
}

function ddmmyyyy(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y}`;
}

function nightsText(n: number, lang: Lang): string {
  if (lang === "uz") return `${n} keça`;
  if (lang === "en") return `${n} night${n === 1 ? "" : "s"}`;
  const mod10 = n % 10;
  const mod100 = n % 100;
  const word = mod10 === 1 && mod100 !== 11 ? "ночь" : mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14) ? "ночи" : "ночей";
  return `${n} ${word}`;
}

export function datesText(meta: BookingMeta, lang: Lang): string {
  return `${ddmmyyyy(meta.checkin)} → ${ddmmyyyy(meta.checkout)}, ${nightsText(meta.nights, lang)}`;
}

export function guestsText(meta: BookingMeta, lang: Lang): string {
  const kids = meta.kids.length;
  if (lang === "uz") return `${meta.adults} katta${kids ? `, ${kids} bola (${meta.kids.join(", ")} yoş)` : ""}`;
  if (lang === "en") return `${meta.adults} adult${meta.adults === 1 ? "" : "s"}${kids ? `, ${kids} child${kids === 1 ? "" : "ren"} (${meta.kids.join(", ")} y.o.)` : ""}`;
  return meta.guestsRu;
}

// ── тексты ────────────────────────────────────────────────────────────────────

const PCT = Math.round(stayRules.prepayShare * 100);
const PRIVACY = (lang: Lang) => `${SITE}/${lang}/legal/privacy-policy`;
const OFFER = (lang: Lang) => `${SITE}/${lang}/legal/public-offer`;

export const BOOKING_COPY = {
  ru: {
    // Под ним — кнопки «Оставить заявку» / «Не сейчас» (владелец, 12.12.2026); «да» словами тоже работает.
    offer: "📝 Оставить заявку на бронь? Администратор свяжется с вами и подтвердит бронь и оплату.",
    offerYes: "✅ Оставить заявку",
    offerNo: "Не сейчас",
    offerDeclined: "Хорошо. Надумаете — напишите «хочу забронировать».",
    offerStale: "Расчёт устарел — напишите даты и сколько вас, посчитаю заново.",
    chooseRoom: "Какой домик бронируем? 👇",
    // Первая строка анкеты: гость сразу видит, на что заявка (прогон 16.12.2026 —
    // люди непоследовательны: спросили про другие даты, а «да» — на старый расчёт).
    forDates: (dates: string, guests: string) => `Заявка: 📅 ${dates} · 👥 ${guests}`,
    // Расчёт был на «2 взрослых по умолчанию», а гость не сказал, сколько их (Роман,
    // 16.12.2026: даты и число гостей — главное для менеджера).
    askParty: "Сколько вас будет — взрослых и детей (возраст детей)? Посчитаю на ваш состав и приму заявку на бронь.",
    backToForm: "Продолжим заявку 👇",
    commentLabel: "💬 Комментарий:",
    commentHint: "Можно добавить комментарий для администратора — время приезда, пожелания — одним сообщением.",
    consent: () =>
      "Для этого мне нужны ваши ФИО, email и номер телефона.\n\nНажимая «Согласен», вы даёте согласие на обработку персональных данных по Политике конфиденциальности и принимаете условия Публичной оферты. Хотите прочитать документы — напишите «документы», пришлю ссылки.",
    legalIntro: "Документы курорта:",
    payment: (label: string, amount: string, prepay: string) =>
      `💳 Оплата: ${label} — ${amount}. Предоплата ${PCT}% — ${prepay} — вносится в течение ${stayRules.prepayWithin.ru} с момента оформления брони (точный срок назовёт администратор), остаток — при заселении. Бронь действительна только после оплаты.`,
    paymentPackage: (label: string, amount: string) =>
      `💳 Оплата: ${label} — ${amount}. Пакет без возврата и переноса; как и когда оплатить, администратор скажет при подтверждении. Бронь действительна только после оплаты.`,
    agree: "✅ Согласен",
    cancelBtn: "✖️ Отмена",
    name: "Напишите, пожалуйста, ФИО — как в паспорте.",
    phone: "Ваш номер телефона? Нажмите «📱 Отправить номер» ниже или напишите, например: +998 90 123 45 67.",
    shareContact: "📱 Отправить номер",
    email: "Ваша электронная почта? Если почты нет — напишите «нет».",
    check: "Проверьте заявку:",
    correct: "Всё верно?",
    send: "✅ Отправить заявку",
    edit: "✏️ Исправить",
    noEmail: "нет",
    sent: (phone: string) =>
      `✅ Заявка отправлена! Администратор позвонит вам на ${phone}, подтвердит бронь и расскажет, как оплатить. Бронь действительна только после оплаты.`,
    failed: `Не получилось отправить заявку 🙏 Напишите администратору — кнопка ниже — или позвоните: ${contacts.phone.replace(/[^\d+]/g, "")}`,
    cancelled: "Хорошо, заявку не отправляю 😊 Если передумаете — напишите «хочу забронировать».",
    badName: "Пожалуйста, напишите фамилию и имя буквами — например: Каримов Азиз. Чтобы выйти из заявки, напишите «отмена».",
    badPhone: "Не похоже на номер телефона 🙏 Напишите, например: +998 90 123 45 67 — или нажмите «📱 Отправить номер».",
    badEmail: "Не похоже на почту 🙏 Напишите, например: name@mail.ru — или «нет», если почты нет.",
    finishFirst: "Давайте сначала закончим заявку 🙂",
    bookHint: "Чтобы забронировать, напишите даты заезда и выезда и сколько вас (если с детьми — их возраст): посчитаю цену и приму заявку на бронь 😊",
  },
  uz: {
    offer: "📝 Bronga ariza qoldirasizmi? Administrator siz bilan boğlanib, bron va tölovni tasdiqlaydi.",
    offerYes: "✅ Ariza qoldiriş",
    offerNo: "Hozir emas",
    offerDeclined: "Yaxşi. Qaror qilsangiz — «bron qilmoqçiman» deb yozing.",
    offerStale: "Hisob eskirgan — sanalarni va neça kişi ekaningizni yozing, qaytadan hisoblayman.",
    chooseRoom: "Qaysi uyçani bron qilamiz? 👇",
    forDates: (dates: string, guests: string) => `Ariza: 📅 ${dates} · 👥 ${guests}`,
    askParty: "Neça kişi bölasiz — kattalar va bolalar (bolalarning yoşi)? Tarkibingizga hisoblab, bronga arizani qabul qilaman.",
    backToForm: "Arizani davom ettiramiz 👇",
    commentLabel: "💬 Izoh:",
    commentHint: "Administratorga izoh qoldiriş mumkin — keliş vaqti, istaklar — bitta xabar bilan.",
    consent: () =>
      "Buning uçun F.I.Ş., email va telefon raqamingiz kerak.\n\n«Roziman» tugmasini bosib, siz Maxfiylik siyosati böyiça şaxsiy ma'lumotlaringizni qayta işlaşga rozilik berasiz va Ommaviy oferta şartlarini qabul qilasiz. Hujjatlarni öqimoqçi bölsangiz — «hujjatlar» deb yozing, havolalarni yuboraman.",
    legalIntro: "Kurort hujjatlari:",
    payment: (label: string, amount: string, prepay: string) =>
      `💳 Tölov: ${label} — ${amount}. Oldindan tölov ${PCT}% — ${prepay} — bron rasmiylaştirilgandan keyin ${stayRules.prepayWithin.uz} kiritiladi (aniq muddatni administrator aytadi), qolgani — kiriş paytida. Bron faqat tölovdan keyin haqiqiy böladi.`,
    paymentPackage: (label: string, amount: string) =>
      `💳 Tölov: ${label} — ${amount}. Paket qaytarilmaydi va köçirilmaydi; qanday va qaçon tölaşni administrator tasdiqlaşda aytadi. Bron faqat tölovdan keyin haqiqiy böladi.`,
    agree: "✅ Roziman",
    cancelBtn: "✖️ Bekor qiliş",
    name: "Iltimos, F.I.Ş.ni yozing — pasportdagidek.",
    phone: "Telefon raqamingiz? Quyidagi «📱 Raqamni yuboriş» tugmasini bosing yoki yozing, masalan: +998 90 123 45 67.",
    shareContact: "📱 Raqamni yuboriş",
    email: "Elektron poçtangiz? Poçta bölmasa — «yöq» deb yozing.",
    check: "Arizani tekşiring:",
    correct: "Hammasi töğrimi?",
    send: "✅ Arizani yuboriş",
    edit: "✏️ Tuzatiş",
    noEmail: "yöq",
    sent: (phone: string) =>
      `✅ Ariza yuborildi! Administrator ${phone} raqamiga qönğiroq qilib, bronni tasdiqlaydi va tölov haqida aytadi. Bron faqat tölovdan keyin haqiqiy böladi.`,
    failed: `Arizani yuborib bölmadi 🙏 Administratorga yozing — quyidagi tugma — yoki qönğiroq qiling: ${contacts.phone.replace(/[^\d+]/g, "")}`,
    cancelled: "Yaxşi, ariza yuborilmadi 😊 Fikringiz özgarsa — «bron qilmoqçiman» deb yozing.",
    badName: "Iltimos, familiya va ismni harflar bilan yozing — masalan: Karimov Aziz. Arizadan çiqiş uçun «bekor» deb yozing.",
    badPhone: "Bu telefon raqamiga öxşamayapti 🙏 Masalan: +998 90 123 45 67 — yoki «📱 Raqamni yuboriş» tugmasini bosing.",
    badEmail: "Bu elektron poçtaga öxşamayapti 🙏 Masalan: name@mail.uz — yoki poçta bölmasa «yöq» deb yozing.",
    finishFirst: "Avval arizani tugataylik 🙂",
    bookHint: "Bron qiliş uçun kiriş va çiqiş sanalarini hamda neça kişi ekaningizni yozing (bolalar bölsa — yoşini): narxini hisoblab, bronga arizangizni qabul qilaman 😊",
  },
  en: {
    offer: "📝 Leave a booking request? Our administrator will contact you to confirm the booking and payment.",
    offerYes: "✅ Leave a request",
    offerNo: "Not now",
    offerDeclined: "Okay. If you decide — write “I want to book”.",
    offerStale: "That quote is out of date — send your dates and how many of you, and I'll recalculate.",
    chooseRoom: "Which cabin shall we book? 👇",
    forDates: (dates: string, guests: string) => `Request: 📅 ${dates} · 👥 ${guests}`,
    askParty: "How many of you will there be — adults and children (children's ages)? I'll price it for your group and take your booking request.",
    backToForm: "Let's continue with the request 👇",
    commentLabel: "💬 Comment:",
    commentHint: "You can add a comment for the administrator — arrival time, wishes — in one message.",
    consent: () =>
      "For this I'll need your full name, email and phone number.\n\nBy tapping “I agree” you consent to the processing of your personal data under our Privacy Policy and accept the terms of the Public Offer. Want to read the documents? Write “documents” and I'll send the links.",
    legalIntro: "The resort's documents:",
    payment: (label: string, amount: string, prepay: string) =>
      `💳 Payment: ${label} — ${amount}. A ${PCT}% prepayment — ${prepay} — is due within ${stayRules.prepayWithin.en} of booking (the administrator will give the exact deadline); the rest is paid at check-in. The booking is valid only after payment.`,
    paymentPackage: (label: string, amount: string) =>
      `💳 Payment: ${label} — ${amount}. The package is non-refundable and cannot be moved; the administrator will tell you how and when to pay when confirming. The booking is valid only after payment.`,
    agree: "✅ I agree",
    cancelBtn: "✖️ Cancel",
    name: "Please send your full name, as in your passport.",
    phone: "Your phone number? Tap “📱 Share my number” below or type it, e.g. +998 90 123 45 67.",
    shareContact: "📱 Share my number",
    email: "Your email? If you don't have one, reply “no”.",
    check: "Please check your request:",
    correct: "Is everything correct?",
    send: "✅ Send request",
    edit: "✏️ Edit",
    noEmail: "no",
    sent: (phone: string) =>
      `✅ Request sent! Our administrator will call you at ${phone} to confirm the booking and explain how to pay. The booking is valid only after payment.`,
    failed: `Sorry, the request didn't go through 🙏 Please message our administrator — button below — or call ${contacts.phone.replace(/[^\d+]/g, "")}`,
    cancelled: "OK, I won't send the request 😊 If you change your mind, write “I want to book”.",
    badName: "Please type your surname and first name in letters — e.g. Karimov Aziz. To leave the request, write “cancel”.",
    badPhone: "That doesn't look like a phone number 🙏 Type it like +998 90 123 45 67 — or tap “📱 Share my number”.",
    badEmail: "That doesn't look like an email 🙏 Type it like name@mail.com — or “no” if you don't have one.",
    finishFirst: "Let's finish the request first 🙂",
    bookHint: "To book, send your check-in and check-out dates and how many of you there are (children — their ages): I'll work out the price and take your booking request 😊",
  },
} as const;

/**
 * Информация об оплате — до того, как гость оставит данные (владелец,
 * 09.12.2026: «должен дать информацию об оплате в этот момент»). Сумма и
 * предоплата — кодом, из того же расчёта, что гость видел в ответе.
 */
export function paymentInfo(o: BookingOption, lang: Lang, meta?: BookingMeta, today = todayTashkent()): string {
  const c = BOOKING_COPY[lang];
  const label = roomLabel(o, lang);
  if (o.package) return c.paymentPackage(label, amountText(o, lang));
  const prepay = amountText({ ...o, amount: Math.round(o.amount * stayRules.prepayShare) }, lang);
  // Условия отмены — тем же расчётом по сроку брони, что в ответе с ценой
  // (Роман, 10.12.2026, п. 2): раннее бронирование, праздники, обычная бронь.
  const terms = meta ? `\n${cancelTermsLine(meta.checkin, meta.checkout, today, lang)}` : "";
  return `${c.payment(label, amountText(o, lang), prepay)}${terms}`;
}

/** Карточка заявки для гостя — на его языке, перед кнопкой «Отправить». */
export function guestSummary(d: BookingDraft, lang: Lang): string {
  const o = d.option!;
  return [
    BOOKING_COPY[lang].check,
    `🏡 ${roomLabel(o, lang)} — ${amountText(o, lang)}`,
    `📅 ${datesText(d.meta, lang)}`,
    `👥 ${guestsText(d.meta, lang)}`,
    `👤 ${d.name}`,
    `📞 ${d.phone}`,
    ...(d.email ? [`✉️ ${d.email}`] : []),
    ...(d.comment ? [`${BOOKING_COPY[lang].commentLabel} ${d.comment}`] : []),
    "",
    BOOKING_COPY[lang].correct,
    ...(d.comment ? [] : ["", BOOKING_COPY[lang].commentHint]),
  ].join("\n");
}

// ── ответы гостя ──────────────────────────────────────────────────────────────

function norm(text: string): string {
  return toOldUzbek(text.toLowerCase().replace(/ё/g, "е").replace(/[‘’ʻ`]/g, "'"))
    .replace(/[^\p{L}\p{N}' ]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** «Согласен», «roziman», «I agree» — и простое «да». */
export function agrees(text: string): boolean {
  return /^(да|ага|согласен|согласна|согласны|конечно|ha|xa|roziman|rozimiz|albatta|yes|agree|i agree|agreed|ok|ок|окей)( (да|согласен|согласна|пожалуйста|iltimos|please))?$/.test(norm(text));
}

/**
 * Ответ на «Хотите, приму заявку на бронь?». Прод 09.12.2026: «да примите
 * заявку» не узнавалось (ждали голое «да»), ушло к ИИ — и тот отправил гостя на
 * сайт. Теперь: короткое сообщение без «?», которое начинается с согласия или
 * говорит о заявке/брони, и без отказа.
 */
export function acceptsBookingOffer(text: string): boolean {
  if (text.includes("?") || text.length > 80) return false;
  const t = norm(text);
  if (/(^| )(нет|неа|не надо|не нужно|не хочу|не сейчас|пока нет|потом|позже|yo'q|yoq|kerak emas|keyin|no|nope|not now|later)( |$)/.test(t)) return false;
  return (
    /^(да|ага|угу|конечно|давайте|давай|хочу|хотим|можно|ок|окей|хорошо|отлично|согласен|согласна|принимайте|примите|прими|оформляйте|оформите|оформи|бронируйте|ha|xa|albatta|mayli|xop|xo'p|qabul qiling|yes|yeah|yep|sure|ok|okay|please|go ahead)( |$)/.test(t) ||
    /(заявк|брон|оформ|bron|ariza|book|request|reserv)/.test(t)
  );
}

/**
 * Согласие посреди фразы: «да, отправляйте», «согласен с условиями», «всё
 * верно» (прогон 16.12.2026 — точное «да» люди пишут редко). Без «?» и без
 * отрицания: «да нет, не надо» — не согласие.
 */
export function agreesLoose(text: string): boolean {
  if (agrees(text)) return true;
  if (text.includes("?") || text.length > 60) return false;
  const t = norm(text);
  if (/(^| )(не|нет|неа|yo'q|yoq|emas|no|not|dont|don't)( |$)/.test(t)) return false;
  return /^(да|ага|угу|конечно|согласен|согласна|согласны|принимаю|подтверждаю|верно|все верно|всё верно|правильно|отправляй|отправляйте|отправить|отправьте|отправь|ок|окей|хорошо|ha|xa|roziman|rozimiz|albatta|to'g'ri|hammasi to'g'ri|yubor|yuboring|yes|yep|yeah|sure|agree|i agree|correct|all correct|send|send it|ok|okay)( |$)/.test(t);
}

/**
 * «Отмена», «стоп», «bekor», «cancel» — выйти из анкеты. С 16.12.2026 и
 * «не сейчас», «потом», «подумаю»: раньше они записывались как ФИО.
 */
export function cancelsBooking(text: string): boolean {
  return /^(отмена|отменить|отмени|стоп|выйти|выход|не надо|передумал|передумала|передумали|не сейчас|потом|позже|подумаю|я подумаю|мы подумаем|подумаем|пока не надо|пока нет|не буду бронировать|не хочу бронировать|bekor|bekor qilish|bekor qiling|to'xtat|kerak emas|keyin|hozir emas|o'ylab ko'raman|cancel|stop|exit|never mind|not now|later|maybe later|no thanks|no thank you)( спасибо| rahmat| thanks| thank you)?$/.test(norm(text));
}

/**
 * Посреди анкеты гость спросил о другом («а завтрак входит?», «можно на
 * 27-е?»): это вопрос консьержу, а не ФИО или телефон. Люди непоследовательны
 * (Роман, 16.12.2026) — раньше бот отвечал «напишите ФИО» и держал анкету
 * 30 минут.
 */
export function offTopic(text: string): boolean {
  if (text.includes("?")) return true;
  return /^(а |а можно|сколько|можно|есть ли|как |где |когда|что |почему|какой|какая|какие|какое|подскажите|скажите|uzr|nima|qanday|qachon|qayerda|necha|qancha|bormi|mumkinmi|how|what|when|where|is there|are there|can i|can we|do you|does)/.test(norm(text) + " ");
}

/**
 * «Хочу забронировать», «бронирую», «оформите», «bron qilmoqchiman», «book
 * it» — гость готов бронировать то, что ему только что посчитали. С датами или
 * числами в сообщении — это новый расчёт, к консьержу.
 */
export function wantsToBook(text: string): boolean {
  if (/\d/.test(text)) return false;
  const t = norm(text);
  if (t.length > 60) return false;
  return (
    /(хочу|хотим|хотел[аи]?|давайте|можно|готов[аы]?)( бы)? (за)?брониров|^(бронирую|бронируем|бронируйте|забронируйте|забронируй|оформите|оформляйте|оформляем|оформить заявку|оставить заявку|оставлю заявку|бронь оформите)/.test(t) ||
    /(примите|принимайте|прими|оформите|оформляйте|оставьте|возьмите|запишите)( пожалуйста)? (мою |нашу |нас |на )?(заявк|брон)|заявк[а-я]* на брон|(хочу|хотим|давайте) (оставить |оформить )?заявк/.test(t) ||
    /bron qil(moqchiman|moqchimiz|ing|amiz|aman|ib bering)|ariza qoldir/.test(t) ||
    /(i|we)('d| would) like to book|(i|we) want to book|^book (it|this|now)|^(let's|lets) book|make a (booking|reservation)/.test(t)
  );
}

const ROOM_WORDS: [BookingOption["slug"], RegExp][] = [
  ["glamping", /(глэмп|глемп|glamp|glemp|a ?frame|а ?фрейм|шалаш)/],
  ["cottage", /(шале|chalet|shale|коттедж|cottage)/],
  ["yurt", /(юрт|yurt|o'tov)/],
];

/**
 * Домик, который гость уже выбрал сам. Владелец, 10.12.2026: «если он
 * подтвердил, что хочет юрту, нельзя переспрашивать, какой домик бронируем».
 * Расчёт Exely всегда приносит все свободные домики, поэтому выбор — по словам
 * гостя: последнее его сообщение, где назван ровно один домик из расчёта.
 * Названо два («юрта или шале?») или домика нет в расчёте — спросим кнопками.
 *
 * texts — сообщения гостя, от последнего к первому.
 */
export function chosenOption(texts: string[], options: BookingOption[]): BookingOption | undefined {
  for (const text of texts) {
    const t = norm(text);
    const named = ROOM_WORDS.filter(([, re]) => re.test(t)).map(([slug]) => slug);
    if (!named.length) continue;
    const hits = named.length === 1 ? options.filter((o) => o.slug === named[0]) : [];
    return hits.length === 1 ? hits[0] : undefined;
  }
  return undefined;
}

/**
 * Модель сама предложила бронь: «Готовы подтвердить бронирование?», «Оформить
 * заявку?» (проверка 10.12.2026). Тогда «да» гостя — тоже согласие на заявку,
 * а не новый вопрос консьержу.
 */
export function offersBooking(reply: string): boolean {
  return reply
    .split(/(?<=[.!?])\s+|\n+/)
    .some(
      (s) =>
        s.includes("?") &&
        /(заявк|заброниру|бронируем|оформ\p{L}*\s+брон|подтверд\p{L}*\s+брон|bron\s*qil|ariza|\bbook\b|booking|reserv)/iu.test(toOldUzbek(s)) &&
        // «Есть вопросы по бронированию?» — «да» на него не согласие на заявку.
        !/(вопрос|savol|question)/iu.test(s),
    );
}

const OFFER_TOPIC =
  /(заявк|заброниру|бронируем|оформ\p{L}*\s+(бронь|брони|бронирование)|подтверд\p{L}*\s+(бронь|брони|бронирование)|bron\s*qil|ariza|\bbook\b|make a (booking|reservation)|(the|your) (booking|reservation)\b|\breserve\b)/iu;
const OFFER_INVITE =
  /(\?|напиши|дайте знать|сообщите|готов|хотите|можем|оформим|примем|продолжим|прямо здесь|прямо тут|(здесь|тут),? в чате|в этом чате|istaysiz|mumkin|yozing|xabar bering|shu (yerda|çatda|chatda)|would you like|shall|let (me|us) know|ready|want to|reply|write|right here|in this chat)/iu;
/** «Сейчас откроется форма для внесения ваших данных» — формы нет, есть вопрос бота. */
const FORM_PROMISE = /(откро\p{L}*\s+форм|форм[аеуы]\s+для\s+(внесени|заполнени|ввода)|forma\s+oçil|form will open)/iu;

/**
 * Под ответом с ценой бот сам пишет «📝 Хотите, приму заявку на бронь?». Своё
 * предложение модели («Готовы оформить бронь? Сейчас откроется форма…», «Если
 * хотите забронировать, напишите…») стояло прямо над ним — гость читал одно и
 * то же дважды (проверка 10.12.2026). Убираем фразы-приглашения без цифр;
 * фразы с суммами и сроками (предоплата, отмена) остаются.
 */
export function dropModelBookingOffer(reply: string): string {
  const keep = (s: string) =>
    !(
      FORM_PROMISE.test(s) ||
      (!/\d/.test(s) && OFFER_TOPIC.test(toOldUzbek(s)) && OFFER_INVITE.test(s) && !/(вопрос|savol|question)/iu.test(s))
    );
  const lines = reply.split("\n").map((line) => {
    if (!line.trim()) return line;
    const kept = line.split(/(?<=[.!?…])\s+/).filter(keep).join(" ");
    return kept.trim() ? kept : null;
  });
  const out = lines
    .filter((l): l is string => l !== null)
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return out || reply;
}

/**
 * Слова, которых в ФИО не бывает. Прогон 16.12.2026: «лучше юрту», «позовите
 * администратора», «спасибо большое» записывались как ФИО — две буквенные части.
 */
const NOT_NAME = new Set(
  (
    "да нет не ни хочу хотим можно лучше давайте давай спасибо потом позже сейчас подумаю ок окей хорошо привет здравствуйте " +
    "сколько когда где как что какой какая какие есть мне нам мы вы ты это и или а ну в на с по за для если " +
    "юрта юрту юрты шале глэмпинг глемпинг домик домика бронь брони бронирование заявка заявку номер телефон почта " +
    "позовите позвоните администратор администратора менеджер оператор человек отправьте отправить согласен верно " +
    "ha yoq rahmat kerak iltimos yes no please thanks thank book booking chalet yurt glamping the and also"
  ).split(" "),
);

/** ФИО: буквы, от двух слов. «Меня зовут …», «ФИО: …» — без вступления. */
export function parseName(text: string): string | null {
  const t = text
    .trim()
    .replace(/\s+/g, " ")
    .replace(/^(меня зовут|моё имя|мое имя|ф\.?\s?и\.?\s?о\.?|я|ismim|mening ismim|my name is|i am|i'm)\s*[:\-—]?\s*/i, "");
  if (t.length < 4 || t.length > 80 || /[\d?@]/.test(t)) return null;
  if (!/^[\p{L}][\p{L}'’ʻ.\- ]+$/u.test(t)) return null;
  const words = t.split(" ").filter(Boolean);
  if (words.some((w) => NOT_NAME.has(w.toLowerCase().replace(/ё/g, "е").replace(/[.]/g, "")))) return null;
  return words.length >= 2 ? t : null;
}

/** Телефон — в виде, который Telegram сделает ссылкой для звонка. «Мой номер …» — без вступления. */
export function parsePhone(text: string): string | null {
  const t = text
    .trim()
    .replace(/^((мой|наш)\s+)?(номер|телефон|тел\.?)(\s+телефона)?\s*[:\-—]?\s*|^((mening|telefon)\s+)?raqam(im)?\s*[:\-—]?\s*|^(my\s+)?(phone\s+)?number(\s+is)?\s*[:\-—]?\s*|^phone\s*[:\-—]?\s*/i, "");
  const digits = t.replace(/\D/g, "");
  if (/\p{L}/u.test(t)) return null;
  if (digits.length === 12 && digits.startsWith("998")) return `+${digits}`;
  if (digits.length === 9) return `+998${digits}`;
  if (digits.length >= 10 && digits.length <= 15) return `+${digits}`;
  return null;
}

// Почта и номер внутри текста. Номер — от 9 цифр через пробелы, дефисы и скобки:
// цены («9 810 000») и даты («20.01.2027») сюда не попадают.
const EMAIL_IN = /[^\s@<>(),;:]+@[^\s@<>(),;:]+\.[\p{L}]{2,}/gu;
const PHONE_IN = /\+?\d(?:[\s()-]*\d){8,}/g;

/** В тексте есть номер телефона или почта. */
export function hasContact(text: string): boolean {
  return new RegExp(EMAIL_IN.source, "u").test(text) || new RegExp(PHONE_IN.source).test(text);
}

/** Номер телефона из текста («Анна Иванова, +998 90 123-45-67»): первый, что разбирается. */
export function phoneIn(text: string): string | null {
  for (const m of text.match(PHONE_IN) ?? []) {
    const phone = parsePhone(m);
    if (phone) return phone;
  }
  return null;
}

/** Почта из текста («aziz@mail.ru — а чек придёт?»). */
export function emailIn(text: string): string | null {
  for (const m of text.match(EMAIL_IN) ?? []) {
    const email = parseEmail(m);
    if (email) return email;
  }
  return null;
}

/** Текст без номеров телефонов и почт. */
export function withoutContacts(text: string): string {
  return text.replace(EMAIL_IN, " ").replace(PHONE_IN, " ").replace(/\s+/g, " ").trim();
}

/**
 * ФИО рядом с номером или почтой в одном сообщении: «Каримов Азиз, мой номер
 * +998 90 123-45-67» → «Каримов Азиз».
 */
export function nameBesideContacts(text: string): string | null {
  const rest = withoutContacts(text)
    .replace(/(?<![\p{L}])((мой|моя|наш|наша)\s+)?(номер|телефон|тел\.?|почта|e-?mail|raqam(im)?|telefon(im)?|pochta(m)?|phone|number|my)(?![\p{L}])\s*[:\-—]?/giu, " ")
    .replace(/[,;:]+/g, " ");
  return parseName(rest);
}

/** ФИО, а не вопрос: каждое слово с большой буквы («Каримов Азиз?»), «завтрак входит?» — нет. */
export function looksLikeName(text: string): boolean {
  const name = parseName(text.replace(/[\s?!.]+$/, ""));
  return Boolean(name) && name!.split(" ").every((w) => /^\p{Lu}/u.test(w));
}

function escRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Вопрос посреди анкеты — что из него можно отдать консьержу (ИИ, история
 * разговора, журнал). Личные данные гостя туда не уходят: номера и почты
 * вычеркнуты, уже вписанные в анкету ФИО и почта — тоже. На шагах ФИО, телефона
 * и почты остаются только части с вопросом (`isQuestion`): «Иванова Анна, а
 * завтрак входит?» → «а завтрак входит?». Пустая строка — вопроса нет.
 */
export function questionForAi(text: string, d: BookingDraft, isQuestion: (part: string) => boolean): string {
  let t = withoutContacts(text);
  // Уже вписанное: слова ФИО и имя почты до «@» («anna.karimova»).
  const known = [d.name ?? "", (d.email ?? "").split("@")[0]].flatMap((v) => v.split(/[\s._-]+/));
  for (const word of known.filter((w) => w.length >= 2)) {
    t = t.replace(new RegExp(`(?<![\\p{L}\\p{N}])${escRe(word)}(?![\\p{L}\\p{N}])`, "giu"), " ");
  }
  if (d.step === "name" || d.step === "phone" || d.step === "email") {
    // Части — по запятой, точке с пробелом, «!», «?», переносу строки, тире; «20.01» не делится.
    t = t
      .split(/[,;:!\n—–]+|\.(?=\s|$)|(?<=\?)/)
      .map((part) => part.trim())
      .filter((part) => part && isQuestion(part) && !looksLikeName(part))
      .join(", ");
  }
  return t.replace(/\s+/g, " ").replace(/^[\s,.;:]+|[\s,;:]+$/g, "").trim();
}

/** Почта; «нет», «yo'q», «no» — почты нет (""). null — не почта. */
export function parseEmail(text: string): string | null {
  const t = text.trim();
  if (/^(нет|нету|не имею|без почты|нет почты|почты нет|почты нету|не хочу|не нужно|не надо|не обязательно|пропустить|пропусти|потом|yo'q|yoq|yöq|mavjud emas|pochta yo'q|no|none|no email|skip|-|—)$/i.test(norm(t) || t)) return "";
  return /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@.]{2,}$/.test(t) && t.length <= 254 ? t.toLowerCase() : null;
}

// ── заявка администратору ─────────────────────────────────────────────────────

const LANG_NAME: Record<Lang, string> = { ru: "русский", uz: "узбекский", en: "английский" };

function escHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/**
 * Сообщение в основной аккаунт @chimgandarbaza и в группу заявок — по-русски,
 * всегда: его читает администратор.
 */
export function adminOrderHtml(
  d: BookingDraft,
  lang: Lang,
  guest: { id?: number; username?: string; first_name?: string },
): string {
  const o = d.option!;
  const tg = guest.username
    ? `@${escHtml(guest.username)}`
    : guest.id
      ? `<a href="tg://user?id=${guest.id}">${escHtml(guest.first_name || "открыть чат")}</a>`
      : "—";
  return [
    "📝 <b>Заявка на бронь — из Telegram-бота</b>",
    `Просим подтвердить бронь и получение оплаты на сумму <b>${escHtml(amountText(o, "ru"))}</b>`,
    o.package
      ? "💳 К оплате: весь пакет, без возврата и переноса"
      : `💳 К оплате: ${escHtml(amountText(o, "ru"))}, предоплата ${PCT}% — ${escHtml(amountText({ ...o, amount: Math.round(o.amount * stayRules.prepayShare) }, "ru"))}, остаток при заселении`,
    "",
    `🏡 ${escHtml(roomLabel(o, "ru"))}`,
    `📅 ${escHtml(datesText(d.meta, "ru"))}`,
    `👥 ${escHtml(d.meta.guestsRu)}`,
    ...(d.meta.note ? [`ℹ️ ${escHtml(d.meta.note)}`] : []),
    "",
    `👤 ${escHtml(d.name ?? "")}`,
    `📞 ${escHtml(d.phone ?? "")}`,
    `✉️ ${d.email ? escHtml(d.email) : "почты нет"}`,
    ...(d.comment ? [`🗒 Комментарий гостя: ${escHtml(d.comment)}`] : []),
    `💬 Telegram: ${tg}`,
    `🌐 Язык гостя: ${LANG_NAME[lang]}`,
    `✅ Согласие на обработку персональных данных и с офертой: ${escHtml(d.consentAt ?? "")} (Ташкент)`,
    "",
    "Позвоните гостю: подтвердите бронь и оплату.",
  ].join("\n");
}

/** «09.12.2026 13:45» по Ташкенту — когда гость нажал «Согласен». */
export function tashkentStamp(now = Date.now()): string {
  const t = new Date(now + 5 * 3600_000).toISOString();
  return `${t.slice(8, 10)}.${t.slice(5, 7)}.${t.slice(0, 4)} ${t.slice(11, 16)}`;
}

// ── куда слать: основной аккаунт ──────────────────────────────────────────────

/**
 * Бот может написать аккаунту, только если тот сам открыл чат с ботом. Когда
 * основной аккаунт (@chimgandarbaza) нажимает /start, бот запоминает его чат —
 * сюда и идут заявки. TELEGRAM_ASSISTANT_ORDERS_CHAT_ID (через запятую) —
 * запасной путь без нажатия /start.
 */
export const ORDERS_USERNAME = contacts.telegram.replace(/^https:\/\/t\.me\//, "").toLowerCase();
const LINK_PATH = "assistant/orders-chat.json";
let linked: { ids: string[]; at: number } | null = null;

export function isOrdersAccount(username?: string): boolean {
  return Boolean(username) && username!.toLowerCase() === ORDERS_USERNAME;
}

export async function linkOrdersChat(chatId: number): Promise<void> {
  linked = { ids: [String(chatId)], at: Date.now() };
  if (!storeConfigured()) return;
  try {
    await put(LINK_PATH, JSON.stringify({ chatId, at: new Date().toISOString() }), {
      access: "public",
      contentType: "application/json",
      allowOverwrite: true,
    });
  } catch (e) {
    console.error("[assistant-booking] не удалось сохранить чат заявок:", e instanceof Error ? e.message : e);
  }
}

export async function ordersChatIds(): Promise<string[]> {
  const fromEnv = (process.env.TELEGRAM_ASSISTANT_ORDERS_CHAT_ID ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  // Пустой ответ хранилища перечитываем через 10 минут: аккаунт мог нажать /start, пока процесс жил.
  if ((!linked || (!linked.ids.length && Date.now() - linked.at > 600_000)) && storeConfigured()) {
    try {
      const meta = await head(LINK_PATH);
      const res = await fetch(`${meta.url}?t=${Date.now()}`, { cache: "no-store", signal: AbortSignal.timeout(5_000) });
      const raw = res.ok ? ((await res.json()) as { chatId?: number }) : null;
      linked = { ids: raw?.chatId ? [String(raw.chatId)] : [], at: Date.now() };
    } catch {
      linked = { ids: [], at: Date.now() };
    }
  }
  return [...new Set([...fromEnv, ...(linked?.ids ?? [])])];
}

// ── Telegram — справочная, а не путь на сайт ──────────────────────────────────

/*
 * Владелец, 09.12.2026: «Для бронирования перейдите на страницу
 * онлайн-бронирования… — пусть так не пишет, убери»; «нужно, чтобы он принял
 * заявку, а не отправлял на сайт»; «Telegram вообще не должен иметь отношение к
 * сайту — он как информационная база»; «по правовым — давать ссылки, которые
 * есть на сайте, только по запросу гостя».
 *
 * Поэтому из ответа консьержа в Telegram код вырезает фразы со ссылками на сайт
 * и со словами «на сайте», «страница бронирования». Ссылки на правовые
 * документы (/legal/…) остаются, только если гость сам попросил ссылку или
 * документ. Правило в подсказке модель забывает — поэтому код. На сайте всё как
 * было: там ссылки и есть путь.
 */
const SITE_MD_LINK = /\[[^\]\n]*\]\(((?:https?:\/\/(?:www\.)?chimgandarbaza\.uz)[^)\s]*|\/(?:ru|uz|en)(?:\/[^)\s]*)?)\)/giu;
const SITE_URL = /(?:https?:\/\/)?(?:www\.)?chimgandarbaza\.uz[^\s)\]]*|(?<![\p{L}\d./])\/(?:ru|uz|en)\/[\p{L}\d/-]+/giu;
const SITE_WORDS =
  /(?:на|через)\s+(?:наш[\p{L}]*\s+)?сайт[\p{L}]*|страниц[\p{L}]*\s+(?:онлайн\p{Pd}?)?бронировани[\p{L}]*|онлайн\p{Pd}?бронировани[\p{L}]*|saytda|sayt\s+orqali|saytimiz|onlayn\s+bron|bron\s+qiliş\s+sahifa[\p{L}]*|(?:on|via|through)\s+(?:our|the)\s+(?:web)?site|booking\s+page|online\s+booking/iu;
const PRICE = /\d{1,3}(?:\s\d{3})+/u;
const AFTER_SITE_BOOKING =
  /после\s+(?:оформления|бронирования)|инструкци[\p{L}]*\s+по\s+оплате|after\s+(?:booking|you\s+book)|rasmiylaştir[\p{L}]*\s+keyin/iu;
/** «…сум, забронировать можно на [странице бронирования](…)» — хвост фразы со ссылкой или «на сайте». */
const SITE_CLAUSE =
  /\s*[,;:\p{Pd}]\s*[^,;.!?\n]*?(?:\[[^\]\n]*\]\([^)\s]*\)|(?:https?:\/\/)?(?:www\.)?chimgandarbaza\.uz[^\s)]*|(?:на|через)\s+(?:наш[\p{L}]*\s+)?сайт[\p{L}]*|страниц[\p{L}]*\s+(?:онлайн\p{Pd}?)?бронировани[\p{L}]*|booking\s+page|website)[^,;.!?\n]*/giu;

/**
 * Гость сам просит правовой документ или ссылку на правила: «пришлите оферту»,
 * «где почитать правила отмены», «политика конфиденциальности», «link to the
 * terms». Просто «какие правила отмены?» — не просьба о ссылке: бот объясняет сам.
 */
export function asksLegalLink(text: string): boolean {
  const t = norm(text);
  const doc = /(оферт|договор|политик|конфиденциальн|персональн[\p{L}]* данн|документы|oferta|shartnoma|maxfiylik|siyosat|hujjat|offer|privacy|policy|contract|terms and conditions|documents)/u.test(t);
  const link = /(ссылк|почитать|прочитать|прочесть|полный текст|документ|havola|o'qi|link|read|full text|document)/u.test(t);
  const rules = /(правил|отмен|возврат|услови|qoida|bekor|qaytar|shart|rule|cancel|refund|terms)/u.test(t);
  return doc || (link && rules);
}

function siteLinks(s: string): string[] {
  const urls: string[] = [];
  for (const m of s.matchAll(SITE_MD_LINK)) urls.push(m[1]);
  const bare = s.replace(SITE_MD_LINK, " ");
  for (const m of bare.matchAll(SITE_URL)) urls.push(m[0]);
  return urls;
}

const isLegal = (url: string) => /\/legal\//.test(url);

/**
 * Ответ консьержа для Telegram — без отсылок на сайт. Фраза целиком уходит,
 * если в ней нет цены; с ценой — уходит только хвост со ссылкой. Правовые
 * ссылки остаются, если allowLegal (гость сам попросил). booking — вырезанная
 * фраза была про бронь: тогда бот сам подскажет, как оставить заявку здесь.
 */
export function dropSiteLinks(reply: string, allowLegal = false): { text: string; removed: boolean; booking: boolean } {
  let removed = false;
  let booking = false;
  const lines = reply.split("\n").map((line) => {
    const kept = line
      .split(/(?<=[.!?])\s+/)
      .map((sentence) => {
        const urls = siteLinks(sentence);
        // «После оформления вы получите подтверждение и инструкцию по оплате» — хвост вырезанной брони через сайт.
        if (booking && AFTER_SITE_BOOKING.test(sentence)) return "";
        if (!urls.length && !SITE_WORDS.test(sentence)) return sentence;
        if (allowLegal && urls.length && urls.every(isLegal)) return sentence;
        removed = true;
        if (/(брон|book|bron|заявк|ariza)/iu.test(sentence)) booking = true;
        if (!PRICE.test(sentence)) return "";
        const cut = sentence.replace(SITE_CLAUSE, "").replace(SITE_MD_LINK, "").trimEnd();
        if (!cut.trim()) return "";
        return /[.!?]$/.test(cut) ? cut : `${cut}.`;
      })
      .filter(Boolean)
      .join(" ");
    return kept.trim() || !line.trim() ? kept : null;
  });
  const text = lines
    .filter((l): l is string => l !== null)
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return { text, removed, booking };
}

/*
 * «Для уточнения деталей и оформления заявки можете написать в Telegram
 * @chimgandarbaza или позвонить…» и следом «Для полного уточнения можете
 * позвонить на номер…» (прод, 09.12.2026, владелец: «исправь, он пишет так»).
 * Заявку принимает сам бот, а телефон дважды — лишнее. Код вырезает фразы, где
 * гостя отправляют к контактам ради брони, заявки, уточнения или вопросов;
 * строка владельца «Для полного уточнения…» остаётся одна. Про отмену и перенос
 * не трогаем: там письменные каналы и есть ответ.
 */
const CONTACT = /@chimgandarbaza|whatsapp|telegram|телеграм|\+?998[\s\d()-]{9,}|позвон|звоните|звонок|напишите\s+(?:нам|администратор)|qo'ng'iroq|qönğiroq|\bcall\b|message\s+us/iu;
const REDIRECT_FOR =
  /(оформ|заявк|брониров|забронир|уточн|подробн|детал|вопрос|bron|ariza|aniql|batafsil|savol|book|request|reserv|details|question|clarif)/iu;
const CANCEL_TOPIC = /(отмен|перенос|перенест|возврат|bekor|köçir|ko'chir|qaytar|cancel|refund|resched)/iu;
const OWNER_LINE = /^\s*[«"]?\s*(?:для\s+полного\s+уточнения|töliq\s+ma['’]lumot\s+uçun|to'liq\s+ma['’]lumot\s+uchun|for\s+full\s+details)/iu;

export function dropContactRedirects(reply: string): { text: string; removed: boolean; booking: boolean } {
  let removed = false;
  let booking = false;
  let ownerSeen = false;
  const lines = reply.split("\n").map((line) => {
    const kept = line
      .split(/(?<=[.!?])\s+/)
      .map((sentence) => {
        if (OWNER_LINE.test(sentence)) {
          if (ownerSeen) {
            removed = true;
            return "";
          }
          ownerSeen = true;
          return sentence;
        }
        if (!CONTACT.test(sentence) || !REDIRECT_FOR.test(sentence) || CANCEL_TOPIC.test(sentence)) return sentence;
        removed = true;
        if (/(оформ|заявк|брон|bron|ariza|book|reserv|request)/iu.test(sentence)) booking = true;
        return "";
      })
      .filter(Boolean)
      .join(" ");
    return kept.trim() || !line.trim() ? kept : null;
  });
  const text = lines
    .filter((l): l is string => l !== null)
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return { text, removed, booking };
}

/** Ссылки на правовые документы — по просьбе гостя (анкета заявки, шаг согласия). */
export function legalLinks(lang: Lang): string {
  const doc = {
    ru: ["Публичная оферта", "Политика конфиденциальности", "Правила отмены и возврата"],
    uz: ["Ommaviy oferta", "Maxfiylik siyosati", "Bekor qiliş va qaytariş qoidalari"],
    en: ["Public Offer", "Privacy Policy", "Cancellation and refund rules"],
  }[lang];
  return [
    `📄 [${doc[0]}](${OFFER(lang)})`,
    `📄 [${doc[1]}](${PRIVACY(lang)})`,
    `📄 [${doc[2]}](${SITE}/${lang}/legal/payment-refund)`,
  ].join("\n");
}

/** Для тестов. */
export function resetOrdersLink(): void {
  linked = null;
}
