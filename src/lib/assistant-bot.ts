import { answerConcierge, asksParty, guestsStated, normalizeHistory, partyMatches, type ChatMsg } from "@/lib/concierge";
import { withAiRoute } from "@/lib/ai-provider";
import { DISCLAIMER_ANY, replyLanguage } from "@/lib/ai-context";
import { toOldUzbek } from "@/lib/uz-alphabet";
import { cleanGuestText, cyrillicScore, isUzbekCyrillic, plainUzbekCyrillic, toUzbekCyrillic, uzCyrillicStyle, uzCyrillicToLatin } from "@/lib/guest-text";
import { contacts } from "@/content/contacts";
import { esc } from "@/lib/telegram";
import { readOverrides } from "@/lib/site-overrides";
import { extraGuestPricing } from "@/content/pricing";
import { deliverRequest } from "@/lib/request-delivery";
import { journal, journalText, type JournalKind, type JournalWho } from "@/lib/assistant-journal";
import type { BookingMeta } from "@/lib/stay-quote";
import {
  adminOrderHtml,
  agreesLoose,
  amountText,
  chosenOption,
  BOOKING_COPY,
  cancelsBooking,
  datesText,
  guestSummary,
  guestsText,
  isOrdersAccount,
  linkOrdersChat,
  ordersChatIds,
  parseEmail,
  parseName,
  parsePhone,
  paymentInfo,
  resetOrdersLink,
  roomLabel,
  tashkentStamp,
  wantsToBook,
  acceptsBookingOffer,
  asksLegalLink,
  dropContactRedirects,
  dropModelBookingOffer,
  dropSiteLinks,
  legalLinks,
  offersBooking,
  offTopic,
  emailIn,
  hasContact,
  looksLikeName,
  nameBesideContacts,
  phoneIn,
  questionForAi,
  type BookingDraft,
} from "@/lib/assistant-booking";
import {
  albumCaption,
  coordinates,
  LOCATION_TEXT,
  locationRequest,
  mapKeyboard,
  onlyMediaRequest,
  photoRequest,
  photosFor,
  SET_TITLE,
  hasVideo,
  videoRequest,
  videosFor,
  type PhotoSet,
  type Video,
} from "@/lib/assistant-media";

/**
 * ИИ-помощник в Telegram — бот @ChimganDarbazaChatBot.
 *
 * Гость пишет боту и сразу получает ответы: домики, цены и свободные даты,
 * тюбинг, дорога, бронирование и отмена. Отвечает тот же консьерж, что и на
 * сайте (lib/concierge.ts): те же знания, правила отмены по оферте, три языка.
 * Свободные домики и цены он смотрит в шахматке Exely (lib/stay-quote.ts).
 *
 * Фото домиков, территории и горки и локацию бот шлёт сам — по просьбе гостя
 * или кнопками «📸 Фото» / «📍 Локация» под каждым ответом (lib/assistant-media.ts).
 *
 * ИИ-помощником бот себя не называет (владелец, 08.12.2026): гостю он —
 * консьерж курорта. На прямой вопрос «вы человек?» честно отвечает, что он
 * автоматический онлайн-консьерж (правило в ai-context.ts).
 *
 * К человеку гость переходит сам — кнопкой «Написать администратору» под
 * каждым ответом. Она открывает чат с официальным аккаунтом @chimgandarbaza, и
 * вопрос гостя там уже вписан (t.me/<username>?text=…): администратор сразу
 * видит, о чём речь, а гостю остаётся нажать «отправить».
 *
 * Бот НЕ подключается к аккаунту @chimgandarbaza (Telegram Business / Secretary
 * Mode) и не пишет от его имени — так решил владелец 07.12.2026: аккаунт ведут
 * люди, бот отвечает только в своём чате.
 *
 * Отмена и перенос брони: по оферте письменные каналы — Telegram
 * @chimgandarbaza, WhatsApp и форма на сайте. Чат с ботом к ним не относится,
 * поэтому бот отмену не принимает, а объясняет правила и даёт кнопку в
 * официальный чат с готовым шаблоном.
 *
 * Заявка на бронь (владелец, 09.12.2026): после ответа с ценами бот
 * предлагает «приму заявку на бронь», даёт информацию об оплате, берёт
 * согласие на обработку данных, ФИО, телефон и email — анкету ведёт код, без ИИ
 * (lib/assistant-booking.ts) — и шлёт заявку с суммой в основной аккаунт
 * @chimgandarbaza (он один раз жмёт /start в боте), в группу заявок и в журнал.
 *
 * Токен — TELEGRAM_ASSISTANT_BOT_TOKEN. Это не бот заявок @chimgandarbaza_bot
 * (lib/telegram.ts, TELEGRAM_STAFF_BOT_TOKEN).
 */

const API = "https://api.telegram.org";
const SITE = "https://chimgandarbaza.uz";
const HANDLE = "@chimgandarbaza";
/**
 * Номер без пробелов: «+998 70 176 00 11» Telegram нажимаемым не делает, а
 * «+998701760011» — да, звонок в одно касание (владелец, 12.12.2026).
 */
const PHONE = contacts.phone.replace(/[^\d+]/g, "");
const PHONE2 = contacts.phone2.replace(/[^\d+]/g, "");

/** Разговор старше — начинаем с чистого листа. */
const HISTORY_TTL_MS = 3 * 3600_000;
/** Больше ответов ИИ в чате за час — дальше лучше с человеком (и квота ИИ общая с сайтом). */
const MAX_ANSWERS_PER_HOUR = 20;
/** «Хотите, пришлю фото домиков?» — не чаще раза в 3 часа, «да» ждём 30 минут. */
const PHOTO_OFFER_EVERY_MS = 3 * 3600_000;
const PHOTO_OFFER_TTL_MS = 30 * 60_000;
const NON_TEXT_NOTE_EVERY_MS = 6 * 3600_000;
/** Сколько знаков вопроса вписывать в черновик для администратора: ссылка кнопки не резиновая. */
const DRAFT_QUESTION_MAX = 200;

// ── Telegram API ──────────────────────────────────────────────────────────────

function botToken(): string {
  return process.env.TELEGRAM_ASSISTANT_BOT_TOKEN?.trim() ?? "";
}

export function assistantBotConfigured(): boolean {
  return botToken() !== "";
}

/** timeoutMs — видео по ссылке Telegram сначала скачивает (до 20 МБ), это дольше обычного запроса. */
async function tg<T = unknown>(method: string, body: Record<string, unknown>, timeoutMs = 10_000): Promise<T | null> {
  const t = botToken();
  if (!t) return null;
  try {
    const res = await fetch(`${API}/bot${t}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
    const data = (await res.json()) as { ok: boolean; result?: T; description?: string };
    if (!data.ok) {
      console.error(`[assistant-bot] ${method} failed: ${data.description ?? res.status}`);
      return null;
    }
    return data.result ?? null;
  } catch (e) {
    // Без URL запроса: в нём токен.
    console.error(`[assistant-bot] ${method} error: ${e instanceof Error ? e.name : "unknown"}`);
    return null;
  }
}

// ── типы обновлений ───────────────────────────────────────────────────────────

type TgUser = { id: number; is_bot?: boolean; first_name?: string; last_name?: string; username?: string; language_code?: string };

type TgMessage = {
  message_id: number;
  chat: { id: number; type?: string };
  from?: TgUser;
  text?: string;
  caption?: string;
  /** Кнопка «📱 Отправить номер» в анкете заявки. */
  contact?: { phone_number: string; user_id?: number };
  /** Вложения — только чтобы журнал написал, что прислал гость. */
  photo?: unknown[];
  video?: unknown;
  video_note?: unknown;
  voice?: unknown;
  audio?: unknown;
  document?: unknown;
  location?: unknown;
  sticker?: { emoji?: string };
  /** Кнопки под сообщением бота: по ним журнал пишет, какую нажал гость. */
  reply_markup?: { inline_keyboard?: { text?: string; callback_data?: string }[][] };
};

export type AssistantUpdate = {
  update_id?: number;
  message?: TgMessage;
  callback_query?: { id: string; from: TgUser; data?: string; message?: TgMessage };
  /** Бот к бизнес-аккаунту не подключается; если кто-то подключит — молчим. */
  business_message?: TgMessage;
  business_connection?: { id: string; user?: TgUser; is_enabled?: boolean };
};

// ── язык и тексты ─────────────────────────────────────────────────────────────

type Lang = "ru" | "uz" | "en";

/** Язык и алфавит гостя. cyr — узбекский кириллицей; sure — понятно по самому тексту. */
export type LangPick = { lang: Lang; cyr: boolean; sure: boolean; forced: boolean };

/**
 * Язык и алфавит ответа (владелец, 12.12.2026: «ответ с англ пересекся»,
 * «кто пишет на латинице — ответ по новому алфавиту, кто пишет на кириллице —
 * ответ на кириллице»).
 *
 * По тексту, как у консьержа сайта, но с памятью разговора: «ха», «2 та»,
 * «ok», «20.12» языка не говорят — остаётся язык, на котором шёл разговор.
 * Раньше непонятная латиница («2 kattalar 1 bola») у гостя с русским
 * Telegram становилась английским, и к узбекскому ответу модели бот дописывал
 * английские строки. forced: false — язык не ясен даже так (первое сообщение,
 * латиница без признаков): язык выбирает модель, бот подстроится под ответ.
 */
export function pickLang(text: string, languageCode?: string, prev?: { lang: Lang; cyr: boolean }): LangPick {
  const fallback: Lang = languageCode === "uz" ? "uz" : languageCode === "en" ? "en" : "ru";
  const t = text.slice(0, 400);
  const cyr = (t.match(/[\u0400-\u04FF]/g) ?? []).length;
  const lat = (t.match(/[A-Za-z]/g) ?? []).length;
  if (!cyr && !lat) return prev ? { ...prev, sure: false, forced: true } : { lang: fallback, cyr: false, sure: false, forced: true };
  if (cyr && cyr >= lat) {
    const { uz, ru } = cyrillicScore(t);
    if (uz > ru && (uz >= 2 || !prev || prev.lang === "uz")) return { lang: "uz", cyr: true, sure: true, forced: true };
    if (!ru && prev?.lang === "uz" && prev.cyr) return { lang: "uz", cyr: true, sure: false, forced: true };
    return { lang: "ru", cyr: false, sure: ru > 0, forced: true };
  }
  const l = replyLanguage(t, fallback);
  if (l === "uz" || l === "ru" || l === "en") return { lang: l, cyr: false, sure: true, forced: true };
  if (prev) return { ...prev, sure: false, forced: true };
  // Латиница у русского и узбекского Telegram — скорее узбекский.
  return { lang: languageCode === "en" || (languageCode && languageCode !== "ru" && languageCode !== "uz") ? "en" : "uz", cyr: false, sure: false, forced: false };
}

/** Язык гостя: по тексту; без букв — по языку Telegram. */
export function guestLang(text: string, languageCode?: string): Lang {
  return pickLang(text, languageCode).lang;
}

/*
 * Ночная приписка «администратор ответит утром» убрана (Роман, 10.12.2026):
 * администратор отвечает в любое время суток.
 */

/**
 * Узбекские строки — новой латиницей (ö ğ ş ç), как весь узбекский сайт с
 * 07.12.2026; гостю, который пишет кириллицей, send() переводит их в кириллицу.
 *
 * Короче и без лишней вежливости (владелец, 12.12.2026): без «С радостью»,
 * «Спасибо за вопросы!», «Будем рады видеть вас» и смайлика в каждой строке.
 */
const COPY = {
  ru: {
    button: "👤 Написать администратору",
    start: `Здравствуйте{name}! Это CHIMGAN DARBAZA — горный курорт в Чимгане, 1700 м 🏔\n\nПодскажу свободные домики и цены на ваши даты, условия для детей, ресторан «Сазанчик», тюбинг и дорогу. Пришлю фото, видео и локацию.\n\nНапример: «Шале на 20–21 декабря, 2 взрослых и ребёнок 6 лет».\nПишите на русском, узбекском или английском.\nАдминистратор: ${HANDLE}, ${PHONE}`,
    handover: `Нажмите кнопку ниже — откроется чат с администратором ${HANDLE}, ваш вопрос уже вписан.`,
    aiFailed: `Сейчас не получается ответить. Нажмите кнопку ниже — администратор ${HANDLE} ответит сам, вопрос уже вписан.`,
    limit: "Дальше удобнее с администратором: нажмите кнопку ниже, последний вопрос уже вписан.",
    urgent: `Срочно — звоните: ${PHONE}`,
    nonText: "Я понимаю только текст — напишите вопрос словами. Фото или документ можно отправить администратору: кнопка ниже.",
    photos: "📸 Фото",
    location: "📍 Локация",
    choose: "Какие фото показать? 📸",
    preview: "CHIMGAN DARBAZA коротко: домики, территория, горка и ресторан 🏔 Больше фото — кнопками ниже.",
    afterRestaurant: "Спросите про меню и цены, например: «сколько стоит плов?» или «какие есть супы?»",
    afterAlbum: "Напишите даты и сколько вас (дети — возраст) — проверю свободные домики и цены.",
    videoToo: "Есть и видео 🎥",
    noPhotos: "Фото юрты скоро добавим. Пока могу показать глэмпинг, шале, территорию, горку и ресторан — кнопки ниже.",
    cancel: `Чтобы отменить или перенести бронь, напишите об этом в официальный Telegram ${HANDLE} (кнопка ниже — текст уже подготовлен) или в WhatsApp ${PHONE}. Срок считается от момента отправки туда. Этот чат для отмены и переноса официальным каналом не является.`,
    draft: "Здравствуйте!",
    draftQuestion: "Вопрос:",
    draftDates: "Даты:",
    draftGuests: "Гостей:",
    draftCancel: "Здравствуйте! Хочу отменить или перенести бронь.\nИмя:\nДаты брони:",
    hello: "Здравствуйте{name}! Чем помочь? Подскажу свободные домики и цены, ресторан, тюбинг и дорогу, пришлю фото, видео и локацию.",
    thanks: "Пожалуйста! Будут вопросы — пишите.",
    ack: "Хорошо. Будут вопросы — пишите.",
    switched: "Хорошо, пишу по-русски.",
    offerCabins: "📸 Прислать фото домиков?",
    offerRestaurant: "📸 Прислать фото ресторана?",
    offerPhotosBtn: "📸 Да, показать фото",
    videoBtn: "🎥 Видео",
    noVideo: "Такого видео пока нет — вот фото.",
    videoFailed: "Видео сейчас не отправилось — попробуйте чуть позже.",
    askAgain: "Отвечу здесь, в чате. Уточните, что именно вас интересует.",
    whoAmI: "Я автоматический онлайн-консьерж CHIMGAN DARBAZA. Отвечаю сразу: свободные домики и цены, ресторан, тюбинг, дорога. Нужен администратор — кнопка ниже.",
    contactLine: `Уточнить можно по телефону ${PHONE} или в Telegram ${HANDLE}`,
  },
  uz: {
    button: "👤 Administratorga yoziş",
    start: `Assalomu alaykum{name}! Bu CHIMGAN DARBAZA — Çimyondagi toğ kurorti, 1700 m 🏔\n\nSanalaringizga böş uyçalar va narxlar, bolalar uçun şartlar, «Sazanchik» restorani, tyubing va yöl haqida aytib beraman. Rasmlar, video va lokatsiyani yuboraman.\n\nMasalan: «20–21-dekabrga şale, 2 katta va 6 yoşli bola».\nRus, özbek yoki ingliz tilida yozing — özbekçani lotin yoki kirill alifbosida.\nAdministrator: ${HANDLE}, ${PHONE}`,
    handover: `Quyidagi tugmani bosing — administrator ${HANDLE} bilan çat oçiladi, savolingiz allaqaçon yozilgan.`,
    aiFailed: `Hozir javob bera olmayapman. Quyidagi tugmani bosing — administrator ${HANDLE} özi javob beradi, savolingiz allaqaçon yozilgan.`,
    limit: "Davomini administrator bilan gaplaşgan qulayroq: quyidagi tugmani bosing, oxirgi savolingiz allaqaçon yozilgan.",
    urgent: `Şoşilinç bölsa — qönğiroq qiling: ${PHONE}`,
    nonText: "Men faqat matnni tuşunaman — savolingizni söz bilan yozing. Rasm yoki hujjatni administratorga yuborişingiz mumkin: quyidagi tugma.",
    photos: "📸 Rasmlar",
    location: "📍 Lokatsiya",
    choose: "Qaysi rasmlarni körsatay? 📸",
    preview: "CHIMGAN DARBAZA qisqaça: uyçalar, hudud, tepalik va restoran 🏔 Köproq rasm — quyidagi tugmalarda.",
    afterRestaurant: "Menyu va narxlarni sörang, masalan: «Oş qança turadi?» yoki «Qanday şörvalar bor?»",
    afterAlbum: "Sanalarni va neça kişi ekaningizni yozing (bolalar — yoşi) — böş uyçalar va narxlarni tekşirib beraman.",
    videoToo: "Video ham bor 🎥",
    noPhotos: "Yurta rasmlarini tez orada qöşamiz. Hozirça glemping, şale, hudud, tepalik va restoranni körsata olaman — quyidagi tugmalar.",
    cancel: `Bronni bekor qiliş yoki köçiriş uçun bu haqda rasmiy Telegram ${HANDLE} ga (quyidagi tugma — matn tayyor) yoki WhatsApp ${PHONE} ga yozing. Muddat öşa yerga yuborilgan paytdan hisoblanadi. Bu çat bekor qiliş va köçiriş uçun rasmiy kanal emas.`,
    draft: "Assalomu alaykum!",
    draftQuestion: "Savol:",
    draftDates: "Sanalar:",
    draftGuests: "Mehmonlar:",
    draftCancel: "Assalomu alaykum! Bronni bekor qilmoqçi yoki köçirmoqçiman.\nIsm:\nBron sanalari:",
    hello: "Assalomu alaykum{name}! Qanday yordam kerak? Böş uyçalar va narxlar, restoran, tyubing va yöl haqida aytib beraman, rasmlar, video va lokatsiyani yuboraman.",
    thanks: "Arzimaydi! Savollar bölsa — yozing.",
    ack: "Yaxşi. Savollar bölsa — yozing.",
    switched: "Albatta, özbekça yozaman.",
    offerCabins: "📸 Uyçalar rasmlarini yuboraymi?",
    offerRestaurant: "📸 Restoran rasmlarini yuboraymi?",
    offerPhotosBtn: "📸 Ha, körsating",
    videoBtn: "🎥 Video",
    noVideo: "Bunday video hozirça yöq — mana rasmlar.",
    videoFailed: "Video hozir yuborilmadi — birozdan keyin qayta urinib köring.",
    askAgain: "Şu yerda, çatda javob beraman. Aniq nima qiziqtirayotganini yozing.",
    whoAmI: "Men CHIMGAN DARBAZA kurortining avtomatik onlayn-konsyerjiman. Darhol javob beraman: böş uyçalar va narxlar, restoran, tyubing, yöl. Administrator kerak bölsa — quyidagi tugma.",
    contactLine: `Aniqlaştiriş uçun: ${PHONE} yoki Telegram ${HANDLE}`,
  },
  en: {
    button: "👤 Message the administrator",
    start: `Hello{name}! This is CHIMGAN DARBAZA — a mountain resort in Chimgan, 1,700 m up 🏔\n\nI can check free cabins and prices for your dates and tell you about terms for children, the Sazanchik restaurant, tubing and directions. I can send photos, videos and our location.\n\nFor example: “A chalet on 20–21 December, 2 adults and a 6-year-old.”\nWrite in English, Russian or Uzbek.\nAdministrator: ${HANDLE}, ${PHONE}`,
    handover: `Tap the button below — a chat with our administrator ${HANDLE} will open with your question already typed in.`,
    aiFailed: `I can't answer right now. Tap the button below — our administrator ${HANDLE} will reply personally; your question is already typed in.`,
    limit: "It's easier to continue with our administrator: tap the button below, your last question is already typed in.",
    urgent: `Urgent? Call ${PHONE}`,
    nonText: "I can only read text — please type your question. You can send photos or documents to the administrator: button below.",
    photos: "📸 Photos",
    location: "📍 Location",
    choose: "Which photos would you like to see? 📸",
    preview: "CHIMGAN DARBAZA at a glance: cabins, grounds, the tubing hill and the restaurant 🏔 More photos on the buttons below.",
    afterRestaurant: "Ask about the menu and prices — for example, “How much is the plov?” or “What soups do you have?”",
    afterAlbum: "Send your dates and how many of you (children — ages) — I'll check free cabins and prices.",
    videoToo: "There's a video too 🎥",
    noPhotos: "Photos of the yurt are coming soon. For now I can show the glamping, chalet, grounds, tubing hill and restaurant — buttons below.",
    cancel: `To cancel or reschedule, send it in writing to our official Telegram ${HANDLE} (button below — the text is ready) or to WhatsApp ${PHONE}. The deadline counts from the moment you send it there. This chat is not an official channel for cancellations.`,
    draft: "Hello!",
    draftQuestion: "Question:",
    draftDates: "Dates:",
    draftGuests: "Guests:",
    draftCancel: "Hello! I'd like to cancel or reschedule my booking.\nName:\nBooking dates:",
    hello: "Hello{name}! How can I help? Free cabins and prices, the restaurant, tubing, directions, photos, videos and our location.",
    thanks: "You're welcome! Any questions — just write.",
    ack: "Got it. Any questions — just write.",
    switched: "Sure, I'll write in English.",
    offerCabins: "📸 Send photos of the cabins?",
    offerRestaurant: "📸 Send photos of the restaurant?",
    offerPhotosBtn: "📸 Yes, show photos",
    videoBtn: "🎥 Video",
    noVideo: "No video of that yet — here are photos.",
    videoFailed: "The video didn't go through — please try again a bit later.",
    askAgain: "I'll answer right here. What exactly would you like to know?",
    whoAmI: "I'm the automated online concierge of CHIMGAN DARBAZA. I reply right away: free cabins and prices, the restaurant, tubing, directions. Need the administrator? Tap the button below.",
    contactLine: `To confirm details: ${PHONE} or Telegram ${HANDLE}`,
  },
} as const;

/** Узбекский — сменить алфавит: «кириллда ёзинг», «lotinda yozing». */
const SWITCHED_SCRIPT = {
  cyrl: "Albatta, kirill alifbosida yozaman.",
  latn: "Albatta, lotin alifbosida yozaman.",
} as const;

function copy(lang: Lang, key: keyof (typeof COPY)["ru"]): string {
  return COPY[lang][key];
}

/** «Здравствуйте{name}!» → «Здравствуйте, Анна!»; имени нет — «Здравствуйте!». */
function withName(text: string, name?: string): string {
  const n = (name ?? "").replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 32);
  return text.replace("{name}", n ? `, ${n}` : "");
}

/**
 * «Привет», «спасибо», «ок» — тёплый ответ сразу, без ИИ (владелец, 08.12.2026:
 * «сделай более приветливый»). Модель на такое тратила бы 6 000 токенов
 * минутной квоты Groq — общей с сайтом — и 2–5 секунд гостя. Только когда
 * сообщение целиком — приветствие или благодарность: «Здравствуйте, есть
 * шале на субботу?» идёт к консьержу.
 */
const GREETING_RE =
  /^(привет|приветствую|здравствуй|здравствуйте|здрасте|добрый (день|вечер)|доброе утро|доброго (дня|вечера|утра|времени суток)|салам|салам алейкум|ассалому алайкум|assalomu alaykum|assalomu aleykum|assalom|salom|salom aleykum|ассалому алайкум|ассалому алейкум|ассаламу алейкум|ассалам алейкум|ассалом|салом|салом алейкум|hi|hello|hey|good (morning|afternoon|evening))( (всем|друзья|there|everyone))?$/;
const THANKS_RE =
  /^((большое |огромное )?спасибо( большое| огромное| вам)?|спс|благодарю( вас)?|rahmat|raxmat|raxmet|katta rahmat|katta raxmat|rahmat sizga|raxmat sizga|thanks|thank you|thank you very much|thanks a lot|thx)$/;
const ACK_RE = /^(ок|окей|ok|okay|хорошо|понятно|ясно|понял|поняла|ладно|отлично|супер|договорились|yaxshi|tushunarli|xo'p|xop|mayli|got it|fine|great|cool|perfect)$/;

/**
 * «Пиши на русском», «özbekça yozing», «English please» — просьба сменить язык.
 *
 * 08.12.2026: гость с английским Telegram получил приветствие по-английски,
 * написал «пиши на русском» — ИИ ответил голым «Привет! Чем могу помочь?».
 * Теперь — полное приветствие на нужном языке, и язык запоминается. Просьбой
 * считается только фраза о языке и служебные слова: «Есть меню на английском?»
 * — это вопрос о меню.
 */
const LANG_PHRASE: [Lang, RegExp][] = [
  ["ru", /по[- ]?русски|на русск(ом|ий)( язык[еа]?)?|русск(ий|ом) язык[еа]?|in russian|russian|ruscha|rus tilida/],
  // «узбеча гапир» — с пропущенной «к» (владелец, 12.12.2026): кириллица к этому месту уже латиница.
  ["uz", /по[- ]?узбекски|на узбекск(ом|ий)( язык[еа]?)?|узбекск(ий|ом) язык[еа]?|in uzbek|uzbek|o'?zbe?k?cha|uzbe?k?cha|o'?zbek tilida|uzbek tilida/],
  ["en", /по[- ]?английски|на английск(ом|ий)( язык[еа]?)?|английск(ий|ом) язык[еа]?|in english|english|inglizcha|ingliz tilida/],
];
const LANG_FILLER = new Set(
  "пиши пишите напиши напишите говори говорите отвечай отвечайте общайся общайтесь переключись переключитесь перейди перейдите давай давайте можно пожалуйста лучше мне со мной буквами алфавитом алфавите шрифтом please write speak answer reply to me can could you in letters script alphabet yoz yozing yozsangiz yozinglar gapir gapiring gaplash gaplashing javob bering ber iltimos menga men bilan alifbosida alifboda alifbo harflarda harflar bilan ok ок".split(" "),
);

/** Узбекская кириллица — латиницей: так записаны все проверки бота. */
function latinView(text: string): string {
  return isUzbekCyrillic(text) ? uzCyrillicToLatin(text) : text;
}

export function langRequest(text: string): Lang | null {
  const t = normalize(latinView(text)).replace(/[^\p{L}\p{N}' -]+/gu, " ").replace(/\s+/g, " ").trim();
  if (!t || t.length > 50) return null;
  for (const [lang, re] of LANG_PHRASE) {
    if (!re.test(t)) continue;
    const rest = t.replace(re, " ").split(/\s+/).filter((w) => w && !LANG_FILLER.has(w));
    return rest.length ? null : lang;
  }
  return null;
}

/**
 * «Кириллда ёзинг», «lotinda yozing», «пишите кириллицей» — узбекский другим
 * алфавитом (владелец, 12.12.2026: ответ — тем алфавитом, которым пишет гость).
 */
const SCRIPT_PHRASE: ["cyrl" | "latn", RegExp][] = [
  ["cyrl", /кирилл?(ча|да|ица|ицей|ице|ицада)?|kirill?(cha|da|itsa|itsada)?|cyrillic/],
  ["latn", /латиниц(а|ей|е)|лотин(ча|да)?|lotin(cha|da)?|latin(ica|itsa)?/],
];

export function scriptRequest(text: string): "cyrl" | "latn" | null {
  const t = normalize(latinView(text)).replace(/[^\p{L}\p{N}' -]+/gu, " ").replace(/\s+/g, " ").trim();
  if (!t || t.length > 50) return null;
  for (const [script, re] of SCRIPT_PHRASE) {
    if (!re.test(t)) continue;
    const rest = t.replace(re, " ").split(/\s+/).filter((w) => w && !LANG_FILLER.has(w));
    return rest.length ? null : script;
  }
  return null;
}

/** «Да» на предложение прислать фото. */
const YES_RE =
  /^(да|ага|конечно|давайте|давай|хочу|можно|пришлите|присылайте|покажите|ок|окей|хорошо|ha|xa|xop|albatta|mayli|yuboring|ko'rsating|kursating|yaxshi|yes|yeah|yep|sure|please|ok|okay)( (да|пожалуйста|давайте|хочу|конечно|please|iltimos|yuboring|albatta))*$/;

export function saysYes(text: string): boolean {
  if (/^(?:👍|👌|✅)[\u{1F3FB}-\u{1F3FF}]?$/u.test(text.trim())) return true;
  const t = normalize(text).replace(/[^\p{L}\p{N}' ]+/gu, " ").replace(/\s+/g, " ").trim();
  return t.length <= 40 && YES_RE.test(t);
}

/** Что из фото предложить под ответом: домики, о которых шла речь, или ресторан. Юрты без фото — нет. */
export function photoOffer(reply: string): PhotoSet[] {
  const t = normalize(reply);
  const cabins = ([
    ["glamping", /глэмпинг|glemping|glamping|a-?frame/],
    ["cottage", /шале|shale|chalet/],
  ] as const)
    .filter(([, re]) => re.test(t))
    .map(([set]) => set as PhotoSet);
  if (cabins.length) return cabins;
  return /сазанчик|ресторан|restoran|restaurant|sazanchik/.test(t) ? ["restaurant"] : [];
}

/**
 * «Ок, спасибо», «Хорошо, спасибо за информацию», «Спасибо, понятно» — тоже
 * благодарность: проверка 09.12.2026 — такие сообщения уходили к ИИ и тратили
 * ~6 500 токенов общей квоты на «Пожалуйста!». Сообщение целиком из этих слов;
 * «спасибо, а завтрак есть?» — уже вопрос.
 */
const THANKS_WORDS = new Set("спасибо спс благодарю благодарим рахмат rahmat raxmat raxmet thanks thank thx".split(" "));
const ACK_WORDS = new Set("ок окей ok okay хорошо понятно ясно понял поняла поняли ладно отлично супер договорились yaxshi tushunarli xo'p xop mayli got it fine great cool perfect".split(" "));
const POLITE_FILL = new Set("большое огромное вам за информацию ответ ответы помощь подсказку все katta sizga you very much a lot so for the info information help".split(" "));
// Одни эмодзи и знаки (👍, ❤️, 🙏) без вопроса — как «ок».
const ONLY_EMOJI = /^[\p{Extended_Pictographic}\p{Emoji_Modifier}\u200d\ufe0f\s.!)]+$/u;

export function smallTalk(text: string): "hello" | "thanks" | "ack" | null {
  if (ONLY_EMOJI.test(text.trim()) && /\p{Extended_Pictographic}/u.test(text)) return "ack";
  const t = normalize(text).replace(/[^\p{L}\p{N}' ]+/gu, " ").replace(/\s+/g, " ").trim();
  if (!t || t.length > 60) return null;
  if (t.length <= 40 && GREETING_RE.test(t)) return "hello";
  if (t.length <= 40 && THANKS_RE.test(t)) return "thanks";
  if (t.length <= 40 && ACK_RE.test(t)) return "ack";
  const words = t.split(" ");
  const known = (w: string) => THANKS_WORDS.has(w) || ACK_WORDS.has(w) || POLITE_FILL.has(w);
  if (words.every(known) && words.some((w) => THANKS_WORDS.has(w))) return "thanks";
  if (words.every((w) => ACK_WORDS.has(w) || w === "все") && words.some((w) => ACK_WORDS.has(w))) return "ack";
  return null;
}

/**
 * «Вы бот?», «Ты живой человек?», «siz botmisiz?», «are you a bot?» — вопрос,
 * а не просьба позвать человека. Владелец 08.12.2026: честно — «автоматический
 * онлайн-консьерж», и предложить администратора. Раньше «вы живой человек?»
 * ловил wantsHuman и гость получал «С радостью соединю» без ответа (09.12.2026).
 */
const WHO_RU =
  /^(а |скажите |извините |простите )?(вы|ты|это)( (вообще|сейчас|правда|случайно|точно))? (живой |настоящий |реальный )?(человек|бот|робот|ии|нейросеть|искусственный интеллект|программа|автоответчик|чат бот|чатбот)( или (живой )?(бот|робот|человек|ии|программа|автоответчик))?$|^я (общаюсь|переписываюсь|говорю) с (ботом|роботом|человеком|ии|программой)$|^я с (ботом|роботом|человеком|ии|программой) (общаюсь|переписываюсь|говорю)$|^с кем я (общаюсь|переписываюсь|говорю)$/;
const WHO_UZ = /^(siz |bu )?(jonli |haqiqiy )?(bot|robot|odam|inson)(misiz|mi|misan)$/;
const WHO_EN =
  /^(are you|r u|is this|am i (talking|chatting|speaking) (to|with))( a| an)? (real |live )?(bot|robot|human|person|ai|machine|chatbot|real person)( or (a |an )?(bot|human|person|ai|robot))?$|^are you real$/;

export function asksWhoAnswers(text: string): boolean {
  const t = normalize(text).replace(/[^\p{L}\p{N}' ]+/gu, " ").replace(/\s+/g, " ").trim();
  return t.length > 0 && t.length <= 60 && (WHO_RU.test(t) || WHO_UZ.test(t) || WHO_EN.test(t));
}

/**
 * ИИ занят (минутный лимит Groq: два тяжёлых вопроса за минуту в него
 * упираются, проверка на проде 08.12.2026) — одна повторная попытка через
 * 15 секунд. В мессенджере гость видит «печатает…» и подождёт; это лучше,
 * чем «не получается ответить». В тестах — без паузы.
 */
const AI_RETRY_MS = process.env.VITEST ? 0 : 15_000;
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Ссылка в чат @chimgandarbaza с готовым черновиком. Черновик — на языке
 * гостя: приветствие и его последний вопрос (или шаблон отмены).
 */
/**
 * Даты и состав в черновике администратору (Роман, 16.12.2026: «даты и
 * количество персон — главная информация для перевода на менеджера»). Был
 * расчёт — вписаны из него; не было — пустые строки «Даты:», «Гостей:», чтобы
 * гость дописал. undefined — без этих строк.
 */
export type DraftStay = { dates: string; guests: string } | null;

export function adminLink(lang: Lang, question?: string, opts: { cancel?: boolean; stay?: DraftStay } = {}): string {
  const q = question?.trim().replace(/\s+/g, " ") ?? "";
  const clipped = q.length > DRAFT_QUESTION_MAX ? `${q.slice(0, DRAFT_QUESTION_MAX).replace(/\s+\S*$/, "")}…` : q;
  const stay =
    opts.stay === undefined
      ? []
      : [`${copy(lang, "draftDates")} ${opts.stay?.dates ?? ""}`.trim(), `${copy(lang, "draftGuests")} ${opts.stay?.guests ?? ""}`.trim()];
  const draft = opts.cancel
    ? copy(lang, "draftCancel")
    : [copy(lang, "draft"), ...stay, clipped ? `${copy(lang, "draftQuestion")} ${clipped}` : ""].filter(Boolean).join("\n");
  return `${contacts.telegram}?text=${encodeURIComponent(draft)}`;
}

function adminKeyboard(lang: Lang, question?: string, opts: { cancel?: boolean; stay?: DraftStay } = {}) {
  return { inline_keyboard: [[{ text: copy(lang, "button"), url: adminLink(lang, question, opts) }]] };
}

/**
 * Кнопки под приветствием и ответами — нет никаких (владелец, 08.12.2026).
 *
 * «Написать администратору» под каждым ответом убрана первой («убери»),
 * следом — «📸 Фото» и «📍 Локация»: «только после того как попросят». Фото и
 * локацию бот шлёт по просьбе словами, а фото домиков сам предлагает строкой
 * под ответом (photoOffer). Кнопка к администратору остаётся там, где она и
 * есть ответ: отмена или перенос брони (здесь — с шаблоном), зов
 * администратора, ИИ не ответил, фото или голосовое (toAdmin, adminKeyboard).
 * Старые сообщения с кнопками m:photos / m:loc по-прежнему работают (onButton).
 */
export function mainKeyboard(lang: Lang, question?: string, opts: { cancel?: boolean } = {}) {
  return opts.cancel ? { inline_keyboard: [[{ text: copy(lang, "button"), url: adminLink(lang, question, opts) }]] } : undefined;
}

const PHOTO_SETS: PhotoSet[] = ["glamping", "cottage", "yurt", "territory", "tubing", "restaurant"];

function photoKeyboard(lang: Lang) {
  const btn = (set: PhotoSet) => ({ text: SET_TITLE[set][lang], callback_data: `ph:${set}` });
  return {
    inline_keyboard: [
      [btn("glamping"), btn("cottage"), btn("yurt")],
      [btn("territory"), btn("tubing")],
      [btn("restaurant")],
    ],
  };
}

// ── что просит гость ──────────────────────────────────────────────────────────

/** Нижний регистр, ё → е, апострофы — к одному, новая латиница — к старой (köçir → ko'chir). */
function normalize(text: string): string {
  return toOldUzbek(text.toLowerCase().replace(/ё/g, "е").replace(/[‘’ʻ`]/g, "'"));
}

const ALONE =
  /^(живой |живого |настоящий |real |live |jonli )?(человек|оператор|администратор|админ|менеджер|сотрудник|operator|administrator|admin|menejer|xodim|odam|inson|human|person|agent|manager|staff)( пожалуйста| please| iltimos| kerak| нужен| нужна)?$/u;

/**
 * Гость просит живого человека.
 *
 * Не любое упоминание: «во сколько работает администратор?» — вопрос к ИИ, а
 * «домик на 4 человека» и «4 odam uchun uycha kerak» — тем более. Нужна просьба
 * рядом со словом («позовите администратора», «поговорить с человеком») или
 * сообщение из одного этого слова («оператор», «admin please»).
 */
export function wantsHuman(text: string): boolean {
  const t = normalize(text);
  const bare = t.replace(/[^\p{L}\p{N}' ]+/gu, " ").replace(/\s+/g, " ").trim();
  if (ALONE.test(bare)) return true;
  return (
    // ru
    /(позов|позвать|соедин|переключ|переведите|свяжите|связаться|поговорить|пообщаться|дайте|нужен|нужна|хочу)[^.?!\n]{0,30}(оператор|администратор|админ|менеджер|сотрудник)/.test(t) ||
    /(с|со) (живым )?(оператором|администратором|админом|менеджером|сотрудником)[^.?!\n]{0,20}(поговорить|связаться|пообщаться|соедин)/.test(t) ||
    /(^|\s)со? (живым |настоящим |реальным )?человеком/.test(t) ||
    /(живо(й|го|му)|настоящ(ий|его|ему)|реальн(ый|ого|ому)) человек/.test(t) ||
    /(позовите|позвать|дайте|переключите на|переведите на) (живого |настоящего )?человека/.test(t) ||
    // uz
    /(operator|administrator|admin|menejer|xodim)[^.?!\n]{0,30}(bilan|kerak|chaqir|gaplash|bog'la|ulang)/.test(t) ||
    /(chaqiring|ulab bering|ulang)[^.?!\n]{0,30}(operator|administrator|admin|menejer|xodim)/.test(t) ||
    /(jonli|haqiqiy|tirik) (odam|inson)|(odam|inson) bilan (gaplash|bog'lan|yozish)/.test(t) ||
    // en
    /(talk|speak|chat) (to|with) (a |an |the |some )?(real |live )?(human|person|operator|agent|manager|staff|someone|admin)/.test(t) ||
    /(connect|transfer|put) me (through )?(to|with)/.test(t) ||
    /\b(real|live) (person|human|agent)\b|\bhuman (agent|operator|please)\b/.test(t) ||
    // «Перезвоните мне» (прогон 14.12.2026): бот не звонит — кнопка к администратору с вопросом и номер.
    /(перезвоните|перезвонить мне|позвоните (мне|нам)|наберите (меня|мне|нас)|свяжитесь со мной|можете (мне )?позвонить)/.test(t) ||
    /(menga (qo'ng'iroq|telefon|aloqaga)|qo'ng'iroq qilib (yuboring|bering)|qayta qo'ng'iroq|aloqaga chiqing)/.test(t) ||
    /\b(call me|call us|give me a call|call (me )?back)\b/.test(t)
  );
}

/**
 * Гость просит отменить или перенести бронь, а не спрашивает про правила:
 * «какие условия отмены?» и «хочу узнать правила переноса» сюда не попадают.
 */
export function isCancelRequest(text: string): boolean {
  const t = normalize(text);
  if (/(услови|правил|можно ли|какие|сколько вернут|что будет|qoida|shart|rules|policy|terms)/.test(t)) return false;
  // «Перенести заезд на час позже» — про время заезда, а не про перенос брони.
  if (/перен[а-я]*\s+(заезд|выезд|приезд)[^.?!\n]{0,25}(час|утр|вечер|обед)/.test(t)) return false;
  return (
    /(хочу|хотим|хотел|хотела|хотели|прошу|просим|нужно|надо|придется|вынужден[аы]?|давайте)[^.?!\n]{0,30}(отмен|перенес|перенос|аннулир|вернуть (деньги|предоплат))/.test(t) ||
    /(^|[^\p{L}])(отмените|перенесите|аннулируйте|отменяю|отменяем|переносим)([^\p{L}]|$)/u.test(t) ||
    /bekor qil(moqchi|ing|amiz|aman|ib bering)|ko'chir(moqchi|ing|ib bering|amiz)|qaytarib bering/.test(t) ||
    /(want|need|would like|have) to (cancel|reschedule|change the date|move)|please (cancel|reschedule)|cancel my (booking|reservation)/.test(t)
  );
}

/**
 * Канал — Telegram: бот — справочная курорта, а не путь на сайт (владелец,
 * 09.12.2026). Прод: на «да примите заявку» консьерж ответил «оформите через
 * наш сайт, перейдите по ссылке». Заявку на бронь принимает сам бот (анкета);
 * ссылки на сайт вырезает код (dropSiteLinks), правовые — только по просьбе.
 */
/**
 * Как отвечает менеджер — по перепискам бизнес-аккаунта 04–12.12.2026
 * (владелец: «мне нужно чтобы ты отвечал как менеджер»). Только приёмы и
 * факты: имён, телефонов и реквизитов гостей здесь нет. Номер карты бот не
 * даёт никогда — его даёт администратор.
 */
export const MANAGER_NOTE =
  "КАК ОТВЕЧАЕТ МЕНЕДЖЕР — отвечай так же:\n" +
  "- Чего-то не хватает для ответа — один короткий вопрос: «На какую дату?», «Сколько вас?». Цена — числом в первой строке, без вступления.\n" +
  // Полная выгрузка бизнес-аккаунта (≈3 000 гостевых чатов, 08–12.2026): порядок вопросов менеджера.
  "- Уточняй в порядке менеджера: даты → сколько взрослых и возраст детей → какой домик. Спрашивай только недостающее и одним сообщением: «На какие даты и сколько вас? Дети есть — сколько лет?»\n" +
  "- В сообщении несколько вопросов — ответь на каждый, по короткой строке. Не отвечай одной ссылкой и не отправляй звонить ради того, что знаешь сам.\n" +
  "- После цены — одной строкой, что входит: завтрак, парковка, Wi-Fi, спуск на тюбинге каждому гостю. Обед и ужин — отдельно, в ресторане. В разговоре — один раз, не под каждой ценой.\n" +
  "- «Скидку дадите?», «подешевле?», «келиштиринг» — цена фиксированная, других скидок, кроме действующих акций, нет. Гость под акцию попадает (день рождения рядом с датами, бронь заранее) — назови её. Не спорь и не обещай «спрошу скидку».\n" +
  "- «Почему дороже, чем 1,5 млн?», «в рекламе был 1 млн за ночь», «раньше было дешевле» — цена зависит от дня недели и сезона: пятница и суббота дороже будней, старый прайс или пост в Instagram мог устареть; «1 млн за ночь» — это акция 2+1 (её условия и сроки — в справке об акциях). Посчитай его даты и назови сумму.\n" +
  "- «Оплачу на месте», «без предоплаты», «можно меньше?», «подержите до завтра» — бронь закрепляется только предоплатой; исключения решает администратор: прими заявку и ничего не обещай.\n" +
  `- «Оставил заявку на сайте — никто не связался», «бронь есть?» — заявка ещё не бронь: бронь подтверждает администратор после предоплаты, он свяжется по заявке; если срочно — ${PHONE}.\n` +
  "- «Приедем без брони — место будет?» — гарантировать не можем, лучше забронировать заранее; свободные домики на его даты покажет расчёт.\n" +
  "- Мест на даты нет — не заканчивай на этом: сразу предложи другой тип домика или ближайшие свободные даты из расчёта.\n" +
  `- В домике что-то не так (холодно, нет воды, не работает) — коротко извинись и дай ${PHONE}: дежурный администратор решит сразу.\n` +
  "- Подтверждения — одной фразой: «Да, верно.», «Хорошо, ждём вас.»\n" +
  `- «Можно позвонить сейчас?» — «Да, конечно, на связи 24/7» и номер ${PHONE}. Гость не дозвонился или пишет, что номер выключен, — дай второй номер ${PHONE2}.\n` +
  "- «Какой домик нам дали?», «покажите наш номер» — конкретный домик определяется при заселении.\n" +
  "- Пара, брак, «можно ли с девушкой / с женой без штампа / со второй женой» — нужны паспорта или ID-карты всех гостей, свидетельство о браке не нужно. Семейное положение не обсуждай и не оценивай.\n" +
  "- Шале — на 4 гостей; на двоих — глэмпинг (A-frame) или юрта. Просят «шале на двоих» — назови цену шале и вариант на двоих.\n" +
  "- Номер карты и реквизиты не называй и не придумывай: их даёт администратор после заявки. Гость пишет, что оплатит позже или частями, — прими заявку, оплату подтвердит администратор.\n" +
  "- Даты списком («16 17 18», «12-13 с ночёвкой») гости называют НОЧАМИ: 16, 17, 18 — три ночи, выезд 19-го. «С 20 до 23 декабря» — выезд 23-го. В ответе назови даты заезда и выезда — гость поправит, если понял иначе.\n" +
  "- Цена — итог за все ночи и для скольких гостей: «3 ночи — <итог> сум, 6 гостей». Даты по одной не перечисляй — ни свободные, ни цены по ночам (Роман, 16.12.2026). Цены — только из расчёта check_availability.\n" +
  "- Гостей больше базовой вместимости — дополнительное место: матрас, его приносят в домик; доплата за место — по правилам.\n" +
  "- «Не холодно зимой?» — «Тепло»: в шале тёплый пол, в глэмпинге обогрев.\n" +
  "- «Что показать при заезде?» — на ресепшене достаточно назвать имя и фамилию: оформят и проводят до домика.\n" +
  "- Дорога зимой — на машине доехать можно, дорогу расчищают каждый день; про погоду в день заезда точно скажет администратор.";

const TELEGRAM_NOTE =
  "КАНАЛ — TELEGRAM: ты справочная курорта, отвечай сам. На сайт не отправляй и ссылок на сайт chimgandarbaza.uz не давай; ссылки на оферту, политику и правила отмены — только если гость сам попросил ссылку или документ. Заявку на бронь принимает этот чат: после расчёта цены гостю предложат оставить заявку, данные соберёт форма; оформлять заявку или уточнять детали в @chimgandarbaza или по телефону не отправляй, телефон — только строкой «Для полного уточнения…» в конце или когда гость сам просит номер и хочет позвонить. Хочет забронировать — посчитай цену на его даты (check_availability), нет дат — спроси даты и сколько гостей.\n" +
  // Прогон 14.12.2026 (владелец: «не занудой»): ответ с ценой разрастался до 8–10 строк —
  // цены, что входит, предоплата, правила отмены, дети, телефон и предложение заявки.
  // Строку владельца «Для полного уточнения…» (12.12.2026) и условия отмены в
  // ответе с ценой (Роман, 10.12.2026, п. 2) не трогаем — убрана только предоплата.
  "ОТВЕТ С ЦЕНОЙ В TELEGRAM (главнее общего правила про prepay): цены по домикам → одной строкой, что входит (только в первом ответе с ценой в разговоре) → условия отмены из terms одной короткой фразой. Суммы предоплаты (prepay) не расписывай — бот покажет их в заявке до согласия гостя; гость спросил про оплату — тогда отвечай полностью.\n" +
  // Владелец, 12.12.2026: «меньше вежливости, ответы чуть короче».
  "СТИЛЬ: коротко и по делу — обычно 2–4 короткие строки; подробно — только если гость сам попросил. Без вступлений и лишней вежливости: без «Спасибо за вопрос», «С удовольствием», «Отличный выбор», «Будем рады видеть вас», без «пожалуйста» в каждой фразе; не больше одного эмодзи. Не пересказывай вопрос гостя и не повторяй одно и то же разными словами.\n" +
  // Владелец, 12.12.2026: «ломаный» текст — промахи по клавишам, кириллица и латиница.
  "ТЕКСТ ГОСТЯ: он пишет с телефона — опечатки, пропущенные и лишние буквы, слова слитно, кириллица вперемешку с латиницей, транслит. Понимай по смыслу; ошибки не поправляй и не упоминай, переспрашивай, только если смысл правда неясен.\n" +
  // Переписки бизнес-аккаунта @chimgandarbaza 11–12.12.2026 — как отвечает менеджер.
  MANAGER_NOTE;

const CANCEL_NOTE =
  "ГОСТЬ ХОЧЕТ ОТМЕНИТЬ ИЛИ ПЕРЕНЕСТИ БРОНЬ. Ты консьерж: отменить или перенести бронь не можешь и отмену не подтверждаешь. Коротко назови, что положено по правилам отмены для его срока. Куда отправить отмену, скажет следующий абзац — сам каналы не перечисляй.";

// ── состояние чатов ───────────────────────────────────────────────────────────

type ChatState = {
  history: ChatMsg[];
  at: number;
  answers: number[];
  nonTextAt: number;
  lang: Lang;
  /** Последний вопрос по существу — он уйдёт в черновик администратору. */
  question?: string;
  /** Сообщения без ответа: гость пишет тремя подряд — ответ один, на все три. */
  pending: string[];
  /** Растёт с каждым сообщением: ответ на устаревшую пачку не отправляется. */
  gen: number;
  firstAt: number;
  timer?: ReturnType<typeof setTimeout>;
  waiters: (() => void)[];
  restarts: number;
  from?: TgUser;
  /** Язык, который гость попросил сам («пиши на русском»), — для /start и текстов бота. */
  prefLang?: Lang;
  /** Узбекский — кириллицей: гость пишет кириллицей или попросил (владелец, 12.12.2026). */
  cyr: boolean;
  prefCyr?: boolean;
  /** Гость пишет кириллицей без ў қ ғ ҳ (русской раскладкой) — и бот так же, как менеджер. */
  cyrPlain?: boolean;
  /** Когда язык разговора последний раз был ясен из текста гостя: «ха», «ok» его не меняют. */
  langAt: number;
  /** Язык ответа решён ботом (false — латиница без признаков: язык выберет модель). */
  langForced: boolean;
  /** Предложение под последним ответом: «Хотите, пришлю фото домиков?» — ждём «да». */
  offer?: { sets: PhotoSet[]; at: number };
  offeredAt: number;
  photosSent: boolean;
  /** Видео каких домиков уже отправлены — кнопку «🎥 Видео» под их фото больше не показываем. */
  videosSent?: PhotoSet[];
  /** Бот уже поздоровался (/start, «привет») — ИИ второй раз не здоровается. */
  greetedAt: number;
  /**
   * Последний расчёт с ценами — по нему гость оставляет заявку. party — гость
   * сам назвал состав (и он совпал с расчётом): без этого заявку не берём.
   */
  quote?: { meta: BookingMeta; at: number; party: boolean };
  /** Под последним ответом было «Хотите, приму заявку на бронь?» — ждём «да». */
  bookOfferAt: number;
  /** Анкета заявки: пока она открыта, сообщения гостя не идут к ИИ. */
  booking?: BookingDraft;
  /** Чат основного аккаунта @chimgandarbaza — не гость: в журнал переписок не пишем. */
  staff?: boolean;
};

const chats = new Map<number, ChatState>();

function chat(chatId: number): ChatState {
  let s = chats.get(chatId);
  if (!s) {
    s = {
      history: [],
      at: 0,
      answers: [],
      nonTextAt: 0,
      lang: "ru",
      cyr: false,
      langAt: 0,
      langForced: true,
      pending: [],
      gen: 0,
      firstAt: 0,
      waiters: [],
      restarts: 0,
      offeredAt: 0,
      photosSent: false,
      greetedAt: 0,
      bookOfferAt: 0,
    };
    chats.set(chatId, s);
    if (chats.size > 500) {
      const oldest = [...chats.entries()].sort((a, b) => a[1].at - b[1].at)[0];
      if (oldest) chats.delete(oldest[0]);
    }
  }
  return s;
}

/**
 * Сообщения одного чата — строго по очереди. Гость часто пишет тремя
 * сообщениями подряд; без очереди три ответа ИИ пришли бы вперемешку и без
 * истории друг друга. Разные чаты друг друга не ждут.
 */
const queues = new Map<number, Promise<void>>();

function enqueue(chatId: number, task: () => Promise<void>): Promise<void> {
  const prev = queues.get(chatId) ?? Promise.resolve();
  const run = prev.then(task).catch((e) => console.error("[assistant-bot] handler error:", e));
  queues.set(chatId, run);
  void run.finally(() => {
    if (queues.get(chatId) === run) queues.delete(chatId);
  });
  return run;
}

/**
 * Несколько сообщений подряд — один ответ на все (владелец, 08.12.2026).
 *
 * Гость пишет «на завтра есть свободные номера?», «и по чем стоит», «и опиши
 * каждый номер» — тремя сообщениями за минуту. Раньше каждое шло к ИИ по
 * очереди и гость получал три ответа, причём первый — без третьего вопроса.
 *
 * Теперь ответ начинается после QUIET_MS тишины (но не позже MAX_WAIT_MS от
 * первого сообщения), и все накопленные сообщения идут к ИИ одним вопросом.
 * Если гость дописал, пока ИИ думал, готовый ответ не отправляется — ИИ
 * отвечает заново на всё сразу (не больше MAX_RESTARTS раз подряд, иначе
 * гость, пишущий без остановки, не получил бы ответа вовсе).
 */
const QUIET_MS = process.env.VITEST ? 0 : 5_000;
const MAX_WAIT_MS = 20_000;
const MAX_RESTARTS = 2;

function collect(m: TgMessage, text: string): Promise<void> {
  const chatId = m.chat.id;
  const s = chat(chatId);
  const now = Date.now();
  if (!s.pending.length) s.firstAt = now;
  // Не та раскладка («ghbdtn»), буквы-двойники («шалe») — до разбора и до модели.
  s.pending.push(cleanGuestText(text));
  s.gen++;
  s.from = m.from;
  if (s.timer) clearTimeout(s.timer);
  const wait = Math.max(0, Math.min(QUIET_MS, s.firstAt + MAX_WAIT_MS - now));
  // «Печатает…» сразу, а не после окна тишины: 5 секунд без признаков жизни
  // гость принимает за «бот завис» (владелец, 10.12.2026: «отвечает долго»).
  if (wait > 0) void tg("sendChatAction", { chat_id: chatId, action: "typing" });
  return new Promise((resolve) => {
    s.waiters.push(resolve);
    s.timer = setTimeout(() => {
      s.timer = undefined;
      const waiters = s.waiters.splice(0);
      void enqueue(chatId, () => flush(chatId)).finally(() => waiters.forEach((r) => r()));
    }, wait);
  });
}

async function flush(chatId: number): Promise<void> {
  const s = chat(chatId);
  if (!s.pending.length) return;
  const count = s.pending.length;
  const gen = s.gen;
  const current = () => s.gen === gen || s.restarts >= MAX_RESTARTS;
  const done = await respond(chatId, s.pending.join("\n"), s.from, current);
  if (!done) {
    // Гость дописал — пачка остаётся, её подхватит flush нового сообщения.
    s.restarts++;
    return;
  }
  s.pending.splice(0, count);
  s.restarts = 0;
  if (s.pending.length) s.firstAt = Date.now();
}

/** Для тестов: забыть всё состояние модуля. */
export function resetAssistantBotState(): void {
  for (const s of chats.values()) if (s.timer) clearTimeout(s.timer);
  chats.clear();
  queues.clear();
  resetOrdersLink();
}

// ── разметка ответа ───────────────────────────────────────────────────────────

const LINK = /\[([^\]\n]{1,200})\]\(([^)\s]{1,500})\)/g;

function plain(s: string): string {
  return esc(
    s
      .replace(/\*\*([^*\n]+)\*\*/g, "$1")
      .replace(/^#{1,6}\s+/gm, "")
      .replace(/`([^`\n]*)`/g, "$1"),
  );
}

function link(label: string, url: string): string {
  const href = url.startsWith("/") ? SITE + url : url;
  if (/^tel:/i.test(href)) {
    // Telegram не открывает tel:-ссылки — номер пишем текстом, он сам станет нажимаемым.
    // Без пробелов — так номер нажимается (владелец, 12.12.2026).
    const num = href.slice(4).replace(/[^\d+]/g, "");
    return esc(label.replace(/\D/g, "") === num.replace(/\D/g, "") ? num : `${label}: ${num}`);
  }
  if (!/^(https?:|tg:)/i.test(href)) return esc(label);
  return `<a href="${esc(href).replace(/"/g, "&quot;")}">${esc(label)}</a>`;
}

/**
 * Ответ консьержа (Markdown-ссылки сайта) — в HTML для Telegram: ссылки
 * сайта становятся полными, «позвонить» — номером, прочая разметка снимается.
 */
export function toTelegramHtml(reply: string): string {
  const text = reply.length > 3500 ? `${reply.slice(0, 3500).replace(/\s+\S*$/, "")} …` : reply;
  let out = "";
  let last = 0;
  for (const m of text.matchAll(LINK)) {
    const at = m.index ?? 0;
    out += plain(text.slice(last, at)) + link(m[1], m[2]);
    last = at + m[0].length;
  }
  return (out + plain(text.slice(last))).trim();
}

// ── обработка ─────────────────────────────────────────────────────────────────

/**
 * Гость пишет по-узбекски кириллицей — всё, что ему уходит, кириллицей: ответ
 * консьержа, тексты бота, подписи кнопок (владелец, 12.12.2026: «использование
 * только 1 алфавита»). Внутри бот и модель работают латиницей.
 */
function forGuest(chatId: number, text: string): string {
  const s = chats.get(chatId);
  return s?.lang === "uz" && s.cyr ? cyrillicFor(s, text) : text;
}

function cyrillicFor(s: ChatState, text: string): string {
  const cyr = toUzbekCyrillic(text);
  return s.cyrPlain ? plainUzbekCyrillic(cyr) : cyr;
}

/**
 * Пишем, как пишет гость: с ў қ ғ ҳ или русской раскладкой без них. Так отвечает
 * менеджер в бизнес-аккаунте (переписки 11–12.12.2026). Короткое «ха» манеру не
 * меняет.
 */
function noteCyrillicStyle(s: ChatState, text: string): void {
  const style = uzCyrillicStyle(text);
  if (style) s.cyrPlain = style === "plain";
}

type Btn = { text: string } & Record<string, unknown>;
function keyboardForGuest(chatId: number, keyboard?: object): object | undefined {
  const s = chats.get(chatId);
  if (!keyboard || !(s?.lang === "uz" && s.cyr)) return keyboard;
  const k = keyboard as { inline_keyboard?: Btn[][]; keyboard?: Btn[][] };
  const rows = (r?: Btn[][]) => r?.map((row) => row.map((b) => ({ ...b, text: cyrillicFor(s, b.text) })));
  return { ...k, ...(k.inline_keyboard ? { inline_keyboard: rows(k.inline_keyboard) } : {}), ...(k.keyboard ? { keyboard: rows(k.keyboard) } : {}) };
}

async function send(chatId: number, html: string, keyboard?: object): Promise<void> {
  const markup = keyboardForGuest(chatId, keyboard);
  const text = forGuest(chatId, html);
  const r = await tg("sendMessage", {
    chat_id: chatId,
    text,
    parse_mode: "HTML",
    link_preview_options: { is_disabled: true },
    ...(markup ? { reply_markup: markup } : {}),
  });
  const plainText = journalText(text, markup);
  logBot(chatId, r === null ? `⚠️ Не доставлено гостю:\n${plainText}` : plainText, r === null ? "failed" : undefined);
}

// ── журнал переписок (владелец, 14.12.2026) ───────────────────────────────────

/** Ответ бота или событие — в журнал переписок (journal-site/). Чат основного аккаунта не пишем. */
function logBot(chatId: number, text: string, kind?: JournalKind, who: JournalWho = "bot"): void {
  const s = chats.get(chatId);
  if (s?.staff) return;
  const lang = s ? (s.lang === "uz" && s.cyr ? "uz-cyrl" : s.lang) : undefined;
  journal({ chatId, who, text, kind, lang });
}

function fullName(u?: TgUser): string {
  return [u?.first_name, u?.last_name].filter(Boolean).join(" ").trim();
}

/** Что прислал гость — текстом для журнала: фото, голосовое и стикер тоже видны. */
export function guestJournalText(m: TgMessage): string {
  const caption = (m.caption ?? "").trim();
  if (m.contact) return `📱 Номер телефона: ${m.contact.phone_number}`;
  const kind = m.photo
    ? "📷 Фото"
    : m.video
      ? "🎥 Видео"
      : m.video_note
        ? "🎥 Видеосообщение"
        : m.voice
          ? "🎤 Голосовое"
          : m.audio
            ? "🎵 Аудио"
            : m.sticker
              ? `Стикер ${m.sticker.emoji ?? ""}`.trim()
              : m.document
                ? "📎 Файл"
                : m.location
                  ? "📍 Геопозиция"
                  : "";
  if (kind) return caption ? `${kind}: ${caption}` : `[${kind}]`;
  return (m.text ?? "").trim() || caption || "[сообщение без текста]";
}

/** Подпись нажатой кнопки — из разметки сообщения, к которому она была. */
function buttonLabel(cq: NonNullable<AssistantUpdate["callback_query"]>): string {
  const b = cq.message?.reply_markup?.inline_keyboard?.flat().find((x) => x.callback_data === cq.data);
  return b?.text?.trim() || cq.data || "кнопка";
}

function logGuest(chatId: number, from: TgUser | undefined, text: string): void {
  const s = chat(chatId);
  s.staff = isOrdersAccount(from?.username);
  if (s.staff) return;
  journal({ chatId, who: "guest", text, name: fullName(from), username: from?.username });
}

/** Убрать кнопки под сообщением, на которое уже ответили. */
async function dropButtons(chatId: number, messageId?: number): Promise<void> {
  if (messageId) await tg("editMessageReplyMarkup", { chat_id: chatId, message_id: messageId, reply_markup: { inline_keyboard: [] } });
}

// ── фото и локация ────────────────────────────────────────────────────────────

/** Альбом до 10 кадров; подпись — у первого, Telegram покажет её под альбомом. */
async function sendAlbum(chatId: number, photos: { url: string }[], text: string): Promise<boolean> {
  if (!photos.length) return false;
  const caption = forGuest(chatId, text);
  const ok =
    photos.length === 1
      ? (await tg("sendPhoto", { chat_id: chatId, photo: photos[0].url, caption })) !== null
      : (await tg("sendMediaGroup", {
          chat_id: chatId,
          media: photos.slice(0, 10).map((p, i) => ({ type: "photo", media: p.url, ...(i === 0 ? { caption } : {}) })),
        })) !== null;
  const what = `📷 Фото (${Math.min(photos.length, 10)})${caption ? `: ${caption}` : ""}`;
  logBot(chatId, ok ? what : `⚠️ Не отправились ${what}`, ok ? "media" : "failed");
  return ok;
}

/** «🎥 Видео — Шале» под альбомом: у этих домиков есть ролик, а гость его ещё не видел. */
function videoKeyboard(chatId: number, sets: PhotoSet[]) {
  const s = chat(chatId);
  const left = sets.filter((x) => hasVideo(x) && !s.videosSent?.includes(x));
  if (!left.length) return undefined;
  return {
    inline_keyboard: [left.map((x) => ({ text: `${copy(s.lang, "videoBtn")} — ${SET_TITLE[x][s.lang]}`, callback_data: `vd:${x}` }))],
  };
}

type Follow = "afterAlbum" | "afterRestaurant";

/**
 * Фото по просьбе гостя. Без названия, чего именно, — короткая подборка
 * (по два кадра глэмпинга, шале, территории и горки) и кнопки выбора; с
 * названием — альбом этого домика или места. Больше двух альбомов за раз не
 * шлём: двадцать фотографий подряд — это уже спам.
 *
 * Строку после альбома («напишите даты…») отправляет сама, если follow; иначе
 * возвращает, какую — sendMedia пошлёт одну на фото и видео вместе.
 */
async function sendPhotos(chatId: number, sets: PhotoSet[], follow = true): Promise<Follow | null> {
  const s = chat(chatId);
  const data = await readOverrides();
  void tg("sendChatAction", { chat_id: chatId, action: "upload_photo" });

  if (sets.length === 0) {
    const preview = (["glamping", "cottage", "territory", "tubing", "restaurant"] as PhotoSet[]).flatMap((set) =>
      photosFor(set, s.lang, data).slice(0, 2),
    );
    await sendAlbum(chatId, preview, copy(s.lang, "preview"));
    await send(chatId, esc(copy(s.lang, "choose")), photoKeyboard(s.lang));
    return null;
  }

  let sent = false;
  for (const set of sets.slice(0, 2)) {
    const photos = photosFor(set, s.lang, data);
    if (!photos.length) {
      await send(chatId, esc(copy(s.lang, "noPhotos")), photoKeyboard(s.lang));
      continue;
    }
    sent = (await sendAlbum(chatId, photos, albumCaption(set, s.lang))) || sent;
  }
  if (!sent) return null;
  s.photosSent = true;
  const next: Follow = sets.every((x) => x === "restaurant") ? "afterRestaurant" : "afterAlbum";
  if (follow) await followUp(chatId, next, sets);
  return next;
}

/**
 * Строка после фото и видео. Цену гость уже получил — «напишите даты» ему
 * ни к чему: остаётся только кнопка ролика, если она есть.
 */
async function followUp(chatId: number, kind: Follow, sets: PhotoSet[] | null, quiet = false): Promise<void> {
  const s = chat(chatId);
  const keyboard = sets ? videoKeyboard(chatId, sets.slice(0, 2)) : undefined;
  const quoted = Boolean(s.quote) && Date.now() - s.quote!.at < HISTORY_TTL_MS;
  // quiet — консьерж только что ответил (и сам спросил даты): вторая просьба о датах — повтор.
  if ((quoted || quiet) && kind === "afterAlbum") {
    if (keyboard) await send(chatId, esc(copy(s.lang, "videoToo")), keyboard);
    return;
  }
  await send(chatId, esc(copy(s.lang, kind)), keyboard);
}

/**
 * Telegram отдаёт file_id отправленного ролика: повторно шлём по нему —
 * мгновенно и без повторного скачивания 15–20 МБ с сервера.
 */
const videoIds = new Map<string, string>();

async function sendVideo(chatId: number, v: Video): Promise<boolean> {
  const r = await tg<{ video?: { file_id?: string } }>(
    "sendVideo",
    {
      chat_id: chatId,
      video: videoIds.get(v.url) ?? v.url,
      caption: forGuest(chatId, v.caption),
      supports_streaming: true,
      width: 720,
      height: 1280,
    },
    60_000,
  );
  if (r?.video?.file_id) videoIds.set(v.url, r.video.file_id);
  const what = `🎥 Видео: ${forGuest(chatId, v.caption)}`;
  logBot(chatId, r !== null ? what : `⚠️ Не отправилось ${what}`, r !== null ? "media" : "failed");
  return r !== null;
}

/**
 * Ролики по просьбе гостя: обход шале, обход глэмпинга, спуск с горки. Без
 * названия — оба домика. Ролика нет (юрта, ресторан, территория) — missing:
 * вместо него фото.
 */
async function sendVideos(chatId: number, sets: PhotoSet[]): Promise<{ sent: boolean; missing: PhotoSet[] }> {
  const s = chat(chatId);
  const want = sets.length ? sets.slice(0, 2) : (["cottage", "glamping"] as PhotoSet[]);
  void tg("sendChatAction", { chat_id: chatId, action: "upload_video" });
  let sent = false;
  const missing: PhotoSet[] = [];
  for (const set of want) {
    const clips = videosFor(set, s.lang);
    let ok = false;
    for (const v of clips) ok = (await sendVideo(chatId, v)) || ok;
    if (ok) s.videosSent = [...(s.videosSent ?? []), set];
    // Ролика нет или Telegram его не принял — фото этого домика вместо него.
    else missing.push(set);
    sent = ok || sent;
  }
  return { sent, missing };
}

/**
 * Локация, видео и фото по одной просьбе — и одна строка после них
 * («напишите даты…»), а не по строке на каждый альбом и ролик.
 */
async function sendMedia(
  chatId: number,
  req: { location: boolean; photos: PhotoSet[] | null; videos: PhotoSet[] | null },
  afterAnswer = false,
): Promise<void> {
  const s = chat(chatId);
  if (req.location) await sendLocation(chatId);
  let photos = req.photos;
  let follow: Follow | null = null;
  if (req.videos) {
    // «Шале фото и видео» — шале; «видео есть?» — оба домика.
    const r = await sendVideos(chatId, req.videos.length ? req.videos : (req.photos ?? []));
    if (r.sent) follow = "afterAlbum";
    const extra = r.missing.filter((x) => !photos?.includes(x));
    if (extra.length) {
      await send(chatId, esc(copy(s.lang, "noVideo")));
      photos = [...(photos ?? []), ...extra];
    }
  }
  if (photos) {
    // Подборка без названия (photos = []) заканчивается кнопками выбора — своя строка не нужна.
    const f = await sendPhotos(chatId, photos, false);
    if (photos.length === 0) return;
    follow = f ?? follow;
  }
  if (follow) await followUp(chatId, follow, photos, afterAnswer);
}

/** Точка на карте (карточка места в Telegram) и маршрут в Яндекс и Google. */
async function sendLocation(chatId: number): Promise<void> {
  const s = chat(chatId);
  const { latitude, longitude } = coordinates();
  const venue = await tg("sendVenue", {
    chat_id: chatId,
    latitude,
    longitude,
    title: "CHIMGAN DARBAZA",
    address: forGuest(chatId, contacts.address[s.lang]),
  });
  logBot(chatId, venue !== null ? "📍 Точка на карте" : "⚠️ Не отправилась точка на карте", venue !== null ? "media" : "failed");
  await send(chatId, esc(LOCATION_TEXT[s.lang]), mapKeyboard(s.lang));
}

/**
 * Строка «Для полного уточнения можете позвонить на номер …» — в Telegram
 * номером без пробелов и с официальным Telegram (владелец, 12.12.2026:
 * «номер прописать без пробелов, чтобы сразу был доступ вызова, + добавить
 * ссылку на тг»). Номер, который модель написала с пробелами, — тоже слитно.
 */
const OWNER_LINE_RE = new RegExp(`[«"]?[ \\t]*(?:${DISCLAIMER_ANY.source})[^\\n]*`, "gi");
const PHONE_SPACED = /\+?998[\s\-()]*(\d{2})[\s\-)]*(\d{3})[\s-]*(\d{2})[\s-]*(\d{2})(?!\d)/g;

export function withContactLine(reply: string, lang: Lang): string {
  return reply.replace(OWNER_LINE_RE, copy(lang, "contactLine")).replace(PHONE_SPACED, "+998$1$2$3$4");
}

/** «📝 Оставить заявку на бронь?» — кнопки «Оставить заявку» и «Не сейчас». */
function bookOfferKeyboard(lang: Lang) {
  const c = BOOKING_COPY[lang];
  return { inline_keyboard: [[{ text: c.offerYes, callback_data: "bk:go" }, { text: c.offerNo, callback_data: "bk:no" }]] };
}

/** «📸 Прислать фото домиков?» — кнопка, которая сразу шлёт альбомы. */
function photoOfferKeyboard(lang: Lang, sets: PhotoSet[]) {
  return { inline_keyboard: [[{ text: copy(lang, "offerPhotosBtn"), callback_data: `po:${sets.join(",")}` }]] };
}

/** Гостю — к администратору: короткое пояснение и кнопка с готовым черновиком. */
const TO_ADMIN_EVENT = {
  handover: "👤 Гость попросил живого человека — бот дал контакты администратора",
  aiFailed: "⚠️ ИИ не ответил — бот дал контакты администратора",
  limit: `⚠️ Больше ${MAX_ANSWERS_PER_HOUR} вопросов за час — бот дал контакты администратора`,
} as const;

/** Даты и состав для черновика администратору — из свежего расчёта, иначе пустые строки. */
function draftStay(s: ChatState): DraftStay {
  const q = s.quote && Date.now() - s.quote.at < HISTORY_TTL_MS ? s.quote : undefined;
  // Состав гость не называл — «Гостей:» пустой: допишет сам.
  return q ? { dates: datesText(q.meta, s.lang), guests: q.party ? guestsText(q.meta, s.lang) : "" } : null;
}

async function toAdmin(chatId: number, key: "handover" | "aiFailed" | "limit"): Promise<void> {
  const s = chat(chatId);
  logBot(chatId, TO_ADMIN_EVENT[key], "handover", "event");
  const parts = [copy(s.lang, key), copy(s.lang, "urgent")];
  await send(chatId, esc(parts.filter(Boolean).join("\n")), adminKeyboard(s.lang, s.question, { stay: draftStay(s) }));
}

/**
 * Вопрос — консьержу, ответ — гостю. false — гость дописал, пока ИИ думал:
 * ответ не отправлен, на всё вместе ответит следующий flush.
 */
async function answer(chatId: number, text: string, current: () => boolean, opts: { offer?: boolean; view?: string } = {}): Promise<boolean> {
  const s = chat(chatId);
  // Для проверок — узбекская кириллица латиницей; консьержу — как написал гость.
  const view = opts.view ?? text;
  const now = Date.now();
  if (now - s.at > HISTORY_TTL_MS) s.history = [];
  s.question = text;

  s.answers = s.answers.filter((t) => now - t < 3600_000);
  if (s.answers.length >= MAX_ANSWERS_PER_HOUR) {
    await toAdmin(chatId, "limit");
    return true;
  }
  // Лимит считает обращения к ИИ, а не отправленные ответы: ответ, отброшенный
  // из-за дописанного сообщения, квоту Groq уже потратил (общая с сайтом).
  s.answers.push(now);

  // «Печатает…» гаснет у Telegram через ~5 секунд — повторяем, пока ИИ думает.
  const typing = () => tg("sendChatAction", { chat_id: chatId, action: "typing" });
  void typing();
  const timer = setInterval(() => void typing(), 4_500);

  const cancel = isCancelRequest(view);
  const history = normalizeHistory([...s.history, { role: "user", content: text }]);
  let out;
  try {
    const greeted = now - s.greetedAt < HISTORY_TTL_MS;
    // Язык решает бот (он помнит разговор); узбекский модель пишет латиницей,
    // в кириллицу ответ переводит send() — так проверки ниже видят латиницу.
    const askOpts = {
      greeted,
      note: cancel ? `${TELEGRAM_NOTE}\n${CANCEL_NOTE}` : TELEGRAM_NOTE,
      ...(s.langForced ? { lang: s.lang } : {}),
      uzScript: "latn" as const,
    };
    // clodex первым, Groq — запас: у бесплатного Groq минута — это ровно один
    // вопрос, второй ждал 30–60 с (владелец, 10.12.2026: «отвечает долго»).
    const ask = () => withAiRoute("clodex-first", () => answerConcierge(history, s.lang, askOpts));
    out = await ask();
    // Гость уже дописал — повтор не нужен, ответ всё равно будет заново.
    if (!out.ok && out.error !== "bad_request" && out.error !== "no_keys" && current()) {
      console.warn(`[assistant-bot] chat ${chatId}: ИИ не ответил (${out.error}), повтор через ${AI_RETRY_MS} мс`);
      await pause(AI_RETRY_MS);
      out = await ask();
    }
  } finally {
    clearInterval(timer);
  }

  if (!current()) {
    console.log(`[assistant-bot] chat ${chatId}: гость дописал, пока ИИ думал — отвечаем на всё вместе`);
    return false;
  }
  if (!out.ok) {
    await toAdmin(chatId, "aiFailed");
    return true;
  }

  // Без отсылок на сайт: бот — справочная, заявку принимает сам (владелец, 09.12.2026).
  // И без «для оформления заявки пишите @chimgandarbaza / звоните» — заявку принимает этот чат, телефон — одной строкой.
  // Язык выбрала модель (латиница без признаков) — тексты бота под ним — на том же языке.
  if (!s.langForced) {
    const used = replyLanguage(out.reply, s.lang);
    if (used !== "other") {
      s.lang = used;
      s.cyr = false;
      s.langAt = Date.now();
    }
  }
  const site = dropSiteLinks(out.reply, asksLegalLink(view));
  const redirects = dropContactRedirects(site.text);
  const page = { text: redirects.text, removed: site.removed || redirects.removed, booking: site.booking || redirects.booking };
  // Ответ с ценой — под ним предложение заявки от бота; такое же предложение
  // модели над ним — повтор (проверка 10.12.2026), его убираем.
  //
  // Заявку — только когда гость сам назвал, сколько их (Роман, 16.12.2026: даты и
  // число гостей — главное для менеджера). Расчёт «на двоих по умолчанию» —
  // цена для ориентира, а под ней вопрос о составе вместо кнопки заявки.
  const partyOk = Boolean(out.booking) && confirmsParty(history, out.booking!);
  const bookOffer = !cancel && partyOk;
  const body = page.text || (page.booking ? BOOKING_COPY[s.lang].bookHint : copy(s.lang, "askAgain"));
  const reply = out.booking && !cancel ? dropModelBookingOffer(body) : body;
  const askParty = !cancel && Boolean(out.booking) && !partyOk && !asksParty(reply);
  if (page.removed) console.log(`[assistant-bot] chat ${chatId}: из ответа убрана отсылка на сайт или к контактам`);
  // Свой вопрос о составе — тоже в историю: «3» в ответ на него — это число гостей.
  s.history = normalizeHistory([...history, { role: "assistant", content: askParty ? `${reply}\n\n${BOOKING_COPY[s.lang].askParty}` : reply }]);
  s.at = Date.now();

  // Фото не на кнопке, а словами (владелец, 08.12.2026: «он должен сам
  // рекомендовать»): ответ про домики или ресторан — предложение прислать фото,
  // раз в PHOTO_OFFER_EVERY_MS и пока фото в этом чате не отправлялись.
  // Ответ с ценами — предложение заявки на бронь (владелец, 09.12.2026); оно
  // главнее предложения фото: «да» в ответ одно.
  // Новый расчёт заменяет прежний, даже без состава: иначе «хочу забронировать»
  // открыло бы анкету на даты, о которых гость уже не говорит. Расчёт без
  // состава становится годным, когда гость назвал состав и он совпал с расчётом
  // («2 взрослых» под ценой «на двоих» — модель может не пересчитывать).
  if (out.booking) s.quote = { meta: out.booking, at: s.at, party: partyOk };
  else if (s.quote && !s.quote.party && confirmsParty(history, s.quote.meta)) s.quote.party = true;
  // Цена посчитана раньше, а модель сама спросила «Готовы подтвердить
  // бронирование?» — «да» на это тоже ведёт в заявку (проверка 10.12.2026:
  // уходило консьержу). Своё предложение заявки не дописываем — вопрос уже есть.
  const quoteFresh = Boolean(s.quote?.party) && s.at - s.quote!.at < HISTORY_TTL_MS;
  const modelOffer = !cancel && !bookOffer && quoteFresh && offersBooking(reply);
  if (bookOffer || modelOffer) s.bookOfferAt = s.at;
  const offerSets =
    !bookOffer && !modelOffer && !askParty && !cancel && opts.offer && !s.photosSent && s.at - s.offeredAt > PHOTO_OFFER_EVERY_MS
      ? photoOffer(reply)
      : [];
  // Вырезали «бронируйте на сайте», а цен в ответе нет — как оставить заявку здесь.
  const hint = !bookOffer && !modelOffer && !cancel && page.booking && page.text ? `\n\n${esc(BOOKING_COPY[s.lang].bookHint)}` : "";
  let offer = bookOffer ? `\n\n${esc(BOOKING_COPY[s.lang].offer)}` : askParty ? `\n\n${esc(BOOKING_COPY[s.lang].askParty)}` : hint;
  if (offerSets.length) {
    offer = `\n\n${esc(copy(s.lang, offerSets[0] === "restaurant" ? "offerRestaurant" : "offerCabins"))}`;
    s.offer = { sets: offerSets, at: s.at };
    s.offeredAt = s.at;
  }
  const html = toTelegramHtml(withContactLine(reply, s.lang)) + (cancel ? `\n\n${esc(copy(s.lang, "cancel"))}` : "") + offer;
  // Предложение заявки и фото — кнопками (владелец, 12.12.2026); «да» словами тоже работает.
  const keyboard = cancel
    ? mainKeyboard(s.lang, text, { cancel })
    : bookOffer || modelOffer
      ? bookOfferKeyboard(s.lang)
      : offerSets.length
        ? photoOfferKeyboard(s.lang, offerSets)
        : undefined;
  await send(chatId, html, keyboard);
  console.log(`[assistant-bot] chat ${chatId}: Q ${text.slice(0, 80).replace(/\n/g, " ")} | A ${reply.slice(0, 120).replace(/\n/g, " ")}`);
  return true;
}

/** Фото, голосовое, стикер и /start — сразу, без ожидания следующих сообщений. */
async function onMessage(m: TgMessage): Promise<void> {
  const chatId = m.chat.id;
  const s = chat(chatId);
  const text = (m.text ?? m.caption ?? "").trim();

  if (m.contact) {
    // «📱 Отправить номер» в анкете; контакт вне анкеты — как прочие вложения.
    if (bookingActive(s) && s.booking!.step === "phone") return bookingInput(chatId, m.contact.phone_number, m.from);
  }
  if (!text) {
    // Фото, голосовое, стикер: ИИ их не прочтёт — подсказка и кнопка к администратору.
    if (Date.now() - s.nonTextAt > NON_TEXT_NOTE_EVERY_MS) {
      s.nonTextAt = Date.now();
      await send(chatId, esc(copy(s.lang, "nonText")), adminKeyboard(s.lang, s.question, { stay: draftStay(s) }));
    }
    return;
  }

  // Основной аккаунт открыл бота — сюда пойдут заявки на бронь.
  if (isOrdersAccount(m.from?.username)) {
    await linkOrdersChat(chatId);
    console.log(`[assistant-bot] основной аккаунт подключён для заявок: chat ${chatId}`);
    await send(chatId, esc(ORDERS_LINKED));
    return;
  }
  s.booking = undefined;
  s.lang = s.prefLang ?? guestLang("", m.from?.language_code);
  s.cyr = s.lang === "uz" && Boolean(s.prefCyr);
  s.greetedAt = Date.now();
  await send(chatId, esc(withName(copy(s.lang, "start"), m.from?.first_name)));
}

/**
 * Текст гостя — одно сообщение или несколько подряд, склеенные через перенос.
 * false — гость дописал, пока ИИ думал, ответ не отправлен.
 */
async function respond(chatId: number, text: string, from: TgUser | undefined, current: () => boolean): Promise<boolean> {
  const s = chat(chatId);
  // Предложения фото и заявки действуют только на следующее сообщение гостя.
  const offer = s.offer;
  s.offer = undefined;
  const bookOfferAt = s.bookOfferAt;
  s.bookOfferAt = 0;

  const asked = langRequest(text);
  const script = scriptRequest(text);
  if (asked || script) {
    const lang = asked ?? "uz";
    // «узбеча гапир» кириллицей — и отвечать кириллицей; «по-узбекски» — латиницей.
    const cyr = lang === "uz" && (script ? script === "cyrl" : isUzbekCyrillic(text));
    s.lang = s.prefLang = lang;
    s.cyr = s.prefCyr = cyr;
    noteCyrillicStyle(s, text);
    s.langAt = Date.now();
    s.langForced = true;
    const hello = script ? SWITCHED_SCRIPT[script] : copy(lang, "switched");
    await send(chatId, esc(`${hello}\n\n${withName(copy(lang, "start"), from?.first_name)}`));
    return true;
  }

  const recent = Date.now() - s.langAt < HISTORY_TTL_MS;
  const prev = recent ? { lang: s.lang, cyr: s.cyr } : s.prefLang ? { lang: s.prefLang, cyr: Boolean(s.prefCyr) } : undefined;
  const pick = pickLang(text, s.prefLang ?? from?.language_code, prev);
  s.lang = pick.lang;
  s.cyr = pick.cyr;
  if (s.cyr) noteCyrillicStyle(s, text);
  s.langForced = pick.forced;
  if (pick.sure) s.langAt = Date.now();
  // Все проверки ниже записаны латиницей и по-русски: узбекская кириллица — латиницей.
  const view = s.lang === "uz" && s.cyr ? uzCyrillicToLatin(text) : text;
  // «Да» на «Хотите, приму заявку на бронь?» или «хочу забронировать» после
  // расчёта — анкета заявки (код, без ИИ). Без свежего расчёта — к консьержу:
  // он спросит даты и посчитает.
  const recentQuote = Boolean(s.quote) && Date.now() - s.quote!.at < HISTORY_TTL_MS;
  const yesToBooking = bookOfferAt > 0 && Date.now() - bookOfferAt < PHOTO_OFFER_TTL_MS && acceptsBookingOffer(view);
  if (recentQuote && (yesToBooking || wantsToBook(view))) {
    // «Хочу забронировать, нас двое» — состав в том же сообщении.
    if (!s.quote!.party && confirmsParty([...s.history, { role: "user", content: view }], s.quote!.meta)) s.quote!.party = true;
    if (s.quote!.party) {
      await startBooking(chatId, view);
      return true;
    }
    // Состав не назван — сначала он, без ИИ (Роман, 16.12.2026).
    s.history = normalizeHistory([...s.history, { role: "user", content: text }, { role: "assistant", content: BOOKING_COPY[s.lang].askParty }]);
    s.at = Date.now();
    await send(chatId, esc(BOOKING_COPY[s.lang].askParty));
    return true;
  }
  if (offer && Date.now() - offer.at < PHOTO_OFFER_TTL_MS && saysYes(view)) {
    await sendPhotos(chatId, offer.sets);
    return true;
  }
  if (asksWhoAnswers(view)) {
    await send(chatId, esc(copy(s.lang, "whoAmI")), adminKeyboard(s.lang, s.question));
    return true;
  }
  if (wantsHuman(view)) {
    await toAdmin(chatId, "handover");
    return true;
  }

  const talk = smallTalk(view);
  if (talk) {
    const body = talk === "hello" ? withName(copy(s.lang, "hello"), from?.first_name) : copy(s.lang, talk);
    if (talk === "hello") s.greetedAt = Date.now();
    await send(chatId, esc(body));
    return true;
  }

  // «Скиньте фото шале», «киньте локацию» — код, а не ИИ: модель картинки не
  // шлёт. Если в том же сообщении есть вопрос о ценах или датах — сначала
  // ответ консьержа, потом фото или точка на карте.
  const media = { location: locationRequest(view), photos: photoRequest(view), videos: videoRequest(view) };
  const wantsMedia = media.location || media.photos !== null || media.videos !== null;
  if (wantsMedia && onlyMediaRequest(view)) {
    s.question = text;
    await sendMedia(chatId, media);
    return true;
  }
  // Гость сам попросил фото или видео — предлагать фото под ответом незачем.
  if (!(await answer(chatId, text, current, { offer: !media.photos && !media.videos, view }))) return false;
  if (wantsMedia) await sendMedia(chatId, media, true);
  return true;
}

// ── заявка на бронь (владелец, 09.12.2026) ────────────────────────────────────

/** Анкета без движения дольше — закрывается, сообщения снова идут консьержу. */
const BOOKING_TTL_MS = 30 * 60_000;
const REMOVE_KEYBOARD = { remove_keyboard: true };
const ORDERS_LINKED =
  "✅ Аккаунт @chimgandarbaza подключён: сюда будут приходить заявки на бронь из бота — ФИО, телефон и email гостя, домик, даты и сумма к оплате. Проверить бота как гость — с другого аккаунта.";

function bookingActive(s: ChatState): boolean {
  if (s.booking && Date.now() - s.booking.at > BOOKING_TTL_MS) s.booking = undefined;
  return Boolean(s.booking);
}

/** text — «да» / «хочу забронировать юрту»: в нём тоже может быть выбор домика. */
async function startBooking(chatId: number, text: string): Promise<void> {
  const s = chat(chatId);
  const meta = s.quote!.meta;
  // Гость сам назвал домик («бронь на юрту») — «Какой домик бронируем?» не спрашиваем.
  const said = [text, ...s.history.filter((m) => m.role === "user").map((m) => m.content).reverse()];
  const one = meta.options.length === 1 ? meta.options[0] : chosenOption(said, meta.options);
  s.booking = { step: one ? "consent" : "room", meta, option: one, at: Date.now() };
  await askStep(chatId);
}

/** Гость назвал состав, и он совпадает с расчётом (дети с возрастом — уже в расчёте). */
function confirmsParty(history: ChatMsg[], meta: BookingMeta): boolean {
  return guestsStated(history, meta.kids.length) && partyMatches(history, meta);
}

/** Первый шаг анкеты начинается с дат и состава — гость сразу видит, на что заявка. */
function introLine(d: BookingDraft, lang: Lang): string {
  if (d.introShown) return "";
  d.introShown = true;
  return `${BOOKING_COPY[lang].forDates(datesText(d.meta, lang), guestsText(d.meta, lang))}\n\n`;
}

/** Вопрос текущего шага анкеты. */
async function askStep(chatId: number): Promise<void> {
  const s = chat(chatId);
  const d = s.booking!;
  const c = BOOKING_COPY[s.lang];
  if (d.step === "room") {
    return send(chatId, esc(`${introLine(d, s.lang)}${c.chooseRoom}`), {
      inline_keyboard: [
        ...d.meta.options.map((o, i) => [{ text: `${roomLabel(o, s.lang)} — ${amountText(o, s.lang)}`, callback_data: `bk:o:${i}` }]),
        [{ text: c.cancelBtn, callback_data: "bk:x" }],
      ],
    });
  }
  if (d.step === "consent") {
    // Сначала оплата и согласие — потом данные (владелец: «дать информацию об оплате в этот момент»).
    return send(chatId, toTelegramHtml(`${introLine(d, s.lang)}${paymentInfo(d.option!, s.lang, d.meta)}\n\n${c.consent()}`), {
      inline_keyboard: [[{ text: c.agree, callback_data: "bk:ok" }], [{ text: c.cancelBtn, callback_data: "bk:x" }]],
    });
  }
  if (d.step === "name") return send(chatId, esc(c.name), REMOVE_KEYBOARD);
  if (d.step === "phone") {
    return send(chatId, esc(c.phone), {
      keyboard: [[{ text: c.shareContact, request_contact: true }]],
      resize_keyboard: true,
      one_time_keyboard: true,
    });
  }
  if (d.step === "email") return send(chatId, esc(c.email), REMOVE_KEYBOARD);
  return send(chatId, esc(guestSummary(d, s.lang)), {
    inline_keyboard: [
      [{ text: c.send, callback_data: "bk:send" }],
      [
        { text: c.edit, callback_data: "bk:edit" },
        { text: c.cancelBtn, callback_data: "bk:x" },
      ],
    ],
  });
}

async function cancelBooking(chatId: number): Promise<void> {
  const s = chat(chatId);
  s.booking = undefined;
  await send(chatId, esc(BOOKING_COPY[s.lang].cancelled), REMOVE_KEYBOARD);
}

async function agree(chatId: number): Promise<void> {
  const d = chat(chatId).booking!;
  d.consentAt = tashkentStamp();
  // Сменил домик посреди анкеты — уже введённое не спрашиваем заново.
  d.step = !d.name ? "name" : !d.phone ? "phone" : d.email === undefined ? "email" : "confirm";
  await askStep(chatId);
}

/** Дата в сообщении: «27.12», «27-28», «27 декабря», «27 dekabr». */
const DATE_LIKE = /\d{1,2}\s*[./]\s*\d{1,2}|\d{1,2}\s*[-–]\s*\d{1,2}(?!\d)|\d\s*(январ|феврал|март|апрел|ма[йя]|июн|июл|август|сентябр|октябр|ноябр|декабр|yanvar|fevral|mart|aprel|may|iyun|iyul|avgust|sentabr|oktabr|noyabr|dekabr|jan|feb|mar|apr|jun|jul|aug|sep|oct|nov|dec)/i;

/**
 * Вопрос посреди анкеты — консьержу; потом анкета с того же шага. `text` — уже
 * без личных данных гостя (questionForAi). Новый расчёт
 * в ответе (гость назвал другие даты или состав) — старая анкета закрыта: под
 * ответом уже своё предложение заявки по новому расчёту.
 */
async function midFormQuestion(chatId: number, text: string): Promise<void> {
  const s = chat(chatId);
  const d = s.booking!;
  const before = s.quote;
  s.booking = undefined;
  await answer(chatId, text, () => true, { offer: false, view: latinView(text) });
  if (s.quote !== before) {
    console.log(`[assistant-bot] chat ${chatId}: посреди анкеты новый расчёт — анкета закрыта`);
    return;
  }
  d.at = Date.now();
  s.booking = d;
  await send(chatId, esc(BOOKING_COPY[s.lang].backToForm));
  await askStep(chatId);
}

/**
 * Ответ гостя на шаг анкеты — текстом или контактом. Без ИИ, без истории
 * разговора и без строки «Q … | A …» в журнале: здесь его личные данные.
 * Вопрос не по шагу («а завтрак входит?») — консьержу (midFormQuestion).
 */
async function bookingInput(chatId: number, text: string, from?: TgUser): Promise<void> {
  const s = chat(chatId);
  const d = s.booking!;
  const c = BOOKING_COPY[s.lang];
  // Команды («бекор», «ха») — латиницей; ФИО, телефон и почту — как написал гость.
  const view = latinView(text);
  d.at = Date.now();
  // «Почты нет», «потом», «не хочу» на шаге почты — это «без почты», а не выход из анкеты.
  if (d.step === "email") {
    const email = parseEmail(text);
    if (email !== null) {
      d.email = email;
      d.step = "confirm";
      return askStep(chatId);
    }
  }
  if (cancelsBooking(view)) return cancelBooking(chatId);
  // «Позовите администратора» посреди анкеты — к человеку (раньше уходило в ФИО).
  if (wantsHuman(view)) {
    s.booking = undefined;
    return toAdmin(chatId, "handover");
  }
  // «Документы», «пришлите оферту» — ссылки на правовые документы, и тот же шаг заново.
  if (d.step !== "name" && asksLegalLink(view)) {
    await send(chatId, toTelegramHtml(`${c.legalIntro}\n${legalLinks(s.lang)}`));
    return askStep(chatId);
  }
  // «Лучше юрту» посреди анкеты — другой домик из того же расчёта: снова его оплата и согласие.
  if (d.step !== "room" && d.step !== "confirm" && text.length <= 40 && !text.includes("?")) {
    const other = chosenOption([text], d.meta.options);
    if (other && other !== d.option) {
      d.option = other;
      d.step = "consent";
      d.consentAt = undefined;
      return askStep(chatId);
    }
  }
  // На шаге ФИО номер или почта в том же сообщении — это данные, не вопрос, и в ИИ
  // они не уходят: «Каримов Азиз, +998 90 123-45-67» — ФИО и телефон сразу.
  if (d.step === "name" && hasContact(text)) {
    const name = nameBesideContacts(text);
    if (!name) return send(chatId, esc(c.badName));
    const phone = phoneIn(text);
    d.name = name;
    if (phone) d.phone = phone;
    d.step = phone ? "email" : "phone";
    return askStep(chatId);
  }
  // Вопрос не по шагу. На шаге ФИО — и даты без «?» («давайте лучше 27–28 декабря»).
  const isQuestion = (part: string) => offTopic(latinView(part)) || (d.step === "name" && DATE_LIKE.test(part));
  // На последнем шаге вопрос — только с «?»: «приедем поздно, около 22:00» — комментарий.
  const question = d.step === "confirm" ? text.includes("?") : isQuestion(text);
  // Консьержу (ИИ, история, журнал) — только сам вопрос, без ФИО, номеров и почт гостя.
  const aiText = question ? questionForAi(text, d, isQuestion) : "";
  const ask = aiText !== "";
  if (d.step === "name") {
    // «Каримов Азиз?» — ФИО с сомнением, а не вопрос; «завтрак входит?» — вопрос.
    const name = !question ? parseName(text) : looksLikeName(text) ? parseName(text.replace(/[\s?!.]+$/, "")) : null;
    if (name) {
      d.name = name;
      d.step = "phone";
    } else {
      if (!ask) return send(chatId, esc(c.badName));
      // «Каримов Азиз, а завтрак входит?» — ФИО в анкету, вопрос консьержу.
      const named = text.split(/[,;\n—–]+|\.(?=\s|$)/).map((part) => part.trim()).find(looksLikeName);
      if (named) {
        d.name = parseName(named.replace(/[\s?!.]+$/, "")) ?? undefined;
        if (d.name) d.step = "phone";
      }
      return midFormQuestion(chatId, aiText);
    }
  } else if (d.step === "phone") {
    // «+998 90 123-45-67, а когда позвоните?», «90 123 45 67, звоните после 18» — номер
    // в анкету, вопрос консьержу.
    const phone = parsePhone(text) ?? phoneIn(text);
    if (!phone) return ask ? midFormQuestion(chatId, aiText) : send(chatId, esc(c.badPhone));
    d.phone = phone;
    d.step = "email";
    if (ask) return midFormQuestion(chatId, aiText);
  } else if (d.step === "email") {
    // Почта и «без почты» разобраны выше; «aziz@mail.ru — а чек придёт?» — почта в
    // анкету, вопрос консьержу.
    const email = emailIn(text);
    if (email) {
      d.email = email;
      d.step = "confirm";
      if (ask) return midFormQuestion(chatId, aiText);
      return askStep(chatId);
    }
    return ask ? midFormQuestion(chatId, aiText) : send(chatId, esc(c.badEmail));
  } else if (d.step === "room") {
    // «Шале» словами вместо кнопки.
    const picked = chosenOption([text], d.meta.options);
    if (picked) {
      d.option = picked;
      d.step = "consent";
    } else if (ask) {
      return midFormQuestion(chatId, aiText);
    } else {
      await send(chatId, esc(c.finishFirst));
    }
  } else if (d.step === "consent") {
    if (agreesLoose(view)) return agree(chatId);
    if (ask) return midFormQuestion(chatId, aiText);
    await send(chatId, esc(c.finishFirst));
  } else if (d.step === "confirm") {
    if (agreesLoose(view)) return submitBooking(chatId, from);
    if (ask) return midFormQuestion(chatId, aiText);
    // Всё остальное на последнем шаге — комментарий администратору (Роман, 16.12.2026).
    d.comment = text.replace(/\s+/g, " ").trim().slice(0, 500);
  }
  await askStep(chatId);
}

/**
 * Заявка — в основной аккаунт @chimgandarbaza (напрямую, ботом), в группу
 * заявок и в журнал /zayavki (deliverRequest, как все заявки сайта). Хватает
 * одного канала; не дошло никуда — гость получает кнопку к администратору и
 * анкету обратно, чтобы нажать «Отправить» ещё раз.
 */
async function submitBooking(chatId: number, from?: TgUser): Promise<void> {
  const s = chat(chatId);
  const d = s.booking;
  if (!d || d.step !== "confirm" || !d.option || !d.name || !d.phone || !d.consentAt) return;
  // Второе нажатие «Отправить», пока идёт первое, ничего не шлёт.
  s.booking = undefined;
  const lang = s.lang;
  const room = roomLabel(d.option, "ru");
  const html = adminOrderHtml(d, lang, from ?? {});
  const ids = await ordersChatIds();
  const [direct, group] = await Promise.all([
    Promise.all(
      ids.map((id) => tg("sendMessage", { chat_id: id, text: html, parse_mode: "HTML", link_preview_options: { is_disabled: true } })),
    ),
    deliverRequest({
      telegramHtml: html,
      emailSubject: `Заявка из Telegram-бота: ${room}, ${datesText(d.meta, "ru")}`,
      emailHtml: html.replace(/\n/g, "<br>"),
      record: {
        service: "booking",
        date: d.meta.checkin,
        name: d.name,
        phone: d.phone,
        ...(d.email ? { email: d.email } : {}),
        adults: d.meta.adults,
        kids: d.meta.kids.filter((a) => a >= extraGuestPricing.chargedFromAge).length,
        toddlers: d.meta.kids.filter((a) => a < extraGuestPricing.chargedFromAge).length,
        extras: [],
        total: d.option.approx ? 0 : d.option.amount,
        tariff: room,
        message: `Заявка из Telegram-бота @ChimganDarbazaChatBot. Согласие на обработку персональных данных и с офертой: ${d.consentAt}.${d.meta.note ? ` ${d.meta.note}` : ""}`,
        locale: lang,
        checkin: d.meta.checkin,
        checkout: d.meta.checkout,
        room,
      },
    }),
  ]);
  const directOk = direct.some((r) => r !== null);
  console.log(
    `[assistant-bot] chat ${chatId}: заявка на бронь — основной аккаунт ${directOk ? "да" : ids.length ? "НЕТ" : "не подключён"}, группа ${group.telegramOk ? "да" : "НЕТ"}`,
  );
  const c = BOOKING_COPY[lang];
  logBot(
    chatId,
    directOk || group.telegramOk
      ? `📝 Заявка отправлена менеджеру: ${room}, ${datesText(d.meta, "ru")}`
      : "⚠️ Заявку не удалось отправить менеджеру",
    directOk || group.telegramOk ? "booking" : "failed",
    "event",
  );
  if (!directOk && !group.telegramOk) {
    s.booking = d;
    await send(chatId, esc(c.failed), adminKeyboard(lang, s.question, { stay: { dates: datesText(d.meta, lang), guests: guestsText(d.meta, lang) } }));
    return;
  }
  s.quote = undefined;
  await send(chatId, esc(c.sent(d.phone)), REMOVE_KEYBOARD);
}

async function bookingButton(chatId: number, data: string, from: TgUser): Promise<void> {
  const s = chat(chatId);
  // Старая кнопка после отправки или отмены — молча.
  if (!bookingActive(s)) return;
  const d = s.booking!;
  d.at = Date.now();
  if (data === "bk:x") return cancelBooking(chatId);
  if (data.startsWith("bk:o:") && d.step === "room") {
    const o = d.meta.options[Number(data.slice(5))];
    if (!o) return;
    d.option = o;
    d.step = "consent";
    return askStep(chatId);
  }
  if (data === "bk:ok" && d.step === "consent") return agree(chatId);
  if (data === "bk:edit" && d.step === "confirm") {
    d.name = d.phone = d.email = undefined;
    d.step = "name";
    return askStep(chatId);
  }
  if (data === "bk:send" && d.step === "confirm") return submitBooking(chatId, from);
}

/**
 * Кнопки под «📝 Оставить заявку на бронь?» (владелец, 12.12.2026: призыв к
 * действию — кнопками). «Оставить заявку» — анкета по последнему расчёту;
 * расчёт старше 3 часов — посчитать заново. Кнопки после ответа убираются.
 */
async function offerAnswer(chatId: number, yes: boolean, messageId?: number): Promise<void> {
  const s = chat(chatId);
  const c = BOOKING_COPY[s.lang];
  await dropButtons(chatId, messageId);
  s.bookOfferAt = 0;
  if (!yes) return send(chatId, esc(c.offerDeclined));
  if (bookingActive(s)) return askStep(chatId);
  const fresh = Boolean(s.quote?.party) && Date.now() - s.quote!.at < HISTORY_TTL_MS;
  if (!fresh) return send(chatId, esc(c.offerStale));
  await startBooking(chatId, "");
}

/** Кнопки «📸 Фото», «📍 Локация» и выбор набора фото. */
async function onButton(cq: NonNullable<AssistantUpdate["callback_query"]>): Promise<void> {
  const chatId = cq.message?.chat.id;
  if (!chatId) return;
  const data = cq.data ?? "";
  if (data === "m:photos") {
    await send(chatId, esc(copy(chat(chatId).lang, "choose")), photoKeyboard(chat(chatId).lang));
  } else if (data.startsWith("ph:") && PHOTO_SETS.includes(data.slice(3) as PhotoSet)) {
    await sendPhotos(chatId, [data.slice(3) as PhotoSet]);
  } else if (data === "m:loc") {
    await sendLocation(chatId);
  } else if (data.startsWith("vd:") && PHOTO_SETS.includes(data.slice(3) as PhotoSet)) {
    // «🎥 Видео — Шале» под альбомом: ролик, кнопку убираем.
    await dropButtons(chatId, cq.message?.message_id);
    const r = await sendVideos(chatId, [data.slice(3) as PhotoSet]);
    if (!r.sent) await send(chatId, esc(copy(chat(chatId).lang, "videoFailed")));
  } else if (data === "bk:go" || data === "bk:no") {
    await offerAnswer(chatId, data === "bk:go", cq.message?.message_id);
  } else if (data.startsWith("po:")) {
    // «📸 Да, показать фото» под ответом про домики.
    const sets = data.slice(3).split(",").filter((x): x is PhotoSet => PHOTO_SETS.includes(x as PhotoSet));
    await dropButtons(chatId, cq.message?.message_id);
    chat(chatId).offer = undefined;
    if (sets.length) await sendPhotos(chatId, sets);
  } else if (data.startsWith("bk:")) {
    await bookingButton(chatId, data, cq.from);
  }
}

/**
 * Одно обновление от Telegram. Вызывается после ответа вебхуку (after() в
 * маршруте), поэтому думать ИИ может сколько нужно — Telegram не ждёт и не
 * присылает то же обновление повторно.
 */
export async function handleAssistantUpdate(update: AssistantUpdate): Promise<void> {
  if (update.business_message || update.business_connection) {
    console.warn("[assistant-bot] бота подключили к бизнес-аккаунту — такие сообщения он не обрабатывает");
    return;
  }
  if (update.callback_query) {
    const cq = update.callback_query;
    // «Часики» на кнопке гасим сразу, фото догрузятся следом.
    await tg("answerCallbackQuery", { callback_query_id: cq.id });
    if (cq.message?.chat.id) {
      logGuest(cq.message.chat.id, cq.from, `🔘 ${buttonLabel(cq)}`);
      return enqueue(cq.message.chat.id, () => onButton(cq));
    }
    return;
  }
  if (update.message) {
    const m = update.message;
    // Только личный чат с ботом: в группах бот молчит.
    if ((m.chat.type ?? "private") !== "private" || m.from?.is_bot) return;
    // Основной аккаунт написал боту что угодно — запоминаем его чат для заявок.
    // 09.12.2026: «Старт» он нажимал ещё до этой функции, и чат не был записан;
    // Telegram по имени пользователя номер чата не выдаёт.
    if (isOrdersAccount(m.from?.username) && !(await ordersChatIds()).includes(String(m.chat.id))) {
      await linkOrdersChat(m.chat.id);
      console.log(`[assistant-bot] основной аккаунт подключён для заявок: chat ${m.chat.id}`);
    }
    // В журнал — как пришло, до склейки сообщений в пачку и до разбора.
    logGuest(m.chat.id, m.from, guestJournalText(m));
    const text = (m.text ?? m.caption ?? "").trim();
    if (m.contact || !text || /^\/(start|help|menu)\b/.test(text)) return enqueue(m.chat.id, () => onMessage(m));
    // Анкета заявки — сразу, без пятисекундной пачки: гость ждёт следующий вопрос.
    if (bookingActive(chat(m.chat.id))) return enqueue(m.chat.id, () => bookingInput(m.chat.id, text, m.from));
    return collect(m, text);
  }
}
