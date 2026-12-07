import { answerConcierge, normalizeHistory, type ChatMsg } from "@/lib/concierge";
import { replyLanguage } from "@/lib/ai-context";
import { toOldUzbek } from "@/lib/uz-alphabet";
import { contacts } from "@/content/contacts";
import { esc } from "@/lib/telegram";

/**
 * ИИ-помощник в Telegram — бот @ChimganDarbazaChatBot.
 *
 * Гость пишет боту и сразу получает ответы: домики, цены и свободные даты,
 * тюбинг, дорога, бронирование и отмена. Отвечает тот же консьерж, что и на
 * сайте (lib/concierge.ts): те же знания, правила отмены по оферте, три языка.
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
  return lang === "other" ? "en" : lang;
}

function isNight(now = Date.now()): boolean {
  const hour = new Date(now + 5 * 3600_000).getUTCHours(); // Ташкент, UTC+5 круглый год
  return hour >= 23 || hour < 8;
}

/** Узбекские строки — новой латиницей (ö ğ ş ç), как весь узбекский сайт с 07.12.2026. */
const COPY = {
  ru: {
    button: "👤 Написать администратору",
    start: `Здравствуйте! Я ИИ-помощник горного курорта CHIMGAN DARBAZA 🏔\nСпросите про домики, цены и свободные даты, тюбинг, дорогу, бронирование и отмену — отвечу сразу.\nЗахотите поговорить с администратором — нажмите кнопку под ответом, откроется чат ${HANDLE}.`,
    handover: `Нажмите кнопку ниже — откроется чат с администратором ${HANDLE}, ваш вопрос уже будет вписан, останется отправить.`,
    aiFailed: `Сейчас не получается ответить автоматически. Нажмите кнопку ниже — администратор ${HANDLE} ответит, ваш вопрос уже вписан.`,
    limit: "Вопросов много — дальше лучше с администратором: нажмите кнопку ниже, ваш последний вопрос уже вписан.",
    night: "Сейчас ночь — администратор ответит утром, после 08:00.",
    urgent: `Если срочно — позвоните: ${contacts.phone}`,
    nonText: "Я понимаю только текст — напишите вопрос словами. Фото или документ можно отправить администратору: кнопка ниже.",
    cancel: `Чтобы отменить или перенести бронь, напишите об этом в официальный Telegram ${HANDLE} (кнопка ниже — текст уже подготовлен), в WhatsApp ${contacts.phone} или через форму на сайте: ${SITE}/ru/contact. Срок считается от момента отправки туда. Этот чат с ботом официальным каналом не является.`,
    draft: "Здравствуйте! Пишу из ИИ-помощника.",
    draftQuestion: "Вопрос:",
    draftCancel: "Здравствуйте! Хочу отменить или перенести бронь.\nИмя:\nДаты брони:",
  },
  uz: {
    button: "👤 Administratorga yoziş",
    start: `Assalomu alaykum! Men CHIMGAN DARBAZA toğ kurortining sun'iy intellekt yordamçisiman 🏔\nUyçalar, narxlar va böş sanalar, tyubing, yöl, bron qiliş va bekor qiliş haqida sörang — darhol javob beraman.\nAdministrator bilan gaplaşmoqçi bölsangiz — javob ostidagi tugmani bosing, ${HANDLE} çati oçiladi.`,
    handover: `Quyidagi tugmani bosing — administrator ${HANDLE} bilan çat oçiladi, savolingiz allaqaçon yozilgan böladi, faqat yuboriş qoladi.`,
    aiFailed: `Hozir avtomatik javob bera olmayapman. Quyidagi tugmani bosing — administrator ${HANDLE} javob beradi, savolingiz allaqaçon yozilgan.`,
    limit: "Savollar köp — davomini administrator bilan gaplaşgan ma'qul: quyidagi tugmani bosing, oxirgi savolingiz allaqaçon yozilgan.",
    night: "Hozir tun — administrator ertalab, soat 08:00 dan keyin javob beradi.",
    urgent: `Şoşilinç bölsa, qönğiroq qiling: ${contacts.phone}`,
    nonText: "Men faqat matnni tuşunaman — savolingizni söz bilan yozing. Rasm yoki hujjatni administratorga yuborişingiz mumkin: quyidagi tugma.",
    cancel: `Bronni bekor qiliş yoki köçiriş uçun bu haqda rasmiy Telegram ${HANDLE} ga (quyidagi tugma — matn tayyor), WhatsApp ${contacts.phone} ga yoki saytdagi forma orqali yozing: ${SITE}/uz/contact. Muddat öşa yerga yuborilgan paytdan hisoblanadi. Bot bilan bu çat rasmiy kanal emas.`,
    draft: "Assalomu alaykum! Sun'iy intellekt yordamçisidan yozyapman.",
    draftQuestion: "Savol:",
    draftCancel: "Assalomu alaykum! Bronni bekor qilmoqçi yoki köçirmoqçiman.\nIsm:\nBron sanalari:",
  },
  en: {
    button: "👤 Message the administrator",
    start: `Hello! I'm the AI assistant of the CHIMGAN DARBAZA mountain resort 🏔\nAsk about cabins, prices and free dates, tubing, directions, booking and cancellation — I'll answer right away.\nWhen you'd like to talk to the administrator, tap the button under my reply: the ${HANDLE} chat will open.`,
    handover: `Tap the button below — a chat with our administrator ${HANDLE} will open with your question already typed in; just send it.`,
    aiFailed: `I can't answer automatically right now. Tap the button below — our administrator ${HANDLE} will reply; your question is already typed in.`,
    limit: "That's a lot of questions — it's best to continue with our administrator: tap the button below, your last question is already typed in.",
    night: "It's night now — the administrator will reply in the morning, after 08:00.",
    urgent: `If it's urgent, call ${contacts.phone}`,
    nonText: "I can only read text — please type your question. You can send photos or documents to the administrator: button below.",
    cancel: `To cancel or reschedule, send it in writing to our official Telegram ${HANDLE} (button below — the text is ready), to WhatsApp ${contacts.phone} or via the form on the website: ${SITE}/en/contact. The deadline counts from the moment you send it there. This chat with the bot is not an official channel.`,
    draft: "Hello! I'm writing from the AI assistant.",
    draftQuestion: "Question:",
    draftCancel: "Hello! I'd like to cancel or reschedule my booking.\nName:\nBooking dates:",
  },
} as const;

function copy(lang: Lang, key: keyof (typeof COPY)["ru"]): string {
  return COPY[lang][key];
}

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
  "ГОСТЬ ХОЧЕТ ОТМЕНИТЬ ИЛИ ПЕРЕНЕСТИ БРОНЬ. Ты бот: отменить или перенести бронь не можешь и отмену не подтверждаешь. Коротко назови, что положено по правилам отмены для его срока. Куда отправить отмену, скажет следующий абзац — сам каналы не перечисляй.";

// ── состояние чатов ───────────────────────────────────────────────────────────

type ChatState = {
  history: ChatMsg[];
  at: number;
  answers: number[];
  nonTextAt: number;
  lang: Lang;
  /** Последний вопрос по существу — он уйдёт в черновик администратору. */
  question?: string;
};

const chats = new Map<number, ChatState>();

function chat(chatId: number): ChatState {
  let s = chats.get(chatId);
  if (!s) {
    s = { history: [], at: 0, answers: [], nonTextAt: 0, lang: "ru" };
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

/** Для тестов: забыть всё состояние модуля. */
export function resetAssistantBotState(): void {
  chats.clear();
  queues.clear();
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

/** Гостю — к администратору: короткое пояснение и кнопка с готовым черновиком. */
async function toAdmin(chatId: number, key: "handover" | "aiFailed" | "limit"): Promise<void> {
  const s = chat(chatId);
  const parts = [copy(s.lang, key), isNight() ? copy(s.lang, "night") : "", copy(s.lang, "urgent")];
  await send(chatId, esc(parts.filter(Boolean).join("\n")), adminKeyboard(s.lang, s.question));
}

/** Вопрос — консьержу, ответ — гостю, под ответом кнопка к администратору. */
async function answer(chatId: number, text: string): Promise<void> {
  const s = chat(chatId);
  const now = Date.now();
  if (now - s.at > HISTORY_TTL_MS) s.history = [];
  s.question = text;

  s.answers = s.answers.filter((t) => now - t < 3600_000);
  if (s.answers.length >= MAX_ANSWERS_PER_HOUR) {
    await toAdmin(chatId, "limit");
    return;
  }

  // «Печатает…» гаснет у Telegram через ~5 секунд — повторяем, пока ИИ думает.
  const typing = () => tg("sendChatAction", { chat_id: chatId, action: "typing" });
  void typing();
  const timer = setInterval(() => void typing(), 4_500);

  const cancel = isCancelRequest(text);
  const history = normalizeHistory([...s.history, { role: "user", content: text }]);
  let out;
  try {
    out = await answerConcierge(history, s.lang, cancel ? { note: CANCEL_NOTE } : {});
  } finally {
    clearInterval(timer);
  }

  if (!out.ok) {
    await toAdmin(chatId, "aiFailed");
    return;
  }

  s.history = normalizeHistory([...history, { role: "assistant", content: out.reply }]);
  s.at = Date.now();
  s.answers.push(s.at);

  const html = toTelegramHtml(out.reply) + (cancel ? `\n\n${esc(copy(s.lang, "cancel"))}` : "");
  await send(chatId, html, adminKeyboard(s.lang, text, { cancel }));
  console.log(`[assistant-bot] chat ${chatId}: Q ${text.slice(0, 80).replace(/\n/g, " ")} | A ${out.reply.slice(0, 120).replace(/\n/g, " ")}`);
}

async function onMessage(m: TgMessage): Promise<void> {
  // Только личный чат с ботом: в группах бот молчит.
  if ((m.chat.type ?? "private") !== "private" || m.from?.is_bot) return;
  const chatId = m.chat.id;
  const s = chat(chatId);
  const text = (m.text ?? m.caption ?? "").trim();

  if (!text) {
    // Фото, голосовое, стикер: ИИ их не прочтёт — подсказка и кнопка к администратору.
    if (Date.now() - s.nonTextAt > NON_TEXT_NOTE_EVERY_MS) {
      s.nonTextAt = Date.now();
      await send(chatId, esc(copy(s.lang, "nonText")), adminKeyboard(s.lang, s.question));
    }
    return;
  }

  if (/^\/(start|help|menu)\b/.test(text)) {
    s.lang = guestLang("", m.from?.language_code);
    await send(chatId, esc(copy(s.lang, "start")), adminKeyboard(s.lang));
    return;
  }

  s.lang = guestLang(text, m.from?.language_code);
  if (wantsHuman(text)) {
    await toAdmin(chatId, "handover");
    return;
  }
  await answer(chatId, text);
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
    // Своих кнопок с callback у бота нет — только гасим «часики».
    await tg("answerCallbackQuery", { callback_query_id: update.callback_query.id });
    return;
  }
  if (update.message) {
    const m = update.message;
    return enqueue(m.chat.id, () => onMessage(m));
  }
}
