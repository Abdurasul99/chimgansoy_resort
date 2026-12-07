import { promises as fs } from "node:fs";
import path from "node:path";
import { answerConcierge, normalizeHistory, type ChatMsg, type ConciergeLocale } from "@/lib/concierge";
import { replyLanguage } from "@/lib/ai-context";
import { toOldUzbek } from "@/lib/uz-alphabet";
import { contacts } from "@/content/contacts";
import { esc, sendMessage as sendToStaff } from "@/lib/telegram";
import { adminChatIds } from "@/lib/request-delivery";

/**
 * ИИ-консьерж в личных сообщениях официального аккаунта @chimgandarbaza.
 *
 * Работает через Telegram Business: владелец аккаунта подключает бота
 * @ChimganDarbazaChatBot (Настройки → Telegram Business → Чат-боты), и
 * сообщения гостей приходят сюда как `business_message`. Бот отвечает от имени
 * аккаунта — гость видит переписку с @chimgandarbaza, а не с ботом.
 *
 * Отвечает тот же консьерж, что и на сайте (lib/concierge.ts): те же знания,
 * правила отмены по оферте, три языка. Отличия Telegram:
 *
 * - под каждым ответом кнопка «Связаться с администратором». Нажал гость или
 *   написал «позовите человека» — бот замолкает в этом чате, сотрудники
 *   получают уведомление в группу заявок, и администратор отвечает в том же
 *   чате прямо из аккаунта. Гость ничего не переключает;
 * - администратор сам написал гостю — бот тоже замолкает в этом чате: человеку
 *   не мешаем. Молчание длится HUMAN_PAUSE_MS и переживает перезапуск сайта;
 * - гость просит отменить или перенести бронь — ИИ отвечает по правилам, но не
 *   «принимает» отмену: по оферте этот чат — официальный письменный канал,
 *   срок считается от момента отправки, решение — за администратором, и он
 *   получает уведомление.
 *
 * Токен — TELEGRAM_BUSINESS_BOT_TOKEN, отдельный от бота @chimgandarbaza_bot
 * (lib/telegram.ts, TELEGRAM_STAFF_BOT_TOKEN): тот по-прежнему шлёт заявки в
 * группу сотрудников, и уведомления отсюда идут через него же.
 */

const API = "https://api.telegram.org";
const SITE = "https://chimgandarbaza.uz";

/** Сколько бот молчит в чате, который взял человек. */
const HUMAN_PAUSE_MS = 12 * 3600_000;
/** Разговор старше — начинаем с чистого листа (и снова представляемся). */
const HISTORY_TTL_MS = 3 * 3600_000;
const INTRO_EVERY_MS = 24 * 3600_000;
/** Больше ответов ИИ в чате за час — это уже разговор для человека (и квота ИИ). */
const MAX_ANSWERS_PER_HOUR = 20;
const NOTIFY_EVERY_MS = 20 * 60_000;
const NON_TEXT_NOTE_EVERY_MS = 6 * 3600_000;
const HUMAN_DATA = "human";

// ── Telegram API ──────────────────────────────────────────────────────────────

function botToken(): string {
  return process.env.TELEGRAM_BUSINESS_BOT_TOKEN?.trim() ?? "";
}

export function businessBotConfigured(): boolean {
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
      console.error(`[business-bot] ${method} failed: ${data.description ?? res.status}`);
      return null;
    }
    return data.result ?? null;
  } catch (e) {
    // Без URL запроса: в нём токен.
    console.error(`[business-bot] ${method} error: ${e instanceof Error ? e.name : "unknown"}`);
    return null;
  }
}

// ── типы обновлений ───────────────────────────────────────────────────────────

type TgUser = {
  id: number;
  is_bot?: boolean;
  first_name?: string;
  last_name?: string;
  username?: string;
  language_code?: string;
};

type TgMessage = {
  message_id: number;
  chat: { id: number; type?: string };
  from?: TgUser;
  text?: string;
  caption?: string;
  business_connection_id?: string;
  /** Есть только у исходящих, отправленных ботом от имени аккаунта, — то есть у наших собственных ответов. */
  sender_business_bot?: TgUser;
};

export type BusinessUpdate = {
  update_id?: number;
  business_connection?: {
    id: string;
    user: TgUser;
    is_enabled: boolean;
    rights?: { can_reply?: boolean };
    /** До Bot API 9.0 право было отдельным полем. */
    can_reply?: boolean;
  };
  business_message?: TgMessage;
  message?: TgMessage;
  callback_query?: { id: string; from: TgUser; data?: string; message?: TgMessage };
};

// ── язык и тексты ─────────────────────────────────────────────────────────────

type Lang = "ru" | "uz" | "en";

/** Язык гостя: по тексту, как у консьержа сайта; без букв — по языку Telegram. */
export function guestLang(text: string, languageCode?: string): Lang {
  const fallback: Lang = languageCode === "uz" ? "uz" : languageCode === "en" ? "en" : "ru";
  const lang = replyLanguage(text, fallback);
  return lang === "other" ? "en" : lang;
}

function isNight(now = Date.now()): boolean {
  const hour = new Date(now + 5 * 3600_000).getUTCHours(); // Ташкент, UTC+5 круглый год
  return hour >= 23 || hour < 8;
}

/** Узбекские строки — новой латиницей (ö ğ ş ç), как весь узбекский сайт с 07.12.2026. */
const COPY = {
  ru: {
    button: "👤 Связаться с администратором",
    intro: "🤖 Отвечает ИИ-помощник CHIMGAN DARBAZA. Нужен человек — нажмите кнопку под ответом или напишите «администратор».",
    handover: "Передал ваш вопрос администратору — он ответит здесь же, в этом чате. Пока он не ответит, я не буду вмешиваться.",
    aiFailed: "Сейчас не получается ответить автоматически — передал ваш вопрос администратору, он ответит здесь же, в этом чате.",
    limit: "Вопросов много — дальше вам поможет администратор, он ответит здесь же, в этом чате.",
    night: "Сейчас ночь — ответ придёт утром, после 08:00.",
    urgent: `Если срочно — позвоните: ${contacts.phone}`,
    already: "Администратор уже получил ваш вопрос и ответит здесь.",
    nonText: "Я понимаю только текст — напишите, пожалуйста, вопрос словами. Фото, голосовые и файлы администратор посмотрит сам.",
    directHuman: `Живой администратор отвечает в Telegram: ${contacts.telegram}\nИли позвоните: ${contacts.phone}`,
    start:
      "Здравствуйте! Я ИИ-помощник горного курорта CHIMGAN DARBAZA 🏔\nСпросите про домики, цены и свободные даты, тюбинг, дорогу, бронирование и отмену.",
  },
  uz: {
    button: "👤 Administrator bilan boğlaniş",
    intro: "🤖 CHIMGAN DARBAZA sun'iy intellekt yordamçisi javob bermoqda. Odam kerak bölsa — javob ostidagi tugmani bosing yoki «administrator» deb yozing.",
    handover: "Savolingizni administratorga yubordim — u şu çatning özida javob beradi. U javob bermagunça men aralaşmayman.",
    aiFailed: "Hozir avtomatik javob bera olmayapman — savolingizni administratorga yubordim, u şu çatning özida javob beradi.",
    limit: "Savollar köp — endi sizga administrator yordam beradi, u şu çatning özida javob beradi.",
    night: "Hozir tun — javob ertalab, soat 08:00 dan keyin keladi.",
    urgent: `Şoşilinç bölsa, qönğiroq qiling: ${contacts.phone}`,
    already: "Administrator savolingizni oldi va şu yerda javob beradi.",
    nonText: "Men faqat matnni tuşunaman — iltimos, savolingizni söz bilan yozing. Rasm, ovozli xabar va fayllarni administrator özi köradi.",
    directHuman: `Administrator Telegram'da javob beradi: ${contacts.telegram}\nYoki qönğiroq qiling: ${contacts.phone}`,
    start:
      "Assalomu alaykum! Men CHIMGAN DARBAZA toğ kurortining sun'iy intellekt yordamçisiman 🏔\nUyçalar, narxlar va böş sanalar, tyubing, yöl, bron qiliş va bekor qiliş haqida sörang.",
  },
  en: {
    button: "👤 Talk to a person",
    intro: "🤖 You're chatting with the CHIMGAN DARBAZA AI assistant. Need a person? Tap the button under the reply or type “administrator”.",
    handover: "I've passed your question to our administrator — they will reply right here in this chat. I won't step in until they do.",
    aiFailed: "I can't answer automatically right now — I've passed your question to our administrator, who will reply right here in this chat.",
    limit: "That's a lot of questions — our administrator will take it from here and reply right here in this chat.",
    night: "It's night now, so the reply will come in the morning, after 08:00.",
    urgent: `If it's urgent, call ${contacts.phone}`,
    already: "The administrator already has your question and will reply here.",
    nonText: "I can only read text — please type your question. The administrator will look at photos, voice messages and files.",
    directHuman: `A live administrator answers on Telegram: ${contacts.telegram}\nOr call ${contacts.phone}`,
    start:
      "Hello! I'm the AI assistant of the CHIMGAN DARBAZA mountain resort 🏔\nAsk about cabins, prices and free dates, tubing, directions, booking and cancellation.",
  },
} as const;

function copy(lang: Lang, key: keyof (typeof COPY)["ru"]): string {
  return COPY[lang][key];
}

function humanKeyboard(lang: Lang) {
  return { inline_keyboard: [[{ text: copy(lang, "button"), callback_data: HUMAN_DATA }]] };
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
  return (
    /(хочу|хотим|хотел|хотела|хотели|прошу|просим|нужно|надо|придется|вынужден[аы]?|давайте)[^.?!\n]{0,30}(отмен|перенес|перенос|аннулир|вернуть (деньги|предоплат))/.test(t) ||
    /(^|[^\p{L}])(отмените|перенесите|аннулируйте|отменяю|отменяем|переносим)([^\p{L}]|$)/u.test(t) ||
    /bekor qil(moqchi|ing|amiz|aman|ib bering)|ko'chir(moqchi|ing|ib bering|amiz)|qaytarib bering/.test(t) ||
    /(want|need|would like|have) to (cancel|reschedule|change the date|move)|please (cancel|reschedule)|cancel my (booking|reservation)/.test(t)
  );
}

const CANCEL_NOTE =
  "ГОСТЬ ПРОСИТ ОТМЕНИТЬ ИЛИ ПЕРЕНЕСТИ БРОНЬ. Сам ты бронь не отменяешь, не переносишь и отмену не подтверждаешь. Ответь: сообщение получено, этот чат — официальный письменный канал, срок считается от момента отправки сообщения; администратор рассмотрит его и ответит здесь же (в будни с 09:00 до 17:00). Если гость не назвал имя, даты и номер брони — попроси их. Затем коротко — что положено по правилам отмены для его срока.";

// ── состояние чатов ───────────────────────────────────────────────────────────

type ChatState = {
  history: ChatMsg[];
  at: number;
  introAt: number;
  answers: number[];
  notified: Record<string, number>;
  nonTextAt: number;
  lang: Lang;
  connection?: string;
  guest?: TgUser;
  lastText?: string;
};

const chats = new Map<number, ChatState>();

function chat(chatId: number): ChatState {
  let s = chats.get(chatId);
  if (!s) {
    s = { history: [], at: 0, introAt: 0, answers: [], notified: {}, nonTextAt: 0, lang: "ru" };
    chats.set(chatId, s);
    if (chats.size > 500) {
      const oldest = [...chats.entries()].sort((a, b) => a[1].at - b[1].at)[0];
      if (oldest) chats.delete(oldest[0]);
    }
  }
  return s;
}

/**
 * Чаты, которые ведёт человек, — в файле, а не только в памяти: после
 * выкладки сайт перезапускается, и бот не должен вклиниться в разговор, который
 * администратор ведёт прямо сейчас. Путь — как у файла переездов групп в
 * lib/telegram.ts: не в /var/lib/chimgan-blob, ту папку nginx отдаёт наружу.
 */
const pausedUntil = new Map<number, number>();
let pausedLoaded: Promise<void> | null = null;

function stateFile(): string {
  return (
    process.env.TELEGRAM_BUSINESS_STATE_FILE?.trim() ||
    path.join(/*turbopackIgnore: true*/ process.cwd(), ".next", "cache", "telegram-business-handover.json")
  );
}

function loadPaused(): Promise<void> {
  pausedLoaded ??= fs
    .readFile(stateFile(), "utf8")
    .then((raw) => {
      for (const [k, v] of Object.entries(JSON.parse(raw) as Record<string, unknown>)) {
        if (/^-?\d+$/.test(k) && typeof v === "number") pausedUntil.set(Number(k), v);
      }
    })
    .catch(() => undefined); // файла нет — никого не передавали
  return pausedLoaded;
}

async function savePaused(): Promise<void> {
  const now = Date.now();
  const live = Object.fromEntries([...pausedUntil].filter(([, until]) => until > now));
  try {
    await fs.mkdir(path.dirname(stateFile()), { recursive: true });
    await fs.writeFile(stateFile(), JSON.stringify(live), "utf8");
  } catch (e) {
    console.error("[business-bot] не удалось сохранить чаты администратора:", e);
  }
}

export async function isPaused(chatId: number): Promise<boolean> {
  await loadPaused();
  return (pausedUntil.get(chatId) ?? 0) > Date.now();
}

async function pauseChat(chatId: number): Promise<void> {
  await loadPaused();
  pausedUntil.set(chatId, Date.now() + HUMAN_PAUSE_MS);
  await savePaused();
}

/** Для тестов: забыть всё состояние модуля. */
export function resetBusinessBotState(): void {
  chats.clear();
  pausedUntil.clear();
  pausedLoaded = null;
  queues.clear();
}

/**
 * Сообщения одного чата — строго по очереди. Гость часто пишет тремя
 * сообщениями подряд; без очереди три ответа ИИ пришли бы вперемешку и без
 * истории друг друга. Разные чаты друг друга не ждут.
 */
const queues = new Map<number, Promise<void>>();

function enqueue(chatId: number, task: () => Promise<void>): Promise<void> {
  const prev = queues.get(chatId) ?? Promise.resolve();
  const run = prev.then(task).catch((e) => console.error("[business-bot] handler error:", e));
  queues.set(chatId, run);
  void run.finally(() => {
    if (queues.get(chatId) === run) queues.delete(chatId);
  });
  return run;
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

// ── уведомления сотрудникам ───────────────────────────────────────────────────

type Reason = "request" | "ai_failed" | "limit" | "cancel";

const STAFF_TITLE: Record<Reason, string> = {
  request: "🙋 <b>Гость просит администратора</b>",
  ai_failed: "⚠️ <b>ИИ не смог ответить — чат передан администратору</b>",
  limit: "🔁 <b>Много вопросов подряд — чат передан администратору</b>",
  cancel: "📝 <b>Гость пишет об отмене или переносе брони</b>",
};

function tashkentTime(now = Date.now()): string {
  const iso = new Date(now + 5 * 3600_000).toISOString();
  return `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)} ${iso.slice(11, 16)}`;
}

async function notifyStaff(reason: Reason, chatId: number, state: ChatState, text: string): Promise<void> {
  const now = Date.now();
  if (now - (state.notified[reason] ?? 0) < NOTIFY_EVERY_MS) return;
  state.notified[reason] = now;
  const ids = adminChatIds();
  if (ids.length === 0) {
    console.error("[business-bot] TELEGRAM_ADMIN_CHAT_ID не задан — уведомление не отправлено");
    return;
  }
  const g = state.guest;
  const name = [g?.first_name, g?.last_name].filter(Boolean).join(" ") || "Гость";
  const lines = [
    `${STAFF_TITLE[reason]} — Telegram @chimgandarbaza`,
    "",
    `Гость: <a href="tg://user?id=${chatId}">${esc(name)}</a>${g?.username ? ` @${esc(g.username)}` : ""}`,
    `Время: ${tashkentTime(now)} (Ташкент)`,
    text ? `Сообщение: «${esc(text.slice(0, 600))}»` : "",
    "",
    reason === "cancel"
      ? "Бот ответил по правилам отмены и сказал, что решение — за администратором. Срок отмены считается от времени сообщения."
      : `Ответьте гостю в личных сообщениях аккаунта @chimgandarbaza. Бот в этом чате молчит ${HUMAN_PAUSE_MS / 3600_000} ч.`,
  ].filter((l, i, all) => l !== "" || (i > 0 && all[i - 1] !== ""));
  await Promise.all(ids.map((id) => sendToStaff(id, lines.join("\n"))));
}

// ── обработка ─────────────────────────────────────────────────────────────────

async function send(chatId: number, connection: string | undefined, html: string, keyboard?: object): Promise<void> {
  await tg("sendMessage", {
    chat_id: chatId,
    text: html,
    parse_mode: "HTML",
    link_preview_options: { is_disabled: true },
    ...(connection ? { business_connection_id: connection } : {}),
    ...(keyboard ? { reply_markup: keyboard } : {}),
  });
}

/** Чат — человеку: бот замолкает, гость узнаёт об этом, сотрудники — тоже. */
async function handOver(chatId: number, reason: Exclude<Reason, "cancel">, text: string): Promise<void> {
  const state = chat(chatId);
  await pauseChat(chatId);
  const key = reason === "request" ? "handover" : reason === "ai_failed" ? "aiFailed" : "limit";
  const parts = [copy(state.lang, key), isNight() ? copy(state.lang, "night") : "", copy(state.lang, "urgent")];
  await send(chatId, state.connection, esc(parts.filter(Boolean).join("\n")));
  await notifyStaff(reason, chatId, state, text);
}

/** Вопрос — консьержу, ответ — гостю. В бизнес-чате под ответом кнопка «человек». */
async function answer(chatId: number, text: string, opts: { business: boolean }): Promise<void> {
  const state = chat(chatId);
  const now = Date.now();
  if (now - state.at > HISTORY_TTL_MS) state.history = [];

  state.answers = state.answers.filter((t) => now - t < 3600_000);
  if (opts.business && state.answers.length >= MAX_ANSWERS_PER_HOUR) {
    await handOver(chatId, "limit", text);
    return;
  }

  // «Печатает…» гаснет у Telegram через ~5 секунд — повторяем, пока ИИ думает.
  const typing = () =>
    tg("sendChatAction", {
      chat_id: chatId,
      action: "typing",
      ...(state.connection && opts.business ? { business_connection_id: state.connection } : {}),
    });
  void typing();
  const timer = setInterval(() => void typing(), 4_500);

  const cancel = opts.business && isCancelRequest(text);
  const history = normalizeHistory([...state.history, { role: "user", content: text }]);
  let out;
  try {
    out = await answerConcierge(history, state.lang satisfies ConciergeLocale, cancel ? { note: CANCEL_NOTE } : {});
  } finally {
    clearInterval(timer);
  }

  if (!out.ok) {
    if (opts.business) await handOver(chatId, "ai_failed", text);
    else await send(chatId, undefined, esc(copy(state.lang, "directHuman")));
    return;
  }

  state.history = normalizeHistory([...history, { role: "assistant", content: out.reply }]);
  state.at = Date.now();
  state.answers.push(state.at);

  const intro = opts.business && state.at - state.introAt > INTRO_EVERY_MS;
  if (intro) state.introAt = state.at;
  const html = (intro ? `<i>${esc(copy(state.lang, "intro"))}</i>\n\n` : "") + toTelegramHtml(out.reply);
  await send(chatId, opts.business ? state.connection : undefined, html, opts.business ? humanKeyboard(state.lang) : undefined);
  console.log(`[business-bot] chat ${chatId}: Q ${text.slice(0, 80).replace(/\n/g, " ")} | A ${out.reply.slice(0, 120).replace(/\n/g, " ")}`);

  if (cancel) await notifyStaff("cancel", chatId, state, text);
}

async function onBusinessMessage(m: TgMessage): Promise<void> {
  const chatId = m.chat.id;
  if (!m.business_connection_id) return;
  // Наш собственный ответ, отправленный от имени аккаунта.
  if (m.sender_business_bot) return;
  // Ответил человек из аккаунта @chimgandarbaza — чат за ним, бот не мешает.
  if (m.from && m.from.id !== chatId) {
    await pauseChat(chatId);
    console.log(`[business-bot] chat ${chatId}: ответил администратор — бот молчит ${HUMAN_PAUSE_MS / 3600_000} ч`);
    return;
  }
  if (m.from?.is_bot) return;

  const state = chat(chatId);
  state.connection = m.business_connection_id;
  if (m.from) state.guest = m.from;
  if (await isPaused(chatId)) return;

  const text = (m.text ?? m.caption ?? "").trim();
  if (!text) {
    // Фото, голосовое, стикер: ИИ их не прочтёт, а человек увидит в чате сам.
    if (Date.now() - state.nonTextAt > NON_TEXT_NOTE_EVERY_MS) {
      state.nonTextAt = Date.now();
      await send(chatId, state.connection, esc(copy(state.lang, "nonText")));
    }
    return;
  }

  state.lang = guestLang(text, m.from?.language_code);
  state.lastText = text;
  if (wantsHuman(text)) {
    await handOver(chatId, "request", text);
    return;
  }
  await answer(chatId, text, { business: true });
}

/** Гость нашёл самого бота и пишет ему напрямую — тоже консьерж, но без бизнес-аккаунта. */
async function onDirectMessage(m: TgMessage): Promise<void> {
  if ((m.chat.type ?? "private") !== "private" || m.from?.is_bot) return;
  const chatId = m.chat.id;
  const text = (m.text ?? "").trim();
  const state = chat(chatId);
  state.lang = guestLang(text.replace(/^\/\w+/, ""), m.from?.language_code);
  if (!text) return;
  if (/^\/start\b/.test(text)) {
    await send(chatId, undefined, esc(`${copy(state.lang, "start")}\n\n${copy(state.lang, "directHuman")}`));
    return;
  }
  if (wantsHuman(text)) {
    await send(chatId, undefined, esc(copy(state.lang, "directHuman")));
    return;
  }
  await answer(chatId, text, { business: false });
}

async function onCallback(cq: NonNullable<BusinessUpdate["callback_query"]>): Promise<void> {
  if (cq.data !== HUMAN_DATA) {
    await tg("answerCallbackQuery", { callback_query_id: cq.id });
    return;
  }
  const chatId = cq.message?.chat.id ?? cq.from.id;
  const state = chat(chatId);
  if (cq.message?.business_connection_id) state.connection = cq.message.business_connection_id;
  if (!state.guest) state.guest = cq.from;
  if (await isPaused(chatId)) {
    await tg("answerCallbackQuery", { callback_query_id: cq.id, text: copy(state.lang, "already") });
    return;
  }
  await tg("answerCallbackQuery", { callback_query_id: cq.id });
  await enqueue(chatId, () => handOver(chatId, "request", state.lastText ?? ""));
}

/**
 * Одно обновление от Telegram. Вызывается после ответа вебхуку (after() в
 * маршруте), поэтому думать ИИ может сколько нужно — Telegram не ждёт и не
 * присылает то же обновление повторно.
 */
export async function handleBusinessUpdate(update: BusinessUpdate): Promise<void> {
  if (update.business_connection) {
    const c = update.business_connection;
    const canReply = c.rights?.can_reply ?? c.can_reply ?? false;
    console.log(
      `[business-bot] подключение к аккаунту ${c.user?.username ? `@${c.user.username}` : c.user?.id}: ${c.is_enabled ? "включено" : "отключено"}, право отвечать: ${canReply ? "да" : "НЕТ"}`,
    );
    return;
  }
  if (update.business_message) {
    const m = update.business_message;
    return enqueue(m.chat.id, () => onBusinessMessage(m));
  }
  if (update.callback_query) return onCallback(update.callback_query);
  if (update.message) {
    const m = update.message;
    return enqueue(m.chat.id, () => onDirectMessage(m));
  }
}
