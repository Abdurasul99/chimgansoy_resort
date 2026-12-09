import { contacts } from "@/content/contacts";
import { stayRules } from "@/content/pricing";
import { head, put } from "@/lib/blob-store";
import { storeConfigured } from "@/lib/requests-store";
import { sum, type BookingMeta, type BookingOption } from "@/lib/stay-quote";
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

export function roomLabel(o: BookingOption, lang: Lang): string {
  const room = ROOM[o.slug][lang];
  const what =
    o.houses > 1
      ? lang === "ru"
        ? `${o.houses} шале`
        : lang === "uz"
          ? `${o.houses} ta şale`
          : `${o.houses} chalets`
      : room;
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

function guestsText(meta: BookingMeta, lang: Lang): string {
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
    offer: "📝 Хотите, приму заявку на бронь? Наши коллеги свяжутся с вами, подтвердят бронь и получение оплаты. Просто напишите «да».",
    chooseRoom: "Какой домик бронируем? 👇",
    consent: (lang: Lang) =>
      `Для этого мне нужны ваши ФИО, email и номер телефона.\n\nНажимая «Согласен», вы даёте согласие на обработку персональных данных по [Политике конфиденциальности](${PRIVACY(lang)}) и принимаете [Публичную оферту](${OFFER(lang)}).`,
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
    night: "Сейчас ночь 🌙 — позвоним утром, после 08:00.",
    failed: `Не получилось отправить заявку 🙏 Напишите администратору — кнопка ниже — или позвоните: ${contacts.phone}`,
    cancelled: "Хорошо, заявку не отправляю 😊 Если передумаете — напишите «хочу забронировать».",
    badName: "Пожалуйста, напишите фамилию и имя буквами — например: Каримов Азиз. Чтобы выйти из заявки, напишите «отмена».",
    badPhone: "Не похоже на номер телефона 🙏 Напишите, например: +998 90 123 45 67 — или нажмите «📱 Отправить номер».",
    badEmail: "Не похоже на почту 🙏 Напишите, например: name@mail.ru — или «нет», если почты нет.",
    finishFirst: "Давайте сначала закончим заявку 🙂",
    expired: "Заявка устарела — давайте посчитаем заново: напишите даты и сколько вас.",
  },
  uz: {
    offer: "📝 Bronga arizangizni qabul qilaymi? Hamkasblarimiz siz bilan boğlanib, bron va tölov tuşganini tasdiqlaşadi. Faqat «ha» deb yozing.",
    chooseRoom: "Qaysi uyçani bron qilamiz? 👇",
    consent: (lang: Lang) =>
      `Buning uçun F.I.Ş., email va telefon raqamingiz kerak.\n\n«Roziman» tugmasini bosib, siz [Maxfiylik siyosati](${PRIVACY(lang)}) böyiça şaxsiy ma'lumotlaringizni qayta işlaşga rozilik berasiz va [Ommaviy oferta](${OFFER(lang)}) şartlarini qabul qilasiz.`,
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
    night: "Hozir tun 🌙 — ertalab, 08:00 dan keyin qönğiroq qilamiz.",
    failed: `Arizani yuborib bölmadi 🙏 Administratorga yozing — quyidagi tugma — yoki qönğiroq qiling: ${contacts.phone}`,
    cancelled: "Yaxşi, ariza yuborilmadi 😊 Fikringiz özgarsa — «bron qilmoqçiman» deb yozing.",
    badName: "Iltimos, familiya va ismni harflar bilan yozing — masalan: Karimov Aziz. Arizadan çiqiş uçun «bekor» deb yozing.",
    badPhone: "Bu telefon raqamiga öxşamayapti 🙏 Masalan: +998 90 123 45 67 — yoki «📱 Raqamni yuboriş» tugmasini bosing.",
    badEmail: "Bu elektron poçtaga öxşamayapti 🙏 Masalan: name@mail.uz — yoki poçta bölmasa «yöq» deb yozing.",
    finishFirst: "Avval arizani tugataylik 🙂",
    expired: "Ariza eskirdi — qaytadan hisoblaylik: sanalarni va neça kişi ekaningizni yozing.",
  },
  en: {
    offer: "📝 Shall I take a booking request for you? Our colleagues will contact you to confirm the booking and the payment. Just reply “yes”.",
    chooseRoom: "Which cabin shall we book? 👇",
    consent: (lang: Lang) =>
      `For this I'll need your full name, email and phone number.\n\nBy tapping “I agree” you consent to the processing of your personal data under our [Privacy Policy](${PRIVACY(lang)}) and accept the [Public Offer](${OFFER(lang)}).`,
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
    night: "It's night now 🌙 — we'll call in the morning, after 08:00.",
    failed: `Sorry, the request didn't go through 🙏 Please message our administrator — button below — or call ${contacts.phone}`,
    cancelled: "OK, I won't send the request 😊 If you change your mind, write “I want to book”.",
    badName: "Please type your surname and first name in letters — e.g. Karimov Aziz. To leave the request, write “cancel”.",
    badPhone: "That doesn't look like a phone number 🙏 Type it like +998 90 123 45 67 — or tap “📱 Share my number”.",
    badEmail: "That doesn't look like an email 🙏 Type it like name@mail.com — or “no” if you don't have one.",
    finishFirst: "Let's finish the request first 🙂",
    expired: "This request has expired — let's recalculate: send your dates and how many of you there are.",
  },
} as const;

/**
 * Информация об оплате — до того, как гость оставит данные (владелец,
 * 09.12.2026: «должен дать информацию об оплате в этот момент»). Сумма и
 * предоплата — кодом, из того же расчёта, что гость видел в ответе.
 */
export function paymentInfo(o: BookingOption, lang: Lang): string {
  const c = BOOKING_COPY[lang];
  const label = roomLabel(o, lang);
  if (o.package) return c.paymentPackage(label, amountText(o, lang));
  const prepay = amountText({ ...o, amount: Math.round(o.amount * stayRules.prepayShare) }, lang);
  return c.payment(label, amountText(o, lang), prepay);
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
    "",
    BOOKING_COPY[lang].correct,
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

/** «Отмена», «стоп», «bekor», «cancel» — выйти из анкеты. */
export function cancelsBooking(text: string): boolean {
  return /^(отмена|отменить|отмени|стоп|выйти|выход|не надо|передумал|передумала|bekor|bekor qilish|bekor qiling|to'xtat|kerak emas|cancel|stop|exit|never mind)$/.test(norm(text));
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
    /(хочу|хотим|хотел[аи]?|давайте|можно|готов[аы]?)( бы)? (за)?брониров|^(бронирую|бронируем|забронируйте|забронируй|оформите|оформляйте|оформляем|оформить заявку|оставить заявку|оставлю заявку|бронь оформите)/.test(t) ||
    /bron qil(moqchiman|moqchimiz|ing|amiz|aman|ib bering)|ariza qoldir/.test(t) ||
    /(i|we)('d| would) like to book|(i|we) want to book|^book (it|this|now)|^(let's|lets) book|make a (booking|reservation)/.test(t)
  );
}

/** ФИО: буквы, от двух слов. */
export function parseName(text: string): string | null {
  const t = text.trim().replace(/\s+/g, " ");
  if (t.length < 4 || t.length > 80 || /[\d?@]/.test(t)) return null;
  if (!/^[\p{L}][\p{L}'’ʻ.\- ]+$/u.test(t)) return null;
  return t.split(" ").filter(Boolean).length >= 2 ? t : null;
}

/** Телефон — в виде, который Telegram сделает ссылкой для звонка. */
export function parsePhone(text: string): string | null {
  const digits = text.replace(/\D/g, "");
  if (/\p{L}/u.test(text)) return null;
  if (digits.length === 12 && digits.startsWith("998")) return `+${digits}`;
  if (digits.length === 9) return `+998${digits}`;
  if (digits.length >= 10 && digits.length <= 15) return `+${digits}`;
  return null;
}

/** Почта; «нет», «yo'q», «no» — почты нет (""). null — не почта. */
export function parseEmail(text: string): string | null {
  const t = text.trim();
  if (/^(нет|нету|не имею|без почты|yo'q|yoq|yöq|mavjud emas|no|none|-|—)$/i.test(norm(t) || t)) return "";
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

/** Для тестов. */
export function resetOrdersLink(): void {
  linked = null;
}
