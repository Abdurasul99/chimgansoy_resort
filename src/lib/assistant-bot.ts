import { answerConcierge, normalizeHistory, type ChatMsg } from "@/lib/concierge";
import { withAiRoute } from "@/lib/ai-provider";
import { replyLanguage } from "@/lib/ai-context";
import { toOldUzbek } from "@/lib/uz-alphabet";
import { contacts } from "@/content/contacts";
import { esc } from "@/lib/telegram";
import { readOverrides } from "@/lib/site-overrides";
import { extraGuestPricing } from "@/content/pricing";
import { deliverRequest } from "@/lib/request-delivery";
import type { BookingMeta } from "@/lib/stay-quote";
import {
  adminOrderHtml,
  agrees,
  amountText,
  chosenOption,
  BOOKING_COPY,
  cancelsBooking,
  datesText,
  guestSummary,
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
  type PhotoSet,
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

async function tg<T = unknown>(method: string, body: Record<string, unknown>): Promise<T | null> {
  const t = botToken();
  if (!t) return null;
  try {
    const res = await fetch(`${API}/bot${t}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10_000),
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

type TgUser = { id: number; is_bot?: boolean; first_name?: string; username?: string; language_code?: string };

type TgMessage = {
  message_id: number;
  chat: { id: number; type?: string };
  from?: TgUser;
  text?: string;
  caption?: string;
  /** Кнопка «📱 Отправить номер» в анкете заявки. */
  contact?: { phone_number: string; user_id?: number };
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

/** Язык гостя: по тексту, как у консьержа сайта; без букв — по языку Telegram. */
export function guestLang(text: string, languageCode?: string): Lang {
  const fallback: Lang = languageCode === "uz" ? "uz" : languageCode === "en" ? "en" : "ru";
  const lang = replyLanguage(text, fallback);
  // Непонятная латиница у гостя с узбекским Telegram — скорее узбекский.
  return lang === "other" ? (languageCode === "uz" ? "uz" : "en") : lang;
}

function isNight(now = Date.now()): boolean {
  const hour = new Date(now + 5 * 3600_000).getUTCHours(); // Ташкент, UTC+5 круглый год
  return hour >= 23 || hour < 8;
}

/** Узбекские строки — новой латиницей (ö ğ ş ç), как весь узбекский сайт с 07.12.2026. */
const COPY = {
  ru: {
    button: "👤 Написать администратору",
    start: `Здравствуйте{name}! 👋 Добро пожаловать в CHIMGAN DARBAZA — горный курорт в Чимгане, на высоте 1700 м 🏔\n\nС удовольствием помогу:\n🏡 свободные домики и цены на ваши даты\n👨‍👩‍👧 условия для детей\n🍽 ресторан «Сазанчик» и меню\n🛷 тюбинг-горка\n🚗 как к нам добраться\n\nПросто напишите вопрос, например: «Есть шале на 20–21 декабря? Нас 2 взрослых и ребёнок 6 лет».\nПришлю фото домиков и локацию — просто попросите 📸\nПишите на русском, узбекском или английском — отвечу на вашем языке.\nНужен администратор — напишите «позовите администратора» или сразу в ${HANDLE}.`,
    handover: `С радостью соединю 😊 Нажмите кнопку ниже — откроется чат с администратором ${HANDLE}, ваш вопрос уже будет вписан, останется отправить.`,
    aiFailed: `Извините, сейчас не получается ответить 🙏 Нажмите кнопку ниже — администратор ${HANDLE} ответит лично, ваш вопрос уже вписан.`,
    limit: "Спасибо за вопросы! 😊 Дальше удобнее с администратором: нажмите кнопку ниже, ваш последний вопрос уже вписан.",
    night: "Сейчас ночь 🌙 — администратор ответит утром, после 08:00.",
    urgent: `Если срочно — позвоните: ${contacts.phone}`,
    nonText: "Я пока понимаю только текст 🙏 Напишите вопрос словами. Фото или документ можно отправить администратору — кнопка ниже.",
    photos: "📸 Фото",
    location: "📍 Локация",
    choose: "Какие фото показать? 📸",
    preview: "Добро пожаловать 🏔 Коротко о курорте — домики, территория, горка и ресторан. Больше фото — кнопками ниже.",
    afterRestaurant: "Приятного аппетита заранее 😊 Спросите про меню и цены, например: «сколько стоит плов?» или «какие есть супы?»",
    afterAlbum: "Хотите узнать цены? 😊 Просто напишите даты заезда и выезда, сколько взрослых и есть ли дети (сколько им лет) — проверю свободные домики.",
    noPhotos: "Фото юрты скоро добавим 🙏 Пока могу показать глэмпинг, шале, территорию, горку и ресторан — кнопки ниже.",
    cancel: `Чтобы отменить или перенести бронь, напишите об этом в официальный Telegram ${HANDLE} (кнопка ниже — текст уже подготовлен) или в WhatsApp ${contacts.phone}. Срок считается от момента отправки туда. Этот чат для отмены и переноса официальным каналом не является.`,
    draft: "Здравствуйте!",
    draftQuestion: "Вопрос:",
    draftCancel: "Здравствуйте! Хочу отменить или перенести бронь.\nИмя:\nДаты брони:",
    hello: "Здравствуйте{name}! 😊 Чем могу помочь? Подскажу свободные домики и цены, расскажу про ресторан, тюбинг и дорогу. Могу прислать фото и локацию — просто попросите 📸",
    thanks: "Пожалуйста! 😊 Будем рады видеть вас в CHIMGAN DARBAZA 🏔 Появятся вопросы — пишите, я на связи.",
    ack: "Хорошо 😊 Появятся вопросы — пишите, я на связи.",
    switched: "Конечно, пишу по-русски 😊",
    offerCabins: "📸 Хотите, пришлю фото домиков? Просто напишите «да».",
    offerRestaurant: "📸 Хотите, пришлю фото ресторана? Просто напишите «да».",
    askAgain: "Отвечу здесь, в чате 😊 Уточните, пожалуйста, что именно вас интересует.",
    whoAmI: "Я автоматический онлайн-консьерж курорта CHIMGAN DARBAZA 😊 Отвечаю сразу и в любое время: свободные домики и цены, ресторан, тюбинг, дорога. Хотите пообщаться с администратором — нажмите кнопку ниже.",
  },
  uz: {
    button: "👤 Administratorga yoziş",
    start: `Assalomu alaykum{name}! 👋 CHIMGAN DARBAZA ga xuş kelibsiz — Çimyondagi 1700 m balandlikdagi toğ kurorti 🏔\n\nMamnuniyat bilan yordam beraman:\n🏡 böş uyçalar va sanalaringizga narxlar\n👨‍👩‍👧 bolalar uçun şartlar\n🍽 «Sazanchik» restorani va menyu\n🛷 tyubing tepaligi\n🚗 bizga qanday yetib keliş\n\nSavolingizni yozing, masalan: «20–21-dekabrga şale bormi? 2 katta va 6 yoşli bola».\nUyçalar rasmlari va lokatsiyani yuboraman — faqat söreng 📸\nRus, özbek yoki ingliz tilida yozing — sizning tilingizda javob beraman.\nAdministrator kerak bölsa — «administratorni çaqiring» deb yozing yoki töğridan-töğri ${HANDLE} ga yozing.`,
    handover: `Mamnuniyat bilan ulayman 😊 Quyidagi tugmani bosing — administrator ${HANDLE} bilan çat oçiladi, savolingiz allaqaçon yozilgan böladi, faqat yuboriş qoladi.`,
    aiFailed: `Keçirasiz, hozir javob bera olmayapman 🙏 Quyidagi tugmani bosing — administrator ${HANDLE} özi javob beradi, savolingiz allaqaçon yozilgan.`,
    limit: "Savollaringiz uçun rahmat! 😊 Davomini administrator bilan gaplaşgan qulayroq: quyidagi tugmani bosing, oxirgi savolingiz allaqaçon yozilgan.",
    night: "Hozir tun 🌙 — administrator ertalab, soat 08:00 dan keyin javob beradi.",
    urgent: `Şoşilinç bölsa, qönğiroq qiling: ${contacts.phone}`,
    nonText: "Men hozirça faqat matnni tuşunaman 🙏 Savolingizni söz bilan yozing. Rasm yoki hujjatni administratorga yuborişingiz mumkin — quyidagi tugma.",
    photos: "📸 Rasmlar",
    location: "📍 Lokatsiya",
    choose: "Qaysi rasmlarni körsatay? 📸",
    preview: "Xuş kelibsiz 🏔 Kurort haqida qisqaça — uyçalar, hudud, tepalik va restoran. Köproq rasm — quyidagi tugmalarda.",
    afterRestaurant: "Yoqimli iştaha 😊 Menyu va taomlar narxini sörang, masalan: «Oş qança turadi?» yoki «Qanday şörvalar bor?»",
    afterAlbum: "Narxlarni bilmoqçimisiz? 😊 Kiriş va çiqiş sanalarini, kattalar sonini va bolalar bölsa — ularning yoşini yozing, böş uyçalarni tekşirib beraman.",
    noPhotos: "Yurta rasmlarini tez orada qöşamiz 🙏 Hozirça glemping, şale, hudud, tepalik va restoranni körsata olaman — quyidagi tugmalar.",
    cancel: `Bronni bekor qiliş yoki köçiriş uçun bu haqda rasmiy Telegram ${HANDLE} ga (quyidagi tugma — matn tayyor) yoki WhatsApp ${contacts.phone} ga yozing. Muddat öşa yerga yuborilgan paytdan hisoblanadi. Bu çat bekor qiliş va köçiriş uçun rasmiy kanal emas.`,
    draft: "Assalomu alaykum!",
    draftQuestion: "Savol:",
    draftCancel: "Assalomu alaykum! Bronni bekor qilmoqçi yoki köçirmoqçiman.\nIsm:\nBron sanalari:",
    hello: "Assalomu alaykum{name}! 😊 Qanday yordam bera olaman? Böş uyçalar va narxlar, restoran, tyubing va yöl haqida aytib beraman. Rasmlar va lokatsiyani yuboraman — faqat söreng 📸",
    thanks: "Arzimaydi! 😊 Sizni CHIMGAN DARBAZA da kutamiz 🏔 Savollar bölsa — yozing, men aloqadaman.",
    ack: "Yaxşi 😊 Savollar bölsa — yozing, men aloqadaman.",
    switched: "Albatta, özbekça yozaman 😊",
    offerCabins: "📸 Uyçalar rasmlarini yuboraymi? «Ha» deb yozing.",
    offerRestaurant: "📸 Restoran rasmlarini yuboraymi? «Ha» deb yozing.",
    askAgain: "Şu yerda, çatda javob beraman 😊 Iltimos, aniq nima qiziqtirayotganini yozing.",
    whoAmI: "Men CHIMGAN DARBAZA kurortining avtomatik onlayn-konsyerjiman 😊 Istalgan vaqtda darhol javob beraman: böş uyçalar va narxlar, restoran, tyubing, yöl. Administrator bilan gaplaşmoqçi bölsangiz — quyidagi tugmani bosing.",
  },
  en: {
    button: "👤 Message the administrator",
    start: `Hello{name}! 👋 Welcome to CHIMGAN DARBAZA — a mountain resort in Chimgan, 1,700 m up 🏔\n\nHappy to help with:\n🏡 free cabins and prices for your dates\n👨‍👩‍👧 terms for children\n🍽 the Sazanchik restaurant and menu\n🛷 the tubing hill\n🚗 how to get here\n\nJust type your question, for example: “Is a chalet free on 20–21 December? 2 adults and a 6-year-old.”\nI can send photos of the cabins and our location — just ask 📸\nWrite in English, Russian or Uzbek — I'll reply in your language.\nNeed the administrator? Write “call the administrator” or message ${HANDLE} directly.`,
    handover: `Happy to connect you 😊 Tap the button below — a chat with our administrator ${HANDLE} will open with your question already typed in; just send it.`,
    aiFailed: `Sorry, I can't answer right now 🙏 Tap the button below — our administrator ${HANDLE} will reply personally; your question is already typed in.`,
    limit: "Thank you for all the questions! 😊 It's easier to continue with our administrator: tap the button below, your last question is already typed in.",
    night: "It's night now 🌙 — the administrator will reply in the morning, after 08:00.",
    urgent: `If it's urgent, call ${contacts.phone}`,
    nonText: "For now I can only read text 🙏 Please type your question. You can send photos or documents to the administrator — button below.",
    photos: "📸 Photos",
    location: "📍 Location",
    choose: "Which photos would you like to see? 📸",
    preview: "Welcome 🏔 The resort at a glance — cabins, grounds, the tubing hill and the restaurant. More photos on the buttons below.",
    afterRestaurant: "Enjoy your meal in advance 😊 Ask about the menu and prices — for example, “How much is the plov?” or “What soups do you have?”",
    afterAlbum: "Want to know the prices? 😊 Send your check-in and check-out dates, the number of adults and, if children are coming, their ages — I'll check free cabins.",
    noPhotos: "Photos of the yurt are coming soon 🙏 For now I can show the glamping, chalet, grounds, tubing hill and restaurant — buttons below.",
    cancel: `To cancel or reschedule, send it in writing to our official Telegram ${HANDLE} (button below — the text is ready) or to WhatsApp ${contacts.phone}. The deadline counts from the moment you send it there. This chat is not an official channel for cancellations.`,
    draft: "Hello!",
    draftQuestion: "Question:",
    draftCancel: "Hello! I'd like to cancel or reschedule my booking.\nName:\nBooking dates:",
    hello: "Hello{name}! 😊 How can I help? I can check free cabins and prices and tell you about the restaurant, tubing and directions. I can send photos and our location — just ask 📸",
    thanks: "You're welcome! 😊 We'd love to see you at CHIMGAN DARBAZA 🏔 If anything else comes up, just write.",
    ack: "Great 😊 If anything comes up, just write.",
    switched: "Of course, I'll write in English 😊",
    offerCabins: "📸 Would you like me to send photos of the cabins? Just reply “yes”.",
    offerRestaurant: "📸 Would you like me to send photos of the restaurant? Just reply “yes”.",
    askAgain: "I'll answer right here in the chat 😊 Could you tell me what exactly you'd like to know?",
    whoAmI: "I'm the automated online concierge of CHIMGAN DARBAZA 😊 I reply right away, any time: free cabins and prices, the restaurant, tubing, directions. If you'd like to talk to our administrator, tap the button below.",
  },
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
  /^((большое |огромное )?спасибо( большое| огромное| вам)?|спс|благодарю( вас)?|rahmat|katta rahmat|rahmat sizga|thanks|thank you|thank you very much|thanks a lot|thx)$/;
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
  ["uz", /по[- ]?узбекски|на узбекск(ом|ий)( язык[еа]?)?|узбекск(ий|ом) язык[еа]?|in uzbek|uzbek|o'zbekcha|ozbekcha|uzbekcha|o'?zbek tilida/],
  ["en", /по[- ]?английски|на английск(ом|ий)( язык[еа]?)?|английск(ий|ом) язык[еа]?|in english|english|inglizcha|ingliz tilida/],
];
const LANG_FILLER = new Set(
  "пиши пишите напиши напишите говори говорите отвечай отвечайте общайся общайтесь переключись переключитесь перейди перейдите давай давайте можно пожалуйста лучше мне со мной please write speak answer reply to me can could you yoz yozing yozsangiz gapir gapiring javob bering iltimos menga men bilan ok ок".split(" "),
);

export function langRequest(text: string): Lang | null {
  const t = normalize(text).replace(/[^\p{L}\p{N}' -]+/gu, " ").replace(/\s+/g, " ").trim();
  if (!t || t.length > 50) return null;
  for (const [lang, re] of LANG_PHRASE) {
    if (!re.test(t)) continue;
    const rest = t.replace(re, " ").split(/\s+/).filter((w) => w && !LANG_FILLER.has(w));
    return rest.length ? null : lang;
  }
  return null;
}

/** «Да» на предложение прислать фото. */
const YES_RE =
  /^(да|ага|конечно|давайте|давай|хочу|можно|пришлите|присылайте|покажите|ок|окей|хорошо|ha|xa|albatta|mayli|yuboring|ko'rsating|yaxshi|yes|yeah|yep|sure|please|ok|okay)( (да|пожалуйста|давайте|хочу|конечно|please|iltimos|yuboring|albatta))*$/;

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
const THANKS_WORDS = new Set("спасибо спс благодарю благодарим рахмат rahmat thanks thank thx".split(" "));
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
export function adminLink(lang: Lang, question?: string, opts: { cancel?: boolean } = {}): string {
  const q = question?.trim().replace(/\s+/g, " ") ?? "";
  const clipped = q.length > DRAFT_QUESTION_MAX ? `${q.slice(0, DRAFT_QUESTION_MAX).replace(/\s+\S*$/, "")}…` : q;
  const draft = opts.cancel
    ? copy(lang, "draftCancel")
    : [copy(lang, "draft"), clipped ? `${copy(lang, "draftQuestion")} ${clipped}` : ""].filter(Boolean).join("\n");
  return `${contacts.telegram}?text=${encodeURIComponent(draft)}`;
}

function adminKeyboard(lang: Lang, question?: string, opts: { cancel?: boolean } = {}) {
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
    /\b(real|live) (person|human|agent)\b|\bhuman (agent|operator|please)\b/.test(t)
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
const TELEGRAM_NOTE =
  "КАНАЛ — TELEGRAM: ты справочная курорта, отвечай сам. На сайт не отправляй и ссылок на сайт chimgandarbaza.uz не давай; ссылки на оферту, политику и правила отмены — только если гость сам попросил ссылку или документ. Заявку на бронь принимает этот чат: после расчёта цены гостю предложат оставить заявку, данные соберёт форма; оформлять заявку или уточнять детали в @chimgandarbaza или по телефону не отправляй, телефон — только строкой «Для полного уточнения…» в конце. Хочет забронировать — посчитай цену на его даты (check_availability), нет дат — спроси даты и сколько гостей.";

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
  /** Предложение под последним ответом: «Хотите, пришлю фото домиков?» — ждём «да». */
  offer?: { sets: PhotoSet[]; at: number };
  offeredAt: number;
  photosSent: boolean;
  /** Бот уже поздоровался (/start, «привет») — ИИ второй раз не здоровается. */
  greetedAt: number;
  /** Последний расчёт с ценами — по нему гость оставляет заявку. */
  quote?: { meta: BookingMeta; at: number };
  /** Под последним ответом было «Хотите, приму заявку на бронь?» — ждём «да». */
  bookOfferAt: number;
  /** Анкета заявки: пока она открыта, сообщения гостя не идут к ИИ. */
  booking?: BookingDraft;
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
  s.pending.push(text);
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
    const num = href.slice(4);
    return esc(label.replace(/\D/g, "") === num.replace(/\D/g, "") ? label : `${label}: ${num}`);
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

async function send(chatId: number, html: string, keyboard?: object): Promise<void> {
  await tg("sendMessage", {
    chat_id: chatId,
    text: html,
    parse_mode: "HTML",
    link_preview_options: { is_disabled: true },
    ...(keyboard ? { reply_markup: keyboard } : {}),
  });
}

// ── фото и локация ────────────────────────────────────────────────────────────

/** Альбом до 10 кадров; подпись — у первого, Telegram покажет её под альбомом. */
async function sendAlbum(chatId: number, photos: { url: string }[], caption: string): Promise<boolean> {
  if (!photos.length) return false;
  if (photos.length === 1) {
    return (await tg("sendPhoto", { chat_id: chatId, photo: photos[0].url, caption })) !== null;
  }
  const media = photos.slice(0, 10).map((p, i) => ({ type: "photo", media: p.url, ...(i === 0 ? { caption } : {}) }));
  return (await tg("sendMediaGroup", { chat_id: chatId, media })) !== null;
}

/**
 * Фото по просьбе гостя. Без названия, чего именно, — короткая подборка
 * (по два кадра глэмпинга, шале, территории и горки) и кнопки выбора; с
 * названием — альбом этого домика или места. Больше двух альбомов за раз не
 * шлём: двадцать фотографий подряд — это уже спам.
 */
async function sendPhotos(chatId: number, sets: PhotoSet[]): Promise<void> {
  const s = chat(chatId);
  const data = await readOverrides();
  void tg("sendChatAction", { chat_id: chatId, action: "upload_photo" });

  if (sets.length === 0) {
    const preview = (["glamping", "cottage", "territory", "tubing", "restaurant"] as PhotoSet[]).flatMap((set) =>
      photosFor(set, s.lang, data).slice(0, 2),
    );
    await sendAlbum(chatId, preview, copy(s.lang, "preview"));
    await send(chatId, esc(copy(s.lang, "choose")), photoKeyboard(s.lang));
    return;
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
  const follow = sets.every((x) => x === "restaurant") ? "afterRestaurant" : "afterAlbum";
  if (sent) {
    s.photosSent = true;
    await send(chatId, esc(copy(s.lang, follow)));
  }
}

/** Точка на карте (карточка места в Telegram) и маршрут в Яндекс и Google. */
async function sendLocation(chatId: number): Promise<void> {
  const s = chat(chatId);
  const { latitude, longitude } = coordinates();
  await tg("sendVenue", {
    chat_id: chatId,
    latitude,
    longitude,
    title: "CHIMGAN DARBAZA",
    address: contacts.address[s.lang],
  });
  await send(chatId, esc(LOCATION_TEXT[s.lang]), mapKeyboard(s.lang));
}

/** Гостю — к администратору: короткое пояснение и кнопка с готовым черновиком. */
async function toAdmin(chatId: number, key: "handover" | "aiFailed" | "limit"): Promise<void> {
  const s = chat(chatId);
  const parts = [copy(s.lang, key), isNight() ? copy(s.lang, "night") : "", copy(s.lang, "urgent")];
  await send(chatId, esc(parts.filter(Boolean).join("\n")), adminKeyboard(s.lang, s.question));
}

/**
 * Вопрос — консьержу, ответ — гостю. false — гость дописал, пока ИИ думал:
 * ответ не отправлен, на всё вместе ответит следующий flush.
 */
async function answer(chatId: number, text: string, current: () => boolean, opts: { offer?: boolean } = {}): Promise<boolean> {
  const s = chat(chatId);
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

  const cancel = isCancelRequest(text);
  const history = normalizeHistory([...s.history, { role: "user", content: text }]);
  let out;
  try {
    const greeted = now - s.greetedAt < HISTORY_TTL_MS;
    const askOpts = { greeted, note: cancel ? `${TELEGRAM_NOTE}\n${CANCEL_NOTE}` : TELEGRAM_NOTE };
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
  const site = dropSiteLinks(out.reply, asksLegalLink(text));
  const redirects = dropContactRedirects(site.text);
  const page = { text: redirects.text, removed: site.removed || redirects.removed, booking: site.booking || redirects.booking };
  // Ответ с ценой — под ним предложение заявки от бота; такое же предложение
  // модели над ним — повтор (проверка 10.12.2026), его убираем.
  const bookOffer = !cancel && Boolean(out.booking);
  const body = page.text || (page.booking ? BOOKING_COPY[s.lang].bookHint : copy(s.lang, "askAgain"));
  const reply = bookOffer ? dropModelBookingOffer(body) : body;
  if (page.removed) console.log(`[assistant-bot] chat ${chatId}: из ответа убрана отсылка на сайт или к контактам`);
  s.history = normalizeHistory([...history, { role: "assistant", content: reply }]);
  s.at = Date.now();

  // Фото не на кнопке, а словами (владелец, 08.12.2026: «он должен сам
  // рекомендовать»): ответ про домики или ресторан — предложение прислать фото,
  // раз в PHOTO_OFFER_EVERY_MS и пока фото в этом чате не отправлялись.
  // Ответ с ценами — предложение заявки на бронь (владелец, 09.12.2026); оно
  // главнее предложения фото: «да» в ответ одно.
  if (out.booking) s.quote = { meta: out.booking, at: s.at };
  // Цена посчитана раньше, а модель сама спросила «Готовы подтвердить
  // бронирование?» — «да» на это тоже ведёт в заявку (проверка 10.12.2026:
  // уходило консьержу). Своё предложение заявки не дописываем — вопрос уже есть.
  const quoteFresh = Boolean(s.quote) && s.at - s.quote!.at < HISTORY_TTL_MS;
  const modelOffer = !cancel && !bookOffer && quoteFresh && offersBooking(reply);
  if (bookOffer || modelOffer) s.bookOfferAt = s.at;
  const offerSets =
    !bookOffer && !modelOffer && !cancel && opts.offer && !s.photosSent && s.at - s.offeredAt > PHOTO_OFFER_EVERY_MS
      ? photoOffer(reply)
      : [];
  // Вырезали «бронируйте на сайте», а цен в ответе нет — как оставить заявку здесь.
  const hint = !bookOffer && !modelOffer && !cancel && page.booking && page.text ? `\n\n${esc(BOOKING_COPY[s.lang].bookHint)}` : "";
  let offer = bookOffer ? `\n\n${esc(BOOKING_COPY[s.lang].offer)}` : hint;
  if (offerSets.length) {
    offer = `\n\n${esc(copy(s.lang, offerSets[0] === "restaurant" ? "offerRestaurant" : "offerCabins"))}`;
    s.offer = { sets: offerSets, at: s.at };
    s.offeredAt = s.at;
  }
  const html = toTelegramHtml(reply) + (cancel ? `\n\n${esc(copy(s.lang, "cancel"))}` : "") + offer;
  await send(chatId, html, mainKeyboard(s.lang, text, { cancel }));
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
      await send(chatId, esc(copy(s.lang, "nonText")), adminKeyboard(s.lang, s.question));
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
  if (asked) {
    s.lang = s.prefLang = asked;
    await send(chatId, esc(`${copy(asked, "switched")}\n\n${withName(copy(asked, "start"), from?.first_name)}`));
    return true;
  }

  s.lang = guestLang(text, s.prefLang ?? from?.language_code);
  // «Да» на «Хотите, приму заявку на бронь?» или «хочу забронировать» после
  // расчёта — анкета заявки (код, без ИИ). Без свежего расчёта — к консьержу:
  // он спросит даты и посчитает.
  const quoteFresh = Boolean(s.quote) && Date.now() - s.quote!.at < HISTORY_TTL_MS;
  const yesToBooking = bookOfferAt > 0 && Date.now() - bookOfferAt < PHOTO_OFFER_TTL_MS && acceptsBookingOffer(text);
  if (quoteFresh && (yesToBooking || wantsToBook(text))) {
    await startBooking(chatId, text);
    return true;
  }
  if (offer && Date.now() - offer.at < PHOTO_OFFER_TTL_MS && saysYes(text)) {
    await sendPhotos(chatId, offer.sets);
    return true;
  }
  if (asksWhoAnswers(text)) {
    await send(chatId, esc(copy(s.lang, "whoAmI")), adminKeyboard(s.lang, s.question));
    return true;
  }
  if (wantsHuman(text)) {
    await toAdmin(chatId, "handover");
    return true;
  }

  const talk = smallTalk(text);
  if (talk) {
    const body = talk === "hello" ? withName(copy(s.lang, "hello"), from?.first_name) : copy(s.lang, talk);
    if (talk === "hello") s.greetedAt = Date.now();
    await send(chatId, esc(body));
    return true;
  }

  // «Скиньте фото шале», «киньте локацию» — код, а не ИИ: модель картинки не
  // шлёт. Если в том же сообщении есть вопрос о ценах или датах — сначала
  // ответ консьержа, потом фото или точка на карте.
  const photos = photoRequest(text);
  const location = locationRequest(text);
  if ((photos || location) && onlyMediaRequest(text)) {
    s.question = text;
    if (location) await sendLocation(chatId);
    if (photos) await sendPhotos(chatId, photos);
    return true;
  }
  // Гость сам попросил фото — предлагать их под ответом незачем.
  if (!(await answer(chatId, text, current, { offer: !photos }))) return false;
  if (location) await sendLocation(chatId);
  if (photos) await sendPhotos(chatId, photos);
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

/** Вопрос текущего шага анкеты. */
async function askStep(chatId: number): Promise<void> {
  const s = chat(chatId);
  const d = s.booking!;
  const c = BOOKING_COPY[s.lang];
  if (d.step === "room") {
    return send(chatId, esc(c.chooseRoom), {
      inline_keyboard: [
        ...d.meta.options.map((o, i) => [{ text: `${roomLabel(o, s.lang)} — ${amountText(o, s.lang)}`, callback_data: `bk:o:${i}` }]),
        [{ text: c.cancelBtn, callback_data: "bk:x" }],
      ],
    });
  }
  if (d.step === "consent") {
    // Сначала оплата и согласие — потом данные (владелец: «дать информацию об оплате в этот момент»).
    return send(chatId, toTelegramHtml(`${paymentInfo(d.option!, s.lang)}\n\n${c.consent()}`), {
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
  d.step = "name";
  await askStep(chatId);
}

/**
 * Ответ гостя на шаг анкеты — текстом или контактом. Без ИИ, без истории
 * разговора и без строки «Q … | A …» в журнале: здесь его личные данные.
 */
async function bookingInput(chatId: number, text: string, from?: TgUser): Promise<void> {
  const s = chat(chatId);
  const d = s.booking!;
  const c = BOOKING_COPY[s.lang];
  if (cancelsBooking(text)) return cancelBooking(chatId);
  d.at = Date.now();
  // «Документы», «пришлите оферту» — ссылки на правовые документы, и тот же шаг заново.
  if (d.step !== "name" && asksLegalLink(text)) {
    await send(chatId, toTelegramHtml(`${c.legalIntro}\n${legalLinks(s.lang)}`));
    return askStep(chatId);
  }
  if (d.step === "name") {
    const name = parseName(text);
    if (!name) return send(chatId, esc(c.badName));
    d.name = name;
    d.step = "phone";
  } else if (d.step === "phone") {
    const phone = parsePhone(text);
    if (!phone) return send(chatId, esc(c.badPhone));
    d.phone = phone;
    d.step = "email";
  } else if (d.step === "email") {
    const email = parseEmail(text);
    if (email === null) return send(chatId, esc(c.badEmail));
    d.email = email;
    d.step = "confirm";
  } else if (d.step === "consent" && agrees(text)) {
    return agree(chatId);
  } else if (d.step === "confirm" && agrees(text)) {
    return submitBooking(chatId, from);
  } else {
    await send(chatId, esc(c.finishFirst));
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
  if (!directOk && !group.telegramOk) {
    s.booking = d;
    await send(chatId, esc(c.failed), adminKeyboard(lang, s.question));
    return;
  }
  s.quote = undefined;
  await send(chatId, esc([c.sent(d.phone), isNight() ? c.night : ""].filter(Boolean).join("\n")), REMOVE_KEYBOARD);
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
    if (cq.message?.chat.id) return enqueue(cq.message.chat.id, () => onButton(cq));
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
    const text = (m.text ?? m.caption ?? "").trim();
    if (m.contact || !text || /^\/(start|help|menu)\b/.test(text)) return enqueue(m.chat.id, () => onMessage(m));
    // Анкета заявки — сразу, без пятисекундной пачки: гость ждёт следующий вопрос.
    if (bookingActive(chat(m.chat.id))) return enqueue(m.chat.id, () => bookingInput(m.chat.id, text, m.from));
    return collect(m, text);
  }
}
