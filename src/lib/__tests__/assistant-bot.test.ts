import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const answerConcierge = vi.fn();
vi.mock("@/lib/concierge", async (orig) => ({
  ...(await orig<typeof import("@/lib/concierge")>()),
  answerConcierge: (...args: unknown[]) => answerConcierge(...args),
}));
// Правки оператора (галереи домиков) — пустые: альбомы из кода.
vi.mock("@/lib/site-overrides", async (orig) => {
  const real = await orig<typeof import("@/lib/site-overrides")>();
  return { ...real, readOverrides: async () => real.EMPTY };
});

import {
  acceptsBookingOffer,
  asksLegalLink,
  chosenOption,
  dropContactRedirects,
  dropModelBookingOffer,
  dropSiteLinks,
  looksLikeName,
  nameBesideContacts,
  offersBooking,
  offTopic,
  ordersChatIds,
  parseEmail,
  parseName,
  parsePhone,
  questionForAi,
  wantsToBook,
  type BookingDraft,
} from "@/lib/assistant-booking";
import {
  adminLink,
  asksWhoAnswers,
  handleAssistantUpdate,
  isCancelRequest,
  MANAGER_NOTE,
  resetAssistantBotState,
  smallTalk,
  toTelegramHtml,
  wantsHuman,
  withContactLine,
  type AssistantUpdate,
} from "@/lib/assistant-bot";
import { venueFacts } from "@/lib/venue-facts";
import { guestsStated, partyMatches } from "@/lib/concierge";

const GUEST = 5550001;

type Call = { method: string; body: Record<string, unknown> };
let calls: Call[] = [];

function msg(text: string | undefined, extra: Record<string, unknown> = {}): AssistantUpdate {
  return {
    message: {
      message_id: 1,
      chat: { id: GUEST, type: "private" },
      from: { id: GUEST, first_name: "Азиз", language_code: "ru" },
      text,
      ...extra,
    },
  };
}

const sent = () => calls.filter((c) => c.method === "sendMessage");
type Keyboard = { inline_keyboard: { text: string; url?: string; callback_data?: string }[][] };
/** Кнопка к администратору — единственная со ссылкой на t.me. */
const keys = (c: Call) => (c.body.reply_markup as Keyboard | undefined)?.inline_keyboard.flat() ?? [];
const button = (c: Call) => keys(c).find((b) => b.url?.startsWith("https://t.me/"))!;
const callbacks = (c: Call) => keys(c).map((b) => b.callback_data).filter(Boolean);
/** Черновик, который увидит администратор: из ?text= ссылки кнопки. */
const draftOf = (url: string) => decodeURIComponent(url.split("?text=")[1]);
/** Первая строка анкеты — даты и состав (16.12.2026); где проверяется шаг анкеты, её срезаем. */
const INTRO = /^(Заявка|Ariza|Ариза|Request): 📅[^\n]*\n\n/;

beforeEach(() => {
  process.env.TELEGRAM_ASSISTANT_BOT_TOKEN = "123:test";
  resetAssistantBotState();
  calls = [];
  answerConcierge.mockReset();
  answerConcierge.mockResolvedValue({ ok: true, reply: "Глэмпинг A-frame — уютный домик на двоих 😊" });
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: { body: string }) => {
      calls.push({ method: String(url).split("/").pop()!, body: JSON.parse(init.body) });
      return new Response(JSON.stringify({ ok: true, result: true }));
    }),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("кого звать: человека или ИИ", () => {
  it.each([
    "Позовите администратора",
    "хочу поговорить с человеком",
    "Можно связаться с живым человеком?",
    "оператор",
    "Администратор, пожалуйста",
    "соедините с менеджером",
    "Administrator bilan bog'lanmoqchiman",
    "Administrator bilan boğlanmoqçiman",
    "operator kerak",
    "jonli odam bilan gaplashsam bo'ladimi",
    "Can I talk to a human?",
    "real person please",
    "connect me to the manager",
    "Можно с администратором поговорить?",
    // Бот не звонит — просьба перезвонить тоже к администратору (прогон 14.12.2026).
    "позвоните мне",
    "Перезвоните пожалуйста",
    "наберите меня",
    "menga qo'ng'iroq qiling",
    "please call me back",
  ])("человек: %s", (text) => expect(wantsHuman(text)).toBe(true));

  it.each([
    "Нужен домик на 4 человека",
    "Хочу забронировать шале на 6 человек",
    "Во сколько работает администратор?",
    "Администратор подтвердит бронь?",
    "5 человек",
    "4 odam uchun uycha kerak",
    "Is the chalet good for one person?",
    "Сколько стоит глэмпинг?",
    "можно позвонить?",
    "какой у вас номер телефона",
    "перезвоню позже",
  ])("ИИ: %s", (text) => expect(wantsHuman(text)).toBe(false));
});

describe("просьба отменить бронь — не вопрос о правилах", () => {
  it.each([
    "Хочу отменить бронь на 20 декабря",
    "Прошу перенести бронь на следующую неделю",
    "отмените, пожалуйста, бронь",
    "Bronni bekor qilmoqchiman",
    "I want to cancel my booking",
  ])("просьба: %s", (text) => expect(isCancelRequest(text)).toBe(true));

  it.each([
    "Какие условия отмены?",
    "Хочу узнать правила переноса",
    "Сколько вернут, если отменить за 3 дня?",
    "What is your cancellation policy?",
    "Надо перенести заезд на час позже",
  ])("вопрос: %s", (text) => expect(isCancelRequest(text)).toBe(false));
});

describe("разметка ответа для Telegram", () => {
  it("ссылки сайта — полными, звонок — номером, остальное экранировано", () => {
    const html = toTelegramHtml(
      "**Цена** <1 000 000 & ниже\n[бронь](/ru/bron) · [+998 70 176 00 11](tel:+998701760011) · [Карты](https://yandex.uz/maps/x)",
    );
    expect(html).toContain('<a href="https://chimgandarbaza.uz/ru/bron">бронь</a>');
    // Без пробелов — так Telegram делает номер нажимаемым (владелец, 12.12.2026).
    expect(html).toContain("+998701760011");
    expect(html).not.toContain("+998 70");
    expect(html).not.toContain("tel:");
    expect(html).toContain('<a href="https://yandex.uz/maps/x">Карты</a>');
    expect(html).toContain("&lt;1 000 000 &amp; ниже");
    expect(html).not.toContain("**");
  });

  it("неизвестная схема ссылки — только текст", () => {
    expect(toTelegramHtml("[клик](javascript:void0)")).toBe("клик");
    expect(toTelegramHtml("[клик](javascript:alert(1))")).not.toContain("<a");
  });
});

describe("кнопка к администратору @chimgandarbaza", () => {
  it("открывает официальный аккаунт с вопросом гостя в черновике", () => {
    const url = adminLink("ru", "Есть свободные шале на 20 декабря?");
    expect(url.startsWith("https://t.me/chimgandarbaza?text=")).toBe(true);
    expect(draftOf(url)).toBe("Здравствуйте!\nВопрос: Есть свободные шале на 20 декабря?");
  });

  it("длинный вопрос обрезается по слову — ссылка кнопки не резиновая", () => {
    const url = adminLink("ru", "слово ".repeat(100));
    expect(draftOf(url).length).toBeLessThan(260);
    expect(draftOf(url).endsWith("…")).toBe(true);
  });

  it("отмена — шаблон с именем и датами брони, на языке гостя", () => {
    expect(draftOf(adminLink("ru", "x", { cancel: true }))).toBe(
      "Здравствуйте! Хочу отменить или перенести бронь.\nИмя:\nДаты брони:",
    );
    expect(draftOf(adminLink("uz", undefined, { cancel: true }))).toMatch(/köçirmoqçiman/);
  });
});

describe("чат с ботом", () => {
  it("/start — приветствие без кнопок: фото и локация — по просьбе словами", async () => {
    await handleAssistantUpdate(msg("/start"));
    const [m] = sent();
    // По имени и с тем, чем помочь; короче и без лишней вежливости (владелец, 12.12.2026).
    expect(String(m.body.text)).toMatch(/^Здравствуйте, Азиз! Это CHIMGAN DARBAZA — горный курорт в Чимгане/);
    expect(String(m.body.text)).toMatch(/ресторан «Сазанчик», тюбинг и дорогу/);
    // Владелец, 08.12.2026: бот не представляется ИИ-помощником.
    expect(String(m.body.text)).not.toMatch(/ИИ|искусственн|нейросет|бот/i);
    // Владелец, 08.12.2026: кнопку «Написать администратору» — убрать.
    // Следом — «Фото» и «Локация»: «только после того как попросят».
    expect(m.body.reply_markup).toBeUndefined();
    expect(String(m.body.text)).toMatch(/Пришлю фото, видео и локацию\./);
    expect(String(m.body.text)).toMatch(/Пишите на русском, узбекском или английском\./);
    // Администратор — Telegram и номер без пробелов: оба нажимаются.
    expect(String(m.body.text)).toMatch(/Администратор: @chimgandarbaza, \+998701760011$/);
    expect(answerConcierge).not.toHaveBeenCalled();
  });

  it("/start по-английски и по-узбекски — тоже без кнопки, путь к администратору словами", async () => {
    await handleAssistantUpdate(msg("/start", { from: { id: GUEST, language_code: "en" } }));
    await handleAssistantUpdate(msg("/start", { from: { id: GUEST, language_code: "uz" } }));
    const [en, uz] = sent();
    expect(String(en.body.text)).toMatch(/Administrator: @chimgandarbaza, \+998701760011$/);
    expect(String(uz.body.text)).toMatch(/Administrator: @chimgandarbaza, \+998701760011$/);
    expect(button(en)).toBeUndefined();
    expect(button(uz)).toBeUndefined();
  });

  // 08.12.2026: английский Telegram → приветствие по-английски, «пиши на русском»
  // → ИИ ответил «Привет! Чем могу помочь?».
  it("«пиши на русском» — полное приветствие по-русски, на «вы», без ИИ; /start потом тоже по-русски", async () => {
    const en = { from: { id: GUEST, first_name: "Abdurasul", language_code: "en" } };
    await handleAssistantUpdate(msg("/start", en));
    await handleAssistantUpdate(msg("пиши на русском", en));
    expect(answerConcierge).not.toHaveBeenCalled();
    expect(String(sent()[1].body.text)).toMatch(/^Хорошо, пишу по-русски\.\n\nЗдравствуйте, Abdurasul! Это CHIMGAN DARBAZA/);
    await handleAssistantUpdate(msg("/start", en));
    expect(String(sent()[2].body.text)).toMatch(/^Здравствуйте, Abdurasul!/);
  });

  it.each([
    ["Özbekça yozing", "uz", /^Albatta, özbekça yozaman\.\n\nAssalomu alaykum, Азиз! Bu CHIMGAN DARBAZA/],
    ["o'zbek tilida yozing iltimos", "uz", /^Albatta, özbekça yozaman/],
    ["Can you write in English please?", "en", /^Sure, I'll write in English\.\n\nHello, Азиз! This is CHIMGAN DARBAZA/],
    ["по-английски", "en", /^Sure, I'll write in English/],
    ["Можно по-русски?", "ru", /^Хорошо, пишу по-русски/],
  ])("«%s» — переход на %s", async (text, _lang, re) => {
    await handleAssistantUpdate(msg(text));
    expect(answerConcierge).not.toHaveBeenCalled();
    expect(String(sent()[0].body.text)).toMatch(re);
  });

  it("«Есть меню на английском?» — вопрос о меню, а не смена языка", async () => {
    await handleAssistantUpdate(msg("Есть меню на английском?"));
    expect(answerConcierge).toHaveBeenCalledTimes(1);
  });

  it("вопрос — ответ консьержа, под ним предложение фото домиков и кнопка «показать»", async () => {
    await handleAssistantUpdate(msg("Сколько стоит глэмпинг?"));
    const [history, locale] = answerConcierge.mock.calls[0];
    expect(locale).toBe("ru");
    expect(history.at(-1)).toEqual({ role: "user", content: "Сколько стоит глэмпинг?" });

    const [m] = sent();
    expect(m.body.chat_id).toBe(GUEST);
    expect(m.body.parse_mode).toBe("HTML");
    expect(m.body.business_connection_id).toBeUndefined();
    expect(String(m.body.text)).toMatch(/^Глэмпинг A-frame — уютный домик на двоих 😊/);
    // Призыв к действию — кнопкой (владелец, 12.12.2026); «да» словами тоже работает.
    expect(String(m.body.text)).toMatch(/\n\n📸 Прислать фото домиков\?$/);
    expect(keys(m)).toEqual([{ text: "📸 Да, показать фото", callback_data: "po:glamping" }]);

    // История разговора идёт в следующий вопрос.
    await handleAssistantUpdate(msg("А шале?"));
    expect(answerConcierge.mock.calls[1][0]).toHaveLength(3);
  });

  it("«позовите администратора» — без ИИ: кнопка, в черновике прошлый вопрос по существу", async () => {
    await handleAssistantUpdate(msg("Есть свободные шале на 20 декабря?"));
    await handleAssistantUpdate(msg("Позовите администратора"));
    expect(answerConcierge).toHaveBeenCalledTimes(1);
    const m = sent()[1];
    expect(String(m.body.text)).toMatch(/откроется чат с администратором @chimgandarbaza/);
    expect(String(m.body.text)).toContain("+998701760011");
    expect(draftOf(button(m).url!)).toContain("Вопрос: Есть свободные шале на 20 декабря?");
  });

  it("просьба отменить бронь: ИИ не принимает отмену, гость получает официальный канал и шаблон", async () => {
    await handleAssistantUpdate(msg("Хочу отменить бронь на 20 декабря"));
    const opts = answerConcierge.mock.calls[0][2] as { note?: string };
    expect(opts.note).toMatch(/отмену не подтверждаешь/);
    const m = sent()[0];
    expect(String(m.body.text)).toMatch(/официальный Telegram @chimgandarbaza/);
    expect(String(m.body.text)).toMatch(/Этот чат для отмены и переноса официальным каналом не является/);
    expect(draftOf(button(m).url!)).toMatch(/^Здравствуйте! Хочу отменить или перенести бронь\./);
  });

  it("ИИ не ответил — гость не остаётся без ответа: кнопка к администратору и телефон", async () => {
    answerConcierge.mockResolvedValue({ ok: false, error: "unavailable" });
    await handleAssistantUpdate(msg("Есть свободные домики на субботу?"));
    const m = sent()[0];
    expect(String(m.body.text)).toMatch(/не получается ответить/);
    expect(String(m.body.text)).toContain("+998701760011");
    expect(draftOf(button(m).url!)).toContain("Есть свободные домики на субботу?");
  });

  it("больше 20 ответов за час — дальше к администратору, без ИИ", async () => {
    for (let i = 0; i < 20; i++) await handleAssistantUpdate(msg(`вопрос ${i}`));
    await handleAssistantUpdate(msg("ещё вопрос"));
    expect(answerConcierge).toHaveBeenCalledTimes(20);
    expect(String(sent().at(-1)!.body.text)).toMatch(/Дальше удобнее с администратором/);
  });

  it("узбекский гость — ответ на узбекском; позвал администратора — кнопка и черновик новой латиницей", async () => {
    await handleAssistantUpdate(msg("Glemping narxi qancha?", { from: { id: GUEST, language_code: "uz" } }));
    expect(answerConcierge.mock.calls[0][1]).toBe("uz");
    await handleAssistantUpdate(msg("Administrator bilan bog'lanmoqchiman", { from: { id: GUEST, language_code: "uz" } }));
    const b = button(sent().at(-1)!);
    expect(b.text).toBe("👤 Administratorga yoziş");
    // Даты и состав — главное для менеджера (Роман, 16.12.2026): расчёта не было — пустые строки, гость допишет.
    expect(draftOf(b.url!)).toMatch(/^Assalomu alaykum!\nSanalar:\nMehmonlar:\nSavol: /);
  });

  it("ИИ занят — одна повторная попытка, гость получает ответ, а не отказ", async () => {
    answerConcierge.mockResolvedValueOnce({ ok: false, error: "unavailable" });
    await handleAssistantUpdate(msg("Есть свободные домики на субботу?"));
    expect(answerConcierge).toHaveBeenCalledTimes(2);
    expect(String(sent().at(-1)!.body.text)).not.toMatch(/не получается ответить/);
  });

  it("«Привет», «Спасибо», «Ок» — тёплый ответ сразу, без ИИ", async () => {
    await handleAssistantUpdate(msg("Привет!"));
    await handleAssistantUpdate(msg("Спасибо большое 🙏"));
    await handleAssistantUpdate(msg("ок"));
    expect(answerConcierge).not.toHaveBeenCalled();
    const [hello, thanks, ack] = sent().map((m) => String(m.body.text));
    // Коротко, без «Будем рады видеть вас» (владелец, 12.12.2026).
    expect(hello).toMatch(/^Здравствуйте, Азиз! Чем помочь\?/);
    expect(thanks).toBe("Пожалуйста! Будут вопросы — пишите.");
    expect(ack).toBe("Хорошо. Будут вопросы — пишите.");
    expect(sent()[0].body.reply_markup).toBeUndefined();
  });

  it("приветствие с вопросом — к консьержу, а не шаблон", async () => {
    await handleAssistantUpdate(msg("Здравствуйте, есть шале на субботу?"));
    expect(answerConcierge).toHaveBeenCalledTimes(1);
  });

  // Проверка 09.12.2026: такие сообщения уходили к ИИ и тратили ~6 500 токенов общей квоты.
  it.each([
    ["ок спасибо", "thanks"],
    ["Хорошо, спасибо!", "thanks"],
    ["спасибо за информацию", "thanks"],
    ["Спасибо, понятно", "thanks"],
    ["Всё понятно, спасибо большое", "thanks"],
    ["Рахмат", "thanks"],
    ["Ассалому алайкум", "hello"],
    ["Салом", "hello"],
    ["👍", "ack"],
    ["🙏🏻", "ack"],
    ["ок понятно", "ack"],
  ])("«%s» — без ИИ (%s)", (text, kind) => expect(smallTalk(text)).toBe(kind));

  it.each(["спасибо, а завтрак есть?", "ок, а на 2 ночи?", "?", "спасибо, забронируйте шале"])(
    "«%s» — уже вопрос, к консьержу",
    (text) => expect(smallTalk(text)).toBeNull(),
  );

  it("«Вы живой человек?» — честный ответ без ИИ и кнопка к администратору (не «соединю»)", async () => {
    for (const q of ["Вы живой человек?", "ты бот?", "Это бот или человек?", "я с ботом переписываюсь?"]) {
      expect(asksWhoAnswers(q)).toBe(true);
    }
    expect(asksWhoAnswers("бот может забронировать?")).toBe(false);
    expect(asksWhoAnswers("человек 5 поместится?")).toBe(false);
    await handleAssistantUpdate(msg("Вы живой человек?"));
    await handleAssistantUpdate(msg("Siz botmisiz?", { from: { id: GUEST, language_code: "uz" } }));
    await handleAssistantUpdate(msg("are you a bot?", { from: { id: GUEST, language_code: "en" } }));
    expect(answerConcierge).not.toHaveBeenCalled();
    const [ru, uz, en] = sent();
    expect(String(ru.body.text)).toMatch(/^Я автоматический онлайн-консьерж CHIMGAN DARBAZA/);
    expect(button(ru).text).toBe("👤 Написать администратору");
    expect(String(uz.body.text)).toMatch(/avtomatik onlayn-konsyerjiman/);
    expect(String(en.body.text)).toMatch(/^I'm the automated online concierge/);
  });

  it("бот уже поздоровался — консьерж знает об этом и второй раз не здоровается", async () => {
    await handleAssistantUpdate(msg("Привет"));
    await handleAssistantUpdate(msg("есть шале на субботу?"));
    expect(answerConcierge.mock.calls[0][2]).toMatchObject({ greeted: true });
  });

  it("по-узбекски и по-английски — приветствие и благодарность на языке гостя", async () => {
    await handleAssistantUpdate(msg("Assalomu alaykum", { from: { id: GUEST, first_name: "Aziz", language_code: "uz" } }));
    await handleAssistantUpdate(msg("Thank you!", { from: { id: GUEST, language_code: "en" } }));
    const [uz, en] = sent().map((m) => String(m.body.text));
    expect(uz).toMatch(/^Assalomu alaykum, Aziz! Qanday yordam kerak\?/);
    expect(en).toMatch(/^You're welcome!/);
    expect(answerConcierge).not.toHaveBeenCalled();
  });

  it("фото без подписи — одна подсказка писать текстом, без ИИ", async () => {
    await handleAssistantUpdate(msg(undefined));
    await handleAssistantUpdate(msg(undefined));
    expect(answerConcierge).not.toHaveBeenCalled();
    expect(sent()).toHaveLength(1);
    expect(String(sent()[0].body.text)).toMatch(/понимаю только текст/);
  });

  // Владелец, 08.12.2026: три сообщения подряд — один ответ на все три.
  it("три сообщения подряд — один вопрос к ИИ и один ответ", async () => {
    await Promise.all([
      handleAssistantUpdate(msg("на завтра есть свободные номера?")),
      handleAssistantUpdate(msg("и по чем стоит")),
      handleAssistantUpdate(msg("и опиши каждый номер дай коротко инфо")),
    ]);
    expect(answerConcierge).toHaveBeenCalledTimes(1);
    expect(answerConcierge.mock.calls[0][0]).toEqual([
      { role: "user", content: "на завтра есть свободные номера?\nи по чем стоит\nи опиши каждый номер дай коротко инфо" },
    ]);
    expect(sent()).toHaveLength(1);
  });

  it("гость дописал, пока ИИ думал, — первый ответ не уходит, ответ один на всё", async () => {
    let release!: () => void;
    answerConcierge.mockImplementationOnce(
      () => new Promise((r) => (release = () => r({ ok: true, reply: "ответ только на первое" }))),
    );
    answerConcierge.mockResolvedValueOnce({ ok: true, reply: "ответ на оба" });
    const first = handleAssistantUpdate(msg("на завтра есть свободные номера?"));
    await new Promise((r) => setTimeout(r, 10));
    expect(answerConcierge).toHaveBeenCalledTimes(1);
    const second = handleAssistantUpdate(msg("и опиши каждый номер"));
    await new Promise((r) => setTimeout(r, 10));
    release();
    await Promise.all([first, second]);
    expect(answerConcierge).toHaveBeenCalledTimes(2);
    expect(answerConcierge.mock.calls[1][0].at(-1).content).toBe("на завтра есть свободные номера?\nи опиши каждый номер");
    expect(sent().map((m) => String(m.body.text))).toEqual(["ответ на оба"]);
  });

  it("отброшенный ответ тоже считается в лимит 20 обращений к ИИ в час", async () => {
    for (let i = 0; i < 19; i++) await handleAssistantUpdate(msg(`вопрос ${i}`));
    let release!: () => void;
    answerConcierge.mockImplementationOnce(() => new Promise((r) => (release = () => r({ ok: true, reply: "лишний" }))));
    const first = handleAssistantUpdate(msg("вопрос 19"));
    await new Promise((r) => setTimeout(r, 10));
    const second = handleAssistantUpdate(msg("и ещё"));
    await new Promise((r) => setTimeout(r, 10));
    release();
    await Promise.all([first, second]);
    // 20-е обращение отброшено, на склейку ИИ уже не зовут — сразу к администратору.
    expect(answerConcierge).toHaveBeenCalledTimes(20);
    expect(String(sent().at(-1)!.body.text)).toMatch(/Дальше удобнее с администратором/);
  });

  it("новое сообщение после ответа — отдельный вопрос, с историей", async () => {
    await handleAssistantUpdate(msg("вопрос 1"));
    answerConcierge.mockResolvedValueOnce({ ok: true, reply: "второй" });
    await handleAssistantUpdate(msg("вопрос 2"));
    expect(answerConcierge.mock.calls[1][0].map((m: { content: string }) => m.content)).toEqual([
      "вопрос 1",
      "Глэмпинг A-frame — уютный домик на двоих 😊",
      "вопрос 2",
    ]);
    expect(sent()).toHaveLength(2);
  });

  it("в группах молчит", async () => {
    await handleAssistantUpdate({
      message: { message_id: 1, chat: { id: -100, type: "supergroup" }, from: { id: 42 }, text: "цены?" },
    });
    expect(calls).toHaveLength(0);
  });

  it("если бота всё же подключат к бизнес-аккаунту — от имени аккаунта не пишет", async () => {
    await handleAssistantUpdate({
      business_message: { message_id: 1, chat: { id: GUEST }, from: { id: GUEST }, text: "цены?" },
    });
    expect(calls).toHaveLength(0);
    expect(answerConcierge).not.toHaveBeenCalled();
  });
});

describe("фото и локация (владелец, 08.12.2026)", () => {
  const media = () => calls.filter((c) => c.method === "sendMediaGroup");

  it("бот сам предлагает фото домиков, «да» — альбомы без ИИ; предложение — один раз", async () => {
    answerConcierge.mockResolvedValue({ ok: true, reply: "На завтра свободны глэмпинг A-frame и шале 😊" });
    await handleAssistantUpdate(msg("Есть домики на завтра?"));
    expect(String(sent()[0].body.text)).toMatch(/📸 Прислать фото домиков\?$/);
    await handleAssistantUpdate(msg("Да, пожалуйста"));
    expect(answerConcierge).toHaveBeenCalledTimes(1);
    expect(media()).toHaveLength(2); // глэмпинг и шале
    // Фото уже были — второй ответ про домики без предложения.
    await handleAssistantUpdate(msg("А на субботу?"));
    expect(String(sent().at(-1)!.body.text)).not.toMatch(/📸/);
  });

  it("кнопка «📸 Да, показать фото» — альбомы без ИИ, кнопка под ответом убирается", async () => {
    answerConcierge.mockResolvedValue({ ok: true, reply: "На завтра свободны глэмпинг A-frame и шале 😊" });
    await handleAssistantUpdate(msg("Есть домики на завтра?"));
    expect(callbacks(sent()[0])).toEqual(["po:glamping,cottage"]);
    await handleAssistantUpdate({
      callback_query: { id: "q", from: { id: GUEST }, data: "po:glamping,cottage", message: { message_id: 2, chat: { id: GUEST, type: "private" } } },
    });
    expect(answerConcierge).toHaveBeenCalledTimes(1);
    expect(media()).toHaveLength(2);
    expect(calls.find((c) => c.method === "editMessageReplyMarkup")?.body.reply_markup).toEqual({ inline_keyboard: [] });
  });

  it("«да» без предложения или после другого вопроса — к ИИ, фото не шлём", async () => {
    answerConcierge.mockResolvedValue({ ok: true, reply: "Шале свободно" });
    await handleAssistantUpdate(msg("Есть шале на завтра?"));
    await handleAssistantUpdate(msg("Сколько ехать от Ташкента?"));
    await handleAssistantUpdate(msg("да"));
    expect(media()).toHaveLength(0);
    expect(answerConcierge).toHaveBeenCalledTimes(3);
  });

  it("по-узбекски и по-английски — предложение на языке гостя, «ha» и «yes» работают", async () => {
    answerConcierge.mockResolvedValue({ ok: true, reply: "Ertaga şale böş 😊" });
    await handleAssistantUpdate(msg("Ertaga şale bormi?", { from: { id: GUEST, language_code: "uz" } }));
    expect(String(sent().at(-1)!.body.text)).toMatch(/📸 Uyçalar rasmlarini yuboraymi\?$/);
    expect(keys(sent().at(-1)!)[0].text).toBe("📸 Ha, körsating");
    await handleAssistantUpdate(msg("ha", { from: { id: GUEST, language_code: "uz" } }));
    expect(media().length + calls.filter((c) => c.method === "sendPhoto").length).toBeGreaterThan(0);

    resetAssistantBotState();
    calls = [];
    answerConcierge.mockResolvedValue({ ok: true, reply: "The restaurant Sazanchik is open daily." });
    await handleAssistantUpdate(msg("Is there a restaurant?", { from: { id: GUEST, language_code: "en" } }));
    expect(String(sent().at(-1)!.body.text)).toMatch(/📸 Send photos of the restaurant\?$/);
    await handleAssistantUpdate(msg("Yes please", { from: { id: GUEST, language_code: "en" } }));
    expect(media()).toHaveLength(1);
  });

  it("гость сам попросил фото вместе с вопросом — без предложения под ответом", async () => {
    answerConcierge.mockResolvedValue({ ok: true, reply: "Шале — 3 400 000 сум за ночь" });
    await handleAssistantUpdate(msg("Сколько стоит шале? И скиньте фото"));
    expect(String(sent()[0].body.text)).not.toMatch(/📸 Хотите/);
    expect(media().length).toBeGreaterThan(0);
  });

  it("«скиньте фото шале» — альбом шале без ИИ, подпись без ссылки на сайт", async () => {
    await handleAssistantUpdate(msg("Скиньте фото шале"));
    expect(answerConcierge).not.toHaveBeenCalled();
    const [album] = media();
    const items = album.body.media as { type: string; media: string; caption?: string }[];
    expect(items.length).toBeGreaterThan(3);
    expect(items.length).toBeLessThanOrEqual(10);
    expect(items.every((i) => i.type === "photo" && i.media.startsWith("https://chimgandarbaza.uz/images/"))).toBe(true);
    // Бот — справочная, а не путь на сайт (владелец, 09.12.2026): подпись без ссылки.
    expect(items[0].caption).toBe("Шале — снаружи и внутри");
    // Под альбомом — подсказка про даты и те же кнопки.
    expect(String(sent().at(-1)!.body.text)).toMatch(/^Напишите даты и сколько вас/);
  });

  it("в альбоме шале есть и фасады, и комнаты", async () => {
    await handleAssistantUpdate(msg("покажите фото шале"));
    const urls = (media()[0].body.media as { media: string }[]).map((i) => i.media).join(" ");
    expect(urls).toMatch(/2026-08\/chalet-/); // снаружи
    expect(urls).toMatch(/chalet-2026-08\/|rooms\/chalet-(bedroom|kitchen|lounge|dining|bathroom)/); // внутри
  });

  it("фото без уточнения — подборка и кнопки выбора", async () => {
    await handleAssistantUpdate(msg("Покажите фотографии"));
    expect(media()).toHaveLength(1);
    expect(callbacks(sent().at(-1)!)).toEqual(["ph:glamping", "ph:cottage", "ph:yurt", "ph:territory", "ph:tubing", "ph:restaurant"]);
  });

  it("«покажите ресторан» — зал, завтрак и блюда «Сазанчика» и подсказка про цены блюд", async () => {
    await handleAssistantUpdate(msg("Покажите ресторан"));
    expect(answerConcierge).not.toHaveBeenCalled();
    const items = media()[0].body.media as { media: string; caption?: string }[];
    expect(items.every((i) => i.media.startsWith("https://chimgandarbaza.uz/images/restaurant/story/"))).toBe(true);
    expect(items.map((i) => i.media).join(" ")).toMatch(/breakfast-.*lagman/);
    expect(items[0].caption).toBe("Ресторан «Сазанчик» — зал, бар, завтрак и блюда");
    expect(String(sent().at(-1)!.body.text)).toMatch(/сколько стоит плов/);
  });

  it("«покажите меню» — фото ресторана И ответ консьержа про меню", async () => {
    await handleAssistantUpdate(msg("Покажите меню"));
    expect(answerConcierge).toHaveBeenCalledTimes(1);
    expect(media()).toHaveLength(1);
  });

  it("юрта без своих фото — честно говорит, а не шлёт чужой домик", async () => {
    await handleAssistantUpdate(msg("фото юрты"));
    const urls = media().flatMap((c) => (c.body.media as { media: string }[]).map((i) => i.media));
    expect(urls.some((u) => /aframe/.test(u))).toBe(false);
  });

  it("«локация» — точка на карте и кнопки Яндекс и Google, без ИИ", async () => {
    await handleAssistantUpdate(msg("Скиньте локацию"));
    expect(answerConcierge).not.toHaveBeenCalled();
    const venue = calls.find((c) => c.method === "sendVenue")!;
    expect(venue.body.latitude).toBeCloseTo(41.51888, 4);
    expect(venue.body.longitude).toBeCloseTo(69.990573, 4);
    const kb = (sent().at(-1)!.body.reply_markup as Keyboard).inline_keyboard.flat().map((b) => b.url);
    expect(kb.some((u) => u?.startsWith("https://yandex."))).toBe(true);
    expect(kb.some((u) => u?.startsWith("https://maps.google."))).toBe(true);
  });

  it("вопрос о цене с просьбой о фото — сначала ответ консьержа, потом альбом", async () => {
    await handleAssistantUpdate(msg("Сколько стоит глэмпинг на 20 декабря и скиньте фото"));
    expect(answerConcierge).toHaveBeenCalledTimes(1);
    const order = calls.map((c) => c.method).filter((m) => m === "sendMessage" || m === "sendMediaGroup");
    expect(order[0]).toBe("sendMessage");
    expect(order).toContain("sendMediaGroup");
  });

  it("кнопки: «📸 Фото» — выбор, «ph:glamping» — альбом, «📍 Локация» — точка", async () => {
    const cb = (data: string): AssistantUpdate => ({
      callback_query: { id: "q", from: { id: GUEST }, data, message: { message_id: 2, chat: { id: GUEST, type: "private" } } },
    });
    await handleAssistantUpdate(cb("m:photos"));
    expect(calls.some((c) => c.method === "answerCallbackQuery")).toBe(true);
    expect(callbacks(sent().at(-1)!)).toContain("ph:glamping");
    await handleAssistantUpdate(cb("ph:glamping"));
    expect(String((media()[0].body.media as { caption?: string }[])[0].caption)).toMatch(/^Глэмпинг A-frame/);
    await handleAssistantUpdate(cb("m:loc"));
    expect(calls.some((c) => c.method === "sendVenue")).toBe(true);
    await handleAssistantUpdate(cb("ph:../../etc"));
    expect(media()).toHaveLength(1);
    expect(answerConcierge).not.toHaveBeenCalled();
  });

  it("«можно ли фотографироваться?» — это вопрос, а не просьба прислать фото", async () => {
    await handleAssistantUpdate(msg("Можно ли у вас фотографироваться?"));
    expect(media()).toHaveLength(0);
    expect(answerConcierge).toHaveBeenCalledTimes(1);
  });

  it("узбекский и английский гость получают фото и локацию на своём языке", async () => {
    await handleAssistantUpdate(msg("şale rasmlarini yuboring", { from: { id: GUEST, language_code: "uz" } }));
    expect(String((media()[0].body.media as { caption?: string }[])[0].caption)).toMatch(/^Şale/);
    await handleAssistantUpdate(msg("send me your location please", { from: { id: GUEST, language_code: "en" } }));
    expect(String(sent().at(-1)!.body.text)).toMatch(/45 minutes to 1\.5 hours by car from central Tashkent, depending on traffic/);
  });
});

describe("заявка на бронь (владелец, 09.12.2026)", () => {
  const META = {
    checkin: "2026-12-20",
    checkout: "2026-12-21",
    nights: 1,
    adults: 2,
    kids: [6],
    guestsRu: "2 взр., дети: 6 лет",
    options: [
      { slug: "glamping" as const, houses: 1, amount: 1_700_000, approx: false, package: false },
      { slug: "cottage" as const, houses: 1, amount: 3_400_000, approx: false, package: false },
    ],
  };
  const ORDERS_CHAT = 7770001;
  const GROUP = "-1001234567890";
  const press = (data: string) =>
    handleAssistantUpdate({
      callback_query: {
        id: "q",
        from: { id: GUEST, username: "aziz_k", first_name: "Азиз" },
        data,
        message: { message_id: 2, chat: { id: GUEST, type: "private" } },
      },
    });
  const raw = () => String(sent().at(-1)!.body.text);
  const last = () => raw().replace(INTRO, "");
  const to = (chatId: number | string) => sent().filter((c) => String(c.body.chat_id) === String(chatId));

  beforeEach(() => {
    process.env.TELEGRAM_STAFF_BOT_TOKEN = "456:staff";
    process.env.TELEGRAM_ADMIN_CHAT_ID = GROUP;
    answerConcierge.mockResolvedValue({ ok: true, reply: "Свободны глэмпинг — 1 700 000 сум и шале — 3 400 000 сум.", booking: META });
  });
  afterEach(() => {
    delete process.env.TELEGRAM_STAFF_BOT_TOKEN;
    delete process.env.TELEGRAM_ADMIN_CHAT_ID;
  });

  it("от «да» до заявки в основном аккаунте: оплата, согласие, ФИО, телефон, email — без ИИ", async () => {
    // Основной аккаунт один раз открыл бота — бот запомнил его чат.
    await handleAssistantUpdate({
      message: { message_id: 1, chat: { id: ORDERS_CHAT, type: "private" }, from: { id: ORDERS_CHAT, username: "ChimganDarbaza" }, text: "/start" },
    });
    expect(String(to(ORDERS_CHAT)[0].body.text)).toMatch(/^✅ Аккаунт @chimgandarbaza подключён/);

    await handleAssistantUpdate(msg("Есть домик на 20 декабря? Нас двое и ребёнок 6 лет"));
    expect(last()).toMatch(/\n\n📝 Оставить заявку на бронь\? Администратор свяжется с вами и подтвердит бронь и оплату\.$/);
    // Призыв к действию — кнопками (владелец, 12.12.2026); «да» словами тоже работает.
    expect(callbacks(sent().at(-1)!)).toEqual(["bk:go", "bk:no"]);
    // Предложение заявки вместо предложения фото — «да» в ответ одно.
    expect(last()).not.toMatch(/фото/);

    await handleAssistantUpdate(msg("да"));
    // Анкета начинается с дат и состава — гость сразу видит, на что заявка.
    expect(raw()).toBe("Заявка: 📅 20.12.2026 → 21.12.2026, 1 ночь · 👥 2 взр., дети: 6 лет\n\nКакой домик бронируем? 👇");
    expect(callbacks(sent().at(-1)!)).toEqual(["bk:o:0", "bk:o:1", "bk:x"]);
    expect(keys(sent().at(-1)!)[1].text).toBe("Шале — 3 400 000 сум");

    await press("bk:o:1");
    // Информация об оплате — до данных гостя.
    expect(last()).toMatch(/^💳 Оплата: Шале — 3 400 000 сум\. Предоплата 50% — 1 700 000 сум — вносится в течение от 1 до 24 часов/);
    expect(last()).toMatch(/остаток — при заселении\. Бронь действительна только после оплаты\./);
    expect(last()).toMatch(/Для этого мне нужны ваши ФИО, email и номер телефона\./);
    // Ссылки на документы — только по просьбе гостя (владелец, 09.12.2026).
    expect(last()).not.toMatch(/chimgandarbaza\.uz/);
    expect(last()).toMatch(/напишите «документы», пришлю ссылки/);
    await handleAssistantUpdate(msg("документы"));
    expect(String(sent().at(-2)!.body.text)).toMatch(/<a href="https:\/\/chimgandarbaza\.uz\/ru\/legal\/public-offer">Публичная оферта<\/a>/);
    expect(last()).toMatch(/^💳 Оплата: Шале/);
    expect(callbacks(sent().at(-1)!)).toEqual(["bk:ok", "bk:x"]);

    await press("bk:ok");
    expect(last()).toBe("Напишите, пожалуйста, ФИО — как в паспорте.");
    await handleAssistantUpdate(msg("123"));
    expect(last()).toMatch(/^Пожалуйста, напишите фамилию и имя буквами/);
    await handleAssistantUpdate(msg("Каримов Азиз Бахтиёрович"));
    expect(last()).toMatch(/^Ваш номер телефона\?/);
    expect(sent().at(-1)!.body.reply_markup).toMatchObject({ keyboard: [[{ text: "📱 Отправить номер", request_contact: true }]] });
    await handleAssistantUpdate(msg(undefined, { contact: { phone_number: "998901234567", user_id: GUEST } }));
    expect(last()).toMatch(/^Ваша электронная почта\?/);
    await handleAssistantUpdate(msg("не знаю"));
    expect(last()).toMatch(/^Не похоже на почту/);
    await handleAssistantUpdate(msg("Aziz@Mail.uz"));
    expect(last()).toBe(
      "Проверьте заявку:\n🏡 Шале — 3 400 000 сум\n📅 20.12.2026 → 21.12.2026, 1 ночь\n👥 2 взр., дети: 6 лет\n👤 Каримов Азиз Бахтиёрович\n📞 +998901234567\n✉️ aziz@mail.uz\n\nВсё верно?\n\nМожно добавить комментарий для администратора — время приезда, пожелания — одним сообщением.",
    );
    // Комментарий гостя администратору (Роман, 16.12.2026) — одним сообщением на последнем шаге.
    await handleAssistantUpdate(msg("Приедем поздно, около 22:00. Пока смотрим, но скорее всего берём"));
    expect(last()).toMatch(/✉️ aziz@mail\.uz\n💬 Комментарий: Приедем поздно, около 22:00\. Пока смотрим, но скорее всего берём\n\nВсё верно\?$/);

    await press("bk:send");
    const order = String(to(ORDERS_CHAT).at(-1)!.body.text);
    expect(order).toMatch(/^📝 <b>Заявка на бронь — из Telegram-бота<\/b>\nПросим подтвердить бронь и получение оплаты на сумму <b>3 400 000 сум<\/b>/);
    expect(order).toMatch(/💳 К оплате: 3 400 000 сум, предоплата 50% — 1 700 000 сум, остаток при заселении/);
    expect(order).toMatch(/👤 Каримов Азиз Бахтиёрович\n📞 \+998901234567\n✉️ aziz@mail\.uz\n🗒 Комментарий гостя: Приедем поздно, около 22:00\. Пока смотрим, но скорее всего берём\n💬 Telegram: @aziz_k/);
    expect(order).toMatch(/✅ Согласие на обработку персональных данных и с офертой: \d\d\.\d\d\.\d{4} \d\d:\d\d \(Ташкент\)/);
    // Копия — в группу заявок, как все заявки сайта.
    expect(String(to(GROUP).at(-1)!.body.text)).toBe(order);
    expect(last()).toMatch(/^✅ Заявка отправлена! Администратор позвонит вам на \+998901234567/);

    // Данные гостя к ИИ не уходили: консьерж вызывался один раз — на вопрос о домике.
    expect(answerConcierge).toHaveBeenCalledTimes(1);
    // Второе нажатие «Отправить» — ничего не шлёт.
    const before = sent().length;
    await press("bk:send");
    expect(sent().length).toBe(before);
  });

  it("основной аккаунт написал боту что угодно (не /start) — чат запомнен, заявки идут туда", async () => {
    expect(await ordersChatIds()).toEqual([]);
    await handleAssistantUpdate({
      message: { message_id: 1, chat: { id: ORDERS_CHAT, type: "private" }, from: { id: ORDERS_CHAT, username: "chimgandarbaza" }, text: "проверка бота" },
    });
    expect(await ordersChatIds()).toEqual([String(ORDERS_CHAT)]);
  });

  it("«отмена» посреди анкеты — выходим, дальше снова консьерж; «хочу забронировать» без расчёта — к консьержу", async () => {
    await handleAssistantUpdate(msg("хочу забронировать, нас двое и ребёнок 6 лет"));
    expect(answerConcierge).toHaveBeenCalledTimes(1);
    await handleAssistantUpdate(msg("хочу забронировать"));
    expect(last()).toBe("Какой домик бронируем? 👇");
    await press("bk:o:0");
    await press("bk:ok");
    await handleAssistantUpdate(msg("отмена"));
    expect(last()).toMatch(/^Хорошо, заявку не отправляю/);
    await handleAssistantUpdate(msg("а завтрак включён?"));
    expect(answerConcierge).toHaveBeenCalledTimes(2);
  });

  it("основной аккаунт не подключён и группы нет — гость не остаётся с «отправлено»", async () => {
    delete process.env.TELEGRAM_ADMIN_CHAT_ID;
    answerConcierge.mockResolvedValue({ ok: true, reply: "Шале — 3 400 000 сум.", booking: { ...META, options: [META.options[1]] } });
    await handleAssistantUpdate(msg("шале на 20 декабря? нас двое и ребёнок 6 лет"));
    await handleAssistantUpdate(msg("да"));
    // Один вариант — сразу оплата и согласие, без выбора домика.
    expect(last()).toMatch(/^💳 Оплата: Шале — 3 400 000 сум/);
    await press("bk:ok");
    await handleAssistantUpdate(msg("Каримов Азиз"));
    await handleAssistantUpdate(msg("90 123 45 67"));
    await handleAssistantUpdate(msg("нет"));
    expect(last()).not.toMatch(/✉️/);
    await press("bk:send");
    expect(last()).toMatch(/^Не получилось отправить заявку/);
    expect(button(sent().at(-1)!).text).toBe("👤 Написать администратору");
  });

  describe("домик гость уже выбрал — «Какой домик бронируем?» не спрашиваем (владелец, 10.12.2026)", () => {
    const THREE = {
      ...META,
      kids: [],
      guestsRu: "2 взр.",
      options: [
        { slug: "glamping" as const, houses: 1, amount: 1_850_000, approx: false, package: false },
        { slug: "yurt" as const, houses: 1, amount: 2_050_000, approx: false, package: false },
        { slug: "cottage" as const, houses: 1, amount: 3_700_000, approx: false, package: false },
      ],
    };
    beforeEach(() => {
      answerConcierge.mockResolvedValue({ ok: true, reply: "Юрта на завтра свободна — 2 050 000 сум за ночь.", booking: THREE });
    });

    it("прод: «бронь на юрту на завтра» → «2 взрослых и всё» → «да» — сразу оплата юрты", async () => {
      await handleAssistantUpdate(msg("нужно оформить бронь на юрту на завтра"));
      await handleAssistantUpdate(msg("2 взрослых и всё"));
      await handleAssistantUpdate(msg("да"));
      expect(last()).toMatch(/^💳 Оплата: Юрта — 2 050 000 сум\. Предоплата 50% — 1 025 000 сум/);
      expect(sent().map((c) => String(c.body.text))).not.toContain("Какой домик бронируем? 👇");
    });

    it("домик назван в самом «да» — «да, давайте шале»", async () => {
      await handleAssistantUpdate(msg("что свободно на 20 декабря? нас двое"));
      await handleAssistantUpdate(msg("да, давайте шале"));
      expect(last()).toMatch(/^💳 Оплата: Шале — 3 700 000 сум/);
    });

    it("последний названный домик главнее: спросил юрту, потом «а глэмпинг?»", async () => {
      await handleAssistantUpdate(msg("юрта на 20 декабря, нас двое"));
      await handleAssistantUpdate(msg("а глэмпинг сколько?"));
      await handleAssistantUpdate(msg("да"));
      expect(last()).toMatch(/^💳 Оплата: Глэмпинг A-frame — 1 850 000 сум/);
    });

    it("назвал два домика или ни одного — выбор кнопками", async () => {
      await handleAssistantUpdate(msg("юрта или шале — что лучше на 20 декабря? Нас двое."));
      await handleAssistantUpdate(msg("да"));
      expect(last()).toBe("Какой домик бронируем? 👇");
      expect(callbacks(sent().at(-1)!)).toEqual(["bk:o:0", "bk:o:1", "bk:o:2", "bk:x"]);
    });

    it("модель сама спросила «Готовы оформить бронь?» под ценой — у гостя одно предложение заявки, от бота", async () => {
      answerConcierge.mockResolvedValue({
        ok: true,
        reply:
          "Юрта — 2 050 000 сум за ночь.\n\nПредоплата 50% — 1 025 000 сум.\n\nГотовы оформить бронь? Сейчас откроется форма для внесения ваших данных.",
        booking: THREE,
      });
      await handleAssistantUpdate(msg("юрта на 20 декабря, 2 взрослых"));
      expect(last()).toBe(
        "Юрта — 2 050 000 сум за ночь.\n\nПредоплата 50% — 1 025 000 сум.\n\n📝 Оставить заявку на бронь? Администратор свяжется с вами и подтвердит бронь и оплату.",
      );
    });

    it("цена была раньше, модель без нового расчёта спросила «Готовы подтвердить бронирование?» — «да» ведёт в заявку", async () => {
      await handleAssistantUpdate(msg("юрта на 20 декабря"));
      answerConcierge.mockResolvedValue({ ok: true, reply: "Для двоих взрослых юрта подходит. Готовы подтвердить бронирование?" });
      await handleAssistantUpdate(msg("2 взрослых и всё"));
      await handleAssistantUpdate(msg("да"));
      expect(last()).toMatch(/^💳 Оплата: Юрта — 2 050 000 сум/);
      expect(answerConcierge).toHaveBeenCalledTimes(2);
    });
  });

  it("узбекский гость — анкета новой латиницей", async () => {
    answerConcierge.mockResolvedValue({ ok: true, reply: "Şale — 3 400 000 söm.", booking: { ...META, options: [META.options[1]] } });
    const uz = (text: string) => handleAssistantUpdate(msg(text, { from: { id: GUEST, language_code: "uz" } }));
    await uz("20-dekabrga şale bormi? 2 katta va 6 yoşli bola");
    expect(last()).toMatch(/📝 Bronga ariza qoldirasizmi\?/);
    await uz("ha");
    expect(last()).toMatch(/^💳 Tölov: Şale — 3 400 000 söm\. Oldindan tölov 50% — 1 700 000 söm/);
    expect(last()).toMatch(/F\.I\.Ş\., email va telefon raqamingiz kerak/);
  });
});

describe("анкета заявки — что считается ответом", () => {
  it.each([
    ["Каримов Азиз", "Каримов Азиз"],
    ["  Karimov   Aziz Baxtiyorovich ", "Karimov Aziz Baxtiyorovich"],
    ["O'tkir Hoshimov", "O'tkir Hoshimov"],
  ])("ФИО: %s", (text, name) => expect(parseName(text)).toBe(name));
  it.each(["Азиз", "123", "а сколько стоит?", "aziz@mail.uz"])("не ФИО: %s", (text) => expect(parseName(text)).toBeNull());

  it.each([
    ["+998 90 123-45-67", "+998901234567"],
    ["90 123 45 67", "+998901234567"],
    ["998901234567", "+998901234567"],
    ["+7 916 123 45 67", "+79161234567"],
  ])("телефон: %s", (text, phone) => expect(parsePhone(text)).toBe(phone));
  it.each(["123", "позвоните мне", "+998 90 12"])("не телефон: %s", (text) => expect(parsePhone(text)).toBeNull());

  it("почта и «нет почты»", () => {
    expect(parseEmail("Aziz@Mail.uz")).toBe("aziz@mail.uz");
    for (const none of ["нет", "yöq", "yo'q", "no", "-"]) expect(parseEmail(none), none).toBe("");
    for (const bad of ["aziz@", "mail.uz", "не знаю"]) expect(parseEmail(bad), bad).toBeNull();
  });

  it("«хочу забронировать» — да; с датами — новый расчёт; вопрос про бронь — нет", () => {
    for (const yes of ["Хочу забронировать", "бронирую", "оформите", "bron qilmoqchiman", "I want to book", "book it"]) {
      expect(wantsToBook(yes), yes).toBe(true);
    }
    for (const no of ["хочу забронировать на 25 декабря", "как забронировать?", "бронь действительна?"]) {
      expect(wantsToBook(no), no).toBe(false);
    }
  });
});

describe("предложение заявки и выбор домика — по словам, без ИИ (10.12.2026)", () => {
  const opt = (slug: "glamping" | "cottage" | "yurt") => ({ slug, houses: 1, amount: 1, approx: false, package: false });
  const ALL = [opt("glamping"), opt("yurt"), opt("cottage")];

  it("домик — из последнего сообщения, где назван ровно один", () => {
    expect(chosenOption(["да", "2 взрослых и всё", "нужно оформить бронь на юрту на завтра"], ALL)?.slug).toBe("yurt");
    expect(chosenOption(["ha", "ertaga yurtani bron qilmoqçiman"], ALL)?.slug).toBe("yurt");
    expect(chosenOption(["yes", "the A-frame for 18 December"], ALL)?.slug).toBe("glamping");
    expect(chosenOption(["да", "а шале?", "юрта на 20 декабря"], ALL)?.slug).toBe("cottage");
    // Два домика в одном сообщении, домика нет в расчёте, домик не назван — спросим.
    expect(chosenOption(["да", "юрта или шале?"], ALL)).toBeUndefined();
    expect(chosenOption(["да", "хочу юрту"], [opt("glamping"), opt("cottage")])).toBeUndefined();
    expect(chosenOption(["да", "что свободно на завтра?"], ALL)).toBeUndefined();
  });

  it("модель предложила бронь — да; «есть вопросы по бронированию?» — нет", () => {
    for (const yes of ["Готовы подтвердить бронирование?", "Оформить заявку?", "Bron qilish uchun arizani shu yerda rasmiylashtirishni istaysizmi?", "Would you like to proceed with the booking?"]) {
      expect(offersBooking(`Юрта — 2 050 000 сум. ${yes}`), yes).toBe(true);
    }
    for (const no of ["Юрта — 2 050 000 сум.", "Есть вопросы по бронированию?", "Сколько вас будет?", "Бронь действительна только после оплаты."]) {
      expect(offersBooking(no), no).toBe(false);
    }
  });

  it("своё предложение модели под ценой убираем, суммы и вопрос о гостях оставляем", () => {
    expect(dropModelBookingOffer("Юрта — 2 050 000 сум.\n\nЕсли хотите забронировать, напишите, и мы оформим заявку прямо здесь 😊")).toBe(
      "Юрта — 2 050 000 сум.",
    );
    // Прогон 16.12.2026: дубль кнопки «Оставить заявку» от модели.
    expect(dropModelBookingOffer("Глэмпинг — 6 000 000 сум за 3 ночи.\n\nОформить заявку на бронь можно прямо здесь в чате.")).toBe(
      "Глэмпинг — 6 000 000 сум за 3 ночи.",
    );
    expect(dropModelBookingOffer("Глэмпинг — 6 000 000 сум.\n\nЗабронировать можно только с предоплатой.")).toBe(
      "Глэмпинг — 6 000 000 сум.\n\nЗабронировать можно только с предоплатой.",
    );
    expect(
      dropModelBookingOffer("Yurt — 2 050 000 UZS.\n\nWould you like to proceed with the booking? Please let us know how many guests will be staying."),
    ).toBe("Yurt — 2 050 000 UZS.\n\nPlease let us know how many guests will be staying.");
    expect(dropModelBookingOffer("Yurta — 2 050 000 söm.\n\nAgar ma'qul bölsa, bron qiliş uçun arizani hoziroq rasmiylaştirişimiz mumkin!")).toBe(
      "Yurta — 2 050 000 söm.",
    );
    const kept = "Для подтверждения брони вносится предоплата 50% (1 025 000 сум).\nБронь действительна только после оплаты.\nСколько вас будет и будут ли дети?";
    expect(dropModelBookingOffer(kept)).toBe(kept);
  });
});

describe("Telegram — справочная, а не путь на сайт (владелец, 09.12.2026)", () => {
  const META = {
    checkin: "2026-12-20",
    checkout: "2026-12-21",
    nights: 1,
    adults: 2,
    kids: [],
    guestsRu: "2 взр.",
    options: [{ slug: "cottage" as const, houses: 1, amount: 3_400_000, approx: false, package: false }],
  };
  const last = () => String(sent().at(-1)!.body.text).replace(INTRO, "");

  it("прод: цены → «да примите заявку» — анкета, а не «оформите через наш сайт»; ссылки на бронь в ответе нет", async () => {
    answerConcierge.mockResolvedValueOnce({
      ok: true,
      booking: META,
      reply:
        "Да, свободно 😊\n• Шале — 3 400 000 сум за 1 ночь\n\nДля бронирования перейдите на страницу онлайн‑бронирования: [страница бронирования](https://chimgandarbaza.uz/ru/bron).\n\nДля полного уточнения можете позвонить на номер [+998 70 176 00 11](tel:+998701760011)",
    });
    await handleAssistantUpdate(msg("Есть шале на 20 декабря? Нас двое"));
    expect(last()).not.toMatch(/бронирования|chimgandarbaza\.uz/);
    // Строка владельца — в Telegram номером без пробелов и с официальным Telegram (владелец, 12.12.2026).
    expect(last()).toMatch(/^Да, свободно 😊\n• Шале — 3 400 000 сум за 1 ночь\n\nУточнить можно по телефону \+998701760011 или в Telegram @chimgandarbaza\n/);
    expect(last()).toMatch(/Оставить заявку на бронь\?/);
    // Консьерж знает про канал: «заявку принимает этот чат».
    expect(answerConcierge.mock.calls[0][2].note).toMatch(/КАНАЛ — TELEGRAM/);

    await handleAssistantUpdate(msg("да примите заявку"));
    expect(answerConcierge).toHaveBeenCalledTimes(1);
    expect(last()).toMatch(/^💳 Оплата: Шале — 3 400 000 сум/);
  });

  it("консьерж всё же отправил на сайт — фраза вырезана, вместо неё — как оставить заявку здесь", async () => {
    answerConcierge.mockResolvedValueOnce({
      ok: true,
      reply:
        "Бронирование можно оформить через наш сайт.\nПерейдите по ссылке: [страница бронирования](/ru/bron) и выберите нужный домик, даты и количество гостей. После оформления вы получите подтверждение.\n\nЕсли возникнут вопросы, пишите в чат или звоните: +998 70 176 00 11.",
    });
    await handleAssistantUpdate(msg("как забронировать?"));
    expect(last()).not.toMatch(/сайт|ссылк|бронирования\b|chimgandarbaza|После оформления/);
    // «Пишите или звоните» ради вопросов — тоже лишнее: бот отвечает здесь.
    expect(last()).not.toMatch(/Если возникнут вопросы/);
    expect(last()).toMatch(/Чтобы забронировать, напишите даты заезда и выезда и сколько вас/);
  });

  it("ссылки на правовые документы — только если гость сам попросил", async () => {
    const reply = "Предоплата не возвращается. Полный текст — [правила отмены и возврата](/ru/legal/payment-refund).";
    expect(dropSiteLinks(reply).text).toBe("Предоплата не возвращается.");
    expect(dropSiteLinks(reply, true).text).toBe(reply);
    expect(asksLegalLink("Пришлите ссылку на правила отмены")).toBe(true);
    expect(asksLegalLink("Где почитать оферту?")).toBe(true);
    expect(asksLegalLink("send me the privacy policy")).toBe(true);
    expect(asksLegalLink("Какие правила отмены?")).toBe(false);
    // Сайт, не правовой документ, — нет и по просьбе.
    expect(dropSiteLinks("Меню — на [странице ресторана](/ru/restaurant).", true).text).toBe("");
  });

  it("фраза с ценой и ссылкой — уходит только хвост со ссылкой; карты и телефон не трогаем", () => {
    expect(dropSiteLinks("Шале — 3 400 000 сум, забронировать можно на [странице бронирования](/ru/bron).").text).toBe("Шале — 3 400 000 сум.");
    const maps = "Маршрут: [Яндекс Карты](https://yandex.uz/maps/?pt=69.99,41.51) · [Google Карты](https://maps.google.com/?q=41.51,69.99)";
    expect(dropSiteLinks(maps)).toEqual({ text: maps, removed: false, booking: false });
    expect(dropSiteLinks("Звоните: [+998 70 176 00 11](tel:+998701760011)").removed).toBe(false);
    expect(dropSiteLinks("Bron qilişingiz mumkin: [onlayn bron qiliş](/uz/bron).").text).toBe("");
    expect(dropSiteLinks("You can book on the [booking page](/en/bron).").text).toBe("");
  });

  it("«да» на предложение заявки — в любой форме; «нет» и вопрос — нет", () => {
    for (const yes of ["да", "да примите заявку", "Да, оформляйте", "давайте", "хочу", "примите заявку", "ha", "ha, qabul qiling", "yes please", "ok"]) {
      expect(acceptsBookingOffer(yes), yes).toBe(true);
    }
    for (const no of ["нет", "нет, спасибо", "пока не надо", "а завтрак входит?", "yo'q", "no thanks", "не сейчас"]) {
      expect(acceptsBookingOffer(no), no).toBe(false);
    }
  });

  it("отмена брони — официальные каналы без формы на сайте", async () => {
    answerConcierge.mockResolvedValueOnce({ ok: true, reply: "По правилам предоплата не возвращается." });
    await handleAssistantUpdate(msg("Хочу отменить бронь на 20 декабря"));
    expect(last()).toMatch(/в официальный Telegram @chimgandarbaza \(кнопка ниже — текст уже подготовлен\) или в WhatsApp \+998701760011\./);
    expect(last()).not.toMatch(/сайт|chimgandarbaza\.uz/);
  });
});

describe("без «оформите заявку у @chimgandarbaza / звоните» и без второго телефона (владелец, 09.12.2026)", () => {
  const OWNER = "Для полного уточнения можете позвонить на номер [+998 70 176 00 11](tel:+998701760011)";

  it("прод: «Для уточнения деталей и оформления заявки можете написать в Telegram @chimgandarbaza или позвонить» — вырезано, строка владельца одна", () => {
    const reply = `Шале — 3 400 000 сум за 1 ночь.\n\nДля уточнения деталей и оформления заявки можете написать в Telegram @chimgandarbaza или позвонить по номеру +998 70 176 00 11.\n\n${OWNER}`;
    expect(dropContactRedirects(reply)).toEqual({ text: `Шале — 3 400 000 сум за 1 ночь.\n\n${OWNER}`, removed: true, booking: true });
  });

  it("строка владельца дважды — остаётся одна", () => {
    expect(dropContactRedirects(`Да, есть.\n\n${OWNER}\n\n${OWNER}`).text).toBe(`Да, есть.\n\n${OWNER}`);
  });

  it("отмена — каналы остаются; «как с вами связаться» — контакты остаются", () => {
    const cancel = "Отмену направьте письменно в Telegram @chimgandarbaza или WhatsApp +998 70 176 00 11.";
    expect(dropContactRedirects(cancel).text).toBe(cancel);
    const contactsList = "• Telegram: @chimgandarbaza\n• Телефон и WhatsApp: +998 70 176 00 11";
    expect(dropContactRedirects(contactsList).text).toBe(contactsList);
  });

  it("в чате: ответ с ценой — без «напишите @chimgandarbaza для заявки», с предложением принять заявку здесь", async () => {
    answerConcierge.mockResolvedValueOnce({
      ok: true,
      booking: {
        checkin: "2026-12-20",
        checkout: "2026-12-21",
        nights: 1,
        adults: 2,
        kids: [],
        guestsRu: "2 взр.",
        options: [{ slug: "cottage" as const, houses: 1, amount: 3_400_000, approx: false, package: false }],
      },
      reply: `Шале — 3 400 000 сум за 1 ночь.\n\nДля уточнения деталей и оформления заявки можете написать в Telegram @chimgandarbaza или позвонить по номеру +998 70 176 00 11.\n\n${OWNER}`,
    });
    await handleAssistantUpdate(msg("Шале на 20 декабря? Нас двое."));
    const text = String(sent().at(-1)!.body.text);
    // Отсылка модели «напишите @chimgandarbaza для заявки» вырезана; Telegram — только
    // в строке владельца, номер — один раз и без пробелов.
    expect(text).not.toMatch(/оформления заявки/);
    expect(text.match(/@chimgandarbaza/g)).toHaveLength(1);
    expect(text).toMatch(/Уточнить можно по телефону \+998701760011 или в Telegram @chimgandarbaza/);
    expect(text.match(/998701760011/g)).toHaveLength(1);
    expect(text).toMatch(/Оставить заявку на бронь\?/);
  });
});

describe("проверка владельца 12.12.2026: язык, алфавит, кнопки, номер", () => {
  const META = {
    checkin: "2026-12-20",
    checkout: "2026-12-21",
    nights: 1,
    adults: 2,
    kids: [],
    guestsRu: "2 взр.",
    options: [{ slug: "cottage" as const, houses: 1, amount: 3_400_000, approx: false, package: false }],
  };
  const ru = { from: { id: GUEST, first_name: "Азиз", language_code: "ru" } };
  const press = (data: string) =>
    handleAssistantUpdate({
      callback_query: { id: "q", from: { id: GUEST }, data, message: { message_id: 9, chat: { id: GUEST, type: "private" } } },
    });
  const last = () => String(sent().at(-1)!.body.text).replace(INTRO, "");

  it("«узбеча гапир» — узбекский кириллицей: приветствие и ответы кириллицей, «ха» не сбивает язык", async () => {
    // Гость пишет без ў қ ғ ҳ — бот так же (как менеджер, переписки 11–12.12.2026).
    await handleAssistantUpdate(msg("узбеча гапир", ru));
    expect(answerConcierge).not.toHaveBeenCalled();
    expect(last()).toMatch(/^Албатта, узбекча ёзаман\.\n\nАссалому алайкум, Азиз! Бу CHIMGAN DARBAZA/);
    expect(last()).toMatch(/@chimgandarbaza, \+998701760011$/);
    // Один алфавит: латиница — только у @ника и бренда.
    expect(last().replace(/@chimgandarbaza|CHIMGAN DARBAZA/g, "")).not.toMatch(/[A-Za-z]/);

    answerConcierge.mockResolvedValue({
      ok: true,
      reply: "Ertaga şale böş, keça — 3 400 000 söm.\n\nTöliq ma’lumot uçun [+998 70 176 00 11](tel:+998701760011) raqamiga qönğiroq qilişingiz mumkin",
      booking: META,
    });
    await handleAssistantUpdate(msg("Эртага шале борми? 2 кишимиз", ru));
    // Модель пишет латиницей, бот решает язык сам.
    expect(answerConcierge.mock.calls[0][2]).toMatchObject({ lang: "uz", uzScript: "latn" });
    expect(last()).toMatch(/^Эртага шале буш, кеча — 3 400 000 сум\.\n\nАниклаштириш учун: \+998701760011 ёки Телеграм @chimgandarbaza/);
    expect(last()).toMatch(/📝 Бронга ариза колдирасизми\?/);
    expect(keys(sent().at(-1)!).map((b) => b.text)).toEqual(["✅ Ариза колдириш", "Хозир эмас"]);

    // «ха» — согласие словами, по-узбекски кириллицей.
    await handleAssistantUpdate(msg("ха", ru));
    expect(answerConcierge).toHaveBeenCalledTimes(1);
    expect(last()).toMatch(/^💳 Тулов: Шале — 3 400 000 сум/);
  });

  it("узбекский кириллицей без просьбы — сразу узнаётся по тексту", async () => {
    answerConcierge.mockResolvedValue({ ok: true, reply: "Ha, bugun glemping böş." });
    await handleAssistantUpdate(msg("Бугун бўш жой борми?", ru));
    expect(answerConcierge.mock.calls[0][2]).toMatchObject({ lang: "uz" });
    expect(last()).toBe("Ҳа, бугун глемпинг бўш.\n\n📸 Уйчалар расмларини юборайми?");
    expect(keys(sent().at(-1)!)[0].text).toBe("📸 Ҳа, кўрсатинг");
    // Следом по-русски — по-русски.
    answerConcierge.mockResolvedValue({ ok: true, reply: "Да, глэмпинг свободен." });
    await handleAssistantUpdate(msg("А сколько стоит?", ru));
    expect(answerConcierge.mock.calls[1][2]).toMatchObject({ lang: "ru" });
    expect(last()).toBe("Да, глэмпинг свободен.");
  });

  it("прод 15.12: узбекский кириллицей, потом «Кашелёг» по-русски — русский ответ доходит без искажений", async () => {
    answerConcierge.mockResolvedValue({ ok: true, reply: "Ваалайкум ассалом! Сизга қандай ёрдам бера оламан?" });
    await handleAssistantUpdate(msg("Ассаламу алейкум, бугун бўш жой борми?", ru));
    const reply =
      "Вы потеряли или забыли кошелёк на территории курорта? Позвоните администратору — мы проверим среди найденных вещей. Сообщите цвет и приметы кошелька.";
    answerConcierge.mockResolvedValue({ ok: true, reply });
    await handleAssistantUpdate(msg("Кашелёг", ru));
    expect(last()).toContain(reply);
    expect(last()).not.toMatch(/Ви |забили|вешей|тсвет/);
  });

  it("латиница пишет — латиница отвечает (новый алфавит), без английских строк бота", async () => {
    answerConcierge.mockResolvedValue({ ok: true, reply: "Şale — 3 400 000 söm.", booking: META });
    await handleAssistantUpdate(msg("Salom, 20-dekabrga şale bormi?", ru));
    // «2 kattalar 1 bola» у гостя с русским Telegram раньше становилось английским.
    answerConcierge.mockResolvedValue({ ok: true, reply: "2 katta va 1 bola uçun şale — 3 400 000 söm.", booking: { ...META, kids: [6] } });
    await handleAssistantUpdate(msg("2 kattalar 1 bola 6 yoşda", ru));
    expect(answerConcierge.mock.calls[1][2]).toMatchObject({ lang: "uz" });
    expect(last()).toMatch(/📝 Bronga ariza qoldirasizmi\?/);
    expect(last()).not.toMatch(/[а-яё]|Leave a booking|Shall I/i);
  });

  it("непонятная латиница в начале разговора — язык выбирает модель, тексты бота — под её ответ", async () => {
    answerConcierge.mockResolvedValue({ ok: true, reply: "Yes, the chalet is free — 3 400 000 UZS.", booking: META });
    await handleAssistantUpdate(msg("chalet 20.12? 2 pax", { from: { id: GUEST, language_code: "ru" } }));
    expect(answerConcierge.mock.calls[0][2]).not.toHaveProperty("lang");
    expect(last()).toMatch(/📝 Leave a booking request\?/);
  });

  it("кнопки заявки: «Оставить заявку» — анкета, «Не сейчас» — коротко; кнопки убираются", async () => {
    answerConcierge.mockResolvedValue({ ok: true, reply: "Шале — 3 400 000 сум за ночь.", booking: META });
    await handleAssistantUpdate(msg("Шале на 20 декабря, нас двое", ru));
    expect(callbacks(sent().at(-1)!)).toEqual(["bk:go", "bk:no"]);
    await press("bk:no");
    expect(last()).toBe("Хорошо. Надумаете — напишите «хочу забронировать».");
    expect(calls.filter((c) => c.method === "editMessageReplyMarkup")).toHaveLength(1);

    await handleAssistantUpdate(msg("Шале на 20 декабря, нас двое", ru));
    await press("bk:go");
    expect(last()).toMatch(/^💳 Оплата: Шале — 3 400 000 сум/);
    expect(answerConcierge).toHaveBeenCalledTimes(2);
  });

  it("«Оставить заявку» под старым расчётом — посчитать заново", async () => {
    answerConcierge.mockResolvedValue({ ok: true, reply: "Шале — 3 400 000 сум за ночь.", booking: META });
    await handleAssistantUpdate(msg("Шале на 20 декабря", ru));
    const now = Date.now();
    vi.spyOn(Date, "now").mockReturnValue(now + 4 * 3600_000);
    await press("bk:go");
    vi.restoreAllMocks();
    expect(last()).toBe("Расчёт устарел — напишите даты и сколько вас, посчитаю заново.");
  });

  it("не та раскладка и буквы-двойники — бот понимает", async () => {
    await handleAssistantUpdate(msg("ghbdtn", ru));
    expect(answerConcierge).not.toHaveBeenCalled();
    expect(last()).toMatch(/^Здравствуйте, Азиз! Чем помочь\?/);
    await handleAssistantUpdate(msg("crjkmrj cnjbn ifkt?", ru));
    expect(answerConcierge.mock.calls[0][0].at(-1)).toEqual({ role: "user", content: "сколько стоит шале?" });
  });

  it("строка владельца — номер слитно и Telegram; номер с пробелами в ответе модели — тоже слитно", () => {
    expect(withContactLine("Шале свободно.\n\nДля полного уточнения можете позвонить на номер [+998 70 176 00 11](tel:+998701760011)", "ru")).toBe(
      "Шале свободно.\n\nУточнить можно по телефону +998701760011 или в Telegram @chimgandarbaza",
    );
    expect(withContactLine("Звоните: +998 (70) 176-00-11", "ru")).toBe("Звоните: +998701760011");
    expect(withContactLine("For full details, you can call [+998 70 176 00 11](tel:+998701760011)", "en")).toBe(
      "To confirm details: +998701760011 or Telegram @chimgandarbaza",
    );
  });
});

describe("как менеджер — по перепискам бизнес-аккаунта 11–12.12.2026", () => {
  const ru = { from: { id: GUEST, first_name: "Азиз", language_code: "ru" } };
  const last = () => String(sent().at(-1)!.body.text);

  it("гость пишет кириллицей без ў қ ғ ҳ — бот так же; появились ў қ — и бот с ними", async () => {
    answerConcierge.mockResolvedValue({ ok: true, reply: "Ha, ertaga glemping böş — 1 700 000 söm." });
    await handleAssistantUpdate(msg("эртага икки кишилик жой борми", ru));
    expect(answerConcierge.mock.calls[0][2]).toMatchObject({ lang: "uz" });
    expect(last()).toBe("Ха, эртага глемпинг буш — 1 700 000 сум.\n\n📸 Уйчалар расмларини юборайми?");
    expect(keys(sent().at(-1)!)[0].text).toBe("📸 Ха, курсатинг");

    // Короткий вопрос манеру не меняет.
    answerConcierge.mockResolvedValue({ ok: true, reply: "Ha, to'g'ri, kiriş 15:00 da." });
    await handleAssistantUpdate(msg("15:00 дами?", ru));
    expect(last()).toBe("Ха, тугри, кириш 15:00 да.");

    await handleAssistantUpdate(msg("Кириш соат 15:00 дами? Тўғрими?", ru));
    expect(last()).toBe("Ҳа, тўғри, кириш 15:00 да.");
  });

  it("приёмы менеджера уходят модели в каждом ответе: второй номер, паспорта без свидетельства о браке, домик при заселении, без номера карты", async () => {
    await handleAssistantUpdate(msg("Можно позвонить?", ru));
    const note = String(answerConcierge.mock.calls[0][2].note);
    expect(note).toContain(MANAGER_NOTE);
    expect(MANAGER_NOTE).toContain("+998701760011");
    expect(MANAGER_NOTE).toContain("+998715010055");
    expect(MANAGER_NOTE).toMatch(/свидетельство о браке не нужно/);
    expect(MANAGER_NOTE).toMatch(/определяется при заселении/);
    expect(MANAGER_NOTE).toMatch(/Номер карты и реквизиты не называй/);
    // Вторая партия переписок (04–12.12.2026): даты списком — ночи, матрас, имя на ресепшене, дорога.
    expect(MANAGER_NOTE).toMatch(/16, 17, 18 — три ночи, выезд 19-го/);
    expect(MANAGER_NOTE).toMatch(/матрас, его приносят в домик/);
    expect(MANAGER_NOTE).toMatch(/назвать имя и фамилию/);
    expect(MANAGER_NOTE).toMatch(/дорогу расчищают каждый день/);
    // Реквизитов и данных гостей из переписок в подсказке нет.
    expect(MANAGER_NOTE).not.toMatch(/\d{4}\s?\d{4}\s?\d{4}\s?\d{4}/);
  });

  it("«можно позвонить сейчас?» — номер и «24/7» не вырезаются как отсылка, номера слитно", async () => {
    answerConcierge.mockResolvedValue({
      ok: true,
      reply: "Да, конечно, на связи 24/7: +998 70 176 00 11.\nНе дозвонились — второй номер +998 71 501 00 55.",
    });
    await handleAssistantUpdate(msg("Можно позвонить сейчас?", ru));
    expect(last()).toMatch(/^Да, конечно, на связи 24\/7: \+998701760011\.\nНе дозвонились — второй номер \+998715010055\./);
  });
});

describe("как менеджер — полная выгрузка бизнес-аккаунта (≈3 000 гостевых чатов, 08–12.2026)", () => {
  it("порядок вопросов, скидки, «оплачу на месте», заявка ≠ бронь, нет мест — в записке модели", () => {
    expect(MANAGER_NOTE).toMatch(/даты → сколько взрослых и возраст детей → какой домик/);
    expect(MANAGER_NOTE).toMatch(/ответь на каждый/);
    expect(MANAGER_NOTE).toMatch(/других скидок, кроме действующих акций, нет/);
    expect(MANAGER_NOTE).toMatch(/«1 млн за ночь» — это акция 2\+1/);
    expect(MANAGER_NOTE).toMatch(/бронь закрепляется только предоплатой/);
    expect(MANAGER_NOTE).toMatch(/заявка ещё не бронь/);
    expect(MANAGER_NOTE).toMatch(/ближайшие свободные даты/);
    // Мангал зимой: оператор (12.10) — только с топчаном, а он закрыт; менеджеры
    // говорят иначе. Пока владелец не решил, записка не спорит со справкой.
    expect(MANAGER_NOTE).not.toMatch(/Мангал есть/);
  });

  it("факты, которые менеджеры повторяют одинаково, — в справке", () => {
    const facts = venueFacts();
    expect(facts).toMatch(/ЧЕГО НА КУРОРТЕ НЕТ[^\n]*сауны, бани, хаммама, SPA, джакузи/);
    expect(facts).toMatch(/Доллары и другая валюта не принимаются/);
    expect(facts).toMatch(/ЗАВТРАК — утром СЛЕДУЮЩЕГО дня/);
    expect(facts).toMatch(/СВОИ ПРОДУКТЫ И НАПИТКИ в домик привозить можно/);
    expect(facts).toMatch(/Скидки и акции на оформление не действуют/);
  });
});


describe("заявка на два домика одного типа", () => {
  it("«2 глэмпинга A-frame», «2 юрты» — не «2 шале»", async () => {
    const { roomLabel } = await import("@/lib/assistant-booking");
    const two = (slug: "glamping" | "yurt" | "cottage") => ({ slug, houses: 2, amount: 4_400_000, approx: false, package: false });
    expect(roomLabel(two("glamping"), "ru")).toBe("2 глэмпинга A-frame");
    expect(roomLabel(two("yurt"), "ru")).toBe("2 юрты");
    expect(roomLabel(two("cottage"), "ru")).toBe("2 шале");
    expect(roomLabel(two("glamping"), "uz")).toBe("2 ta glemping A-frame");
    expect(roomLabel(two("yurt"), "en")).toBe("2 yurts");
  });
});

describe("инструменты менеджера: видео, точка на карте (прогон 14.12.2026)", () => {
  const videos = () => calls.filter((c) => c.method === "sendVideo");
  const albums = () => calls.filter((c) => c.method === "sendMediaGroup");
  const venue = () => calls.some((c) => c.method === "sendVenue");
  const press = (data: string) =>
    handleAssistantUpdate({
      callback_query: { id: "q", from: { id: GUEST }, data, message: { message_id: 3, chat: { id: GUEST, type: "private" } } },
    });

  it("«можно видео шале» — ролик обхода шале с подписью, без ИИ", async () => {
    await handleAssistantUpdate(msg("можно видео шале"));
    expect(answerConcierge).not.toHaveBeenCalled();
    expect(videos()).toHaveLength(1);
    expect(videos()[0].body).toMatchObject({
      video: "https://chimgandarbaza.uz/blob/video/chalet-tour.mp4",
      caption: "Шале внутри — Обход целиком: кухня-зал, обе спальни и терраса",
      supports_streaming: true,
    });
    expect(String(sent().at(-1)!.body.text)).toMatch(/^Напишите даты и сколько вас/);
  });

  it("«видео есть?» — оба домика; «видео тюбинга» — спуск с горки", async () => {
    await handleAssistantUpdate(msg("видео есть?"));
    expect(videos().map((c) => String(c.body.video).split("/").pop())).toEqual(["chalet-tour.mp4", "glamping-tour.mp4"]);
    calls = [];
    await handleAssistantUpdate(msg("Видео тюбинга"));
    expect(videos().map((c) => String(c.body.video).split("/").pop())).toEqual(["tubing-4.mp4"]);
  });

  it("видео юрты нет — так и говорим и шлём фото юрты", async () => {
    await handleAssistantUpdate(msg("видео юрты"));
    expect(videos()).toHaveLength(0);
    expect(String(sent()[0].body.text)).toBe("Такого видео пока нет — вот фото.");
    expect(albums()).toHaveLength(1);
  });

  it("второй раз ролик уходит по file_id Telegram — без повторного скачивания", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init: { body: string }) => {
        const method = String(url).split("/").pop()!;
        calls.push({ method, body: JSON.parse(init.body) });
        const result = method === "sendVideo" ? { message_id: 9, video: { file_id: "FILE-CHALET" } } : true;
        return new Response(JSON.stringify({ ok: true, result }));
      }),
    );
    await handleAssistantUpdate(msg("видео шале"));
    await handleAssistantUpdate(msg("видео шале"));
    expect(videos().map((c) => c.body.video)).toEqual(["https://chimgandarbaza.uz/blob/video/chalet-tour.mp4", "FILE-CHALET"]);
  });

  it("под фото шале — кнопка «🎥 Видео — Шале»; нажал — ролик", async () => {
    await handleAssistantUpdate(msg("фото шале"));
    const follow = sent().at(-1)!;
    expect(callbacks(follow)).toEqual(["vd:cottage"]);
    calls = [];
    await press("vd:cottage");
    expect(videos()).toHaveLength(1);
    // Ролик уже видел — под следующими фото шале кнопки нет.
    calls = [];
    await handleAssistantUpdate(msg("фото шале"));
    expect(callbacks(sent().at(-1)!)).toEqual([]);
  });

  it("«можно снимать видео?», «есть видеонаблюдение?», «обзорная площадка» — вопросы, а не просьба прислать ролик", async () => {
    for (const q of ["можно снимать видео на территории?", "есть видеонаблюдение?", "обзорная площадка есть?"]) {
      await handleAssistantUpdate(msg(q));
    }
    expect(videos()).toHaveLength(0);
    expect(answerConcierge).toHaveBeenCalledTimes(3);
  });

  it("«покажите цены», «show me prices», «Narxlarni ko'rsating» — ответ ИИ без альбома фото", async () => {
    await handleAssistantUpdate(msg("покажите цены"));
    await handleAssistantUpdate(msg("show me prices", { from: { id: GUEST, language_code: "en" } }));
    await handleAssistantUpdate(msg("Narxlarni ko'rsating", { from: { id: GUEST, language_code: "uz" } }));
    expect(answerConcierge).toHaveBeenCalledTimes(3);
    expect(albums()).toHaveLength(0);
  });

  it("«покажите шале и цены» — ответ ИИ и фото шале, без второй просьбы назвать даты", async () => {
    await handleAssistantUpdate(msg("покажите шале и цены"));
    expect(answerConcierge).toHaveBeenCalledTimes(1);
    expect(albums()).toHaveLength(1);
    expect(sent().map((c) => String(c.body.text))).not.toContainEqual(expect.stringMatching(/Напишите даты/));
    expect(String(sent().at(-1)!.body.text)).toBe("Есть и видео 🎥");
  });

  it("точка на карте: «лакация», «где находятся ваши домики», «как вас найти» — да; ресторан, почта, свободные даты — нет", async () => {
    for (const q of ["Лакация", "где находятся ваши домики?", "как вас найти?", "скиньте точку"]) {
      calls = [];
      await handleAssistantUpdate(msg(q));
      expect(venue(), q).toBe(true);
    }
    for (const q of ["где находится ресторан?", "Restoran qayerda?", "на какой адрес почты отправить документы", "как найти свободные даты в январе"]) {
      calls = [];
      await handleAssistantUpdate(msg(q));
      expect(venue(), q).toBe(false);
    }
  });
});

describe("непоследовательный гость (Роман, 16.12.2026: «путь может ломать логику людей — нужно тестить»)", () => {
  const META = {
    checkin: "2026-12-20",
    checkout: "2026-12-21",
    nights: 1,
    adults: 2,
    kids: [] as number[],
    guestsRu: "2 взр.",
    options: [
      { slug: "glamping" as const, houses: 1, amount: 1_700_000, approx: false, package: false },
      { slug: "yurt" as const, houses: 1, amount: 1_900_000, approx: false, package: false },
      { slug: "cottage" as const, houses: 1, amount: 3_400_000, approx: false, package: false },
    ],
  };
  const press = (data: string) =>
    handleAssistantUpdate({
      callback_query: { id: "q", from: { id: GUEST, first_name: "Азиз" }, data, message: { message_id: 2, chat: { id: GUEST, type: "private" } } },
    });
  const texts = () => sent().map((c) => String(c.body.text));
  const last = () => String(sent().at(-1)!.body.text).replace(INTRO, "");
  /** Расчёт с составом → «да» → шале → «Согласен»: анкета на шаге ФИО. */
  async function toNameStep() {
    answerConcierge.mockResolvedValue({ ok: true, reply: "Свободно: глэмпинг — 1 700 000, юрта — 1 900 000, шале — 3 400 000 сум.", booking: META });
    await handleAssistantUpdate(msg("Что свободно на 20 декабря? Нас двое"));
    await handleAssistantUpdate(msg("да"));
    await press("bk:o:2");
    await press("bk:ok");
    expect(last()).toBe("Напишите, пожалуйста, ФИО — как в паспорте.");
  }

  beforeEach(() => {
    process.env.TELEGRAM_STAFF_BOT_TOKEN = "456:staff";
    process.env.TELEGRAM_ADMIN_CHAT_ID = "-1001234567890";
  });
  afterEach(() => {
    delete process.env.TELEGRAM_STAFF_BOT_TOKEN;
    delete process.env.TELEGRAM_ADMIN_CHAT_ID;
  });

  it("прогон 16.12: «Есть места на 20–25?» без состава — цена для ориентира и вопрос «сколько вас», кнопки заявки нет", async () => {
    answerConcierge.mockResolvedValue({ ok: true, reply: "Да, места есть. Шале — 3 400 000 сум за ночь (на двоих).", booking: META });
    await handleAssistantUpdate(msg("Есть места на 20-21 декабря?"));
    expect(last()).toMatch(/\n\nСколько вас будет — взрослых и детей \(возраст детей\)\? Посчитаю на ваш состав и приму заявку на бронь\.$/);
    expect(callbacks(sent().at(-1)!)).toEqual([]);
    // «да» — не согласие на заявку: анкета не открылась, вопрос ушёл консьержу.
    await handleAssistantUpdate(msg("да"));
    expect(answerConcierge).toHaveBeenCalledTimes(2);
    expect(texts().some((t) => /Какой домик бронируем|Оплата:/.test(t))).toBe(false);
    // Назвал состав — новый расчёт и кнопки заявки.
    answerConcierge.mockResolvedValue({ ok: true, reply: "На троих — шале 3 400 000 сум.", booking: { ...META, adults: 3, guestsRu: "3 взр." } });
    await handleAssistantUpdate(msg("нас трое"));
    expect(callbacks(sent().at(-1)!)).toEqual(["bk:go", "bk:no"]);
  });

  it("на «сколько вас?» ответил просто «3» — это состав", async () => {
    answerConcierge.mockResolvedValue({ ok: true, reply: "Шале — 3 400 000 сум за ночь.", booking: META });
    await handleAssistantUpdate(msg("Шале на 20 декабря"));
    expect(last()).toMatch(/Сколько вас будет/);
    answerConcierge.mockResolvedValue({ ok: true, reply: "На троих — шале 3 400 000 сум.", booking: { ...META, adults: 3, guestsRu: "3 взр." } });
    await handleAssistantUpdate(msg("3"));
    expect(callbacks(sent().at(-1)!)).toEqual(["bk:go", "bk:no"]);
  });

  it("назвал 4, а модель посчитала на двоих — заявку не предлагаем: состав не сходится", async () => {
    answerConcierge.mockResolvedValue({ ok: true, reply: "Шале — 3 400 000 сум за ночь.", booking: META });
    await handleAssistantUpdate(msg("Шале на 20 декабря, нас 4 человека"));
    expect(callbacks(sent().at(-1)!)).toEqual([]);
    expect(last()).toMatch(/Сколько вас будет/);
  });

  it("«хочу забронировать» после расчёта без состава — сразу вопрос о составе, без ИИ", async () => {
    answerConcierge.mockResolvedValue({ ok: true, reply: "Шале — 3 400 000 сум за ночь. Сколько вас будет?", booking: META });
    await handleAssistantUpdate(msg("Шале на 20 декабря"));
    // Модель сама спросила — свою строку бот не дописывает.
    expect(last().match(/Сколько вас/g)).toHaveLength(1);
    await handleAssistantUpdate(msg("хочу забронировать"));
    expect(answerConcierge).toHaveBeenCalledTimes(1);
    expect(last()).toBe("Сколько вас будет — взрослых и детей (возраст детей)? Посчитаю на ваш состав и приму заявку на бронь.");
    // «Хочу забронировать, нас двое» — состав в том же сообщении, совпал с расчётом: анкета
    // (шале гость назвал раньше — домик не переспрашиваем).
    await handleAssistantUpdate(msg("хочу забронировать, нас двое"));
    expect(answerConcierge).toHaveBeenCalledTimes(1);
    expect(last()).toMatch(/^💳 Оплата: Шале — 3 400 000 сум/);
  });

  it("вопрос посреди анкеты — ответ консьержа, потом анкета с того же шага", async () => {
    await toNameStep();
    answerConcierge.mockResolvedValue({ ok: true, reply: "Да, завтрак входит в стоимость." });
    await handleAssistantUpdate(msg("а завтрак входит?"));
    const t = texts();
    expect(t.at(-3)).toBe("Да, завтрак входит в стоимость.");
    expect(t.at(-2)).toBe("Продолжим заявку 👇");
    expect(t.at(-1)).toBe("Напишите, пожалуйста, ФИО — как в паспорте.");
    await handleAssistantUpdate(msg("Каримов Азиз"));
    expect(last()).toMatch(/^Ваш номер телефона\?/);
  });

  it("посреди анкеты — другие даты: новый расчёт, старая анкета закрыта", async () => {
    await toNameStep();
    answerConcierge.mockResolvedValue({
      ok: true,
      reply: "На 27 декабря шале — 3 600 000 сум.",
      booking: { ...META, checkin: "2026-12-27", checkout: "2026-12-28", options: [{ ...META.options[2], amount: 3_600_000 }] },
    });
    await handleAssistantUpdate(msg("а можно на 27-28 декабря?"));
    expect(callbacks(sent().at(-1)!)).toEqual(["bk:go", "bk:no"]);
    expect(texts()).not.toContain("Продолжим заявку 👇");
    // Анкета закрыта: следующее сообщение — консьержу, а не в ФИО.
    const calls = answerConcierge.mock.calls.length;
    await handleAssistantUpdate(msg("а парковка есть"));
    expect(answerConcierge.mock.calls.length).toBe(calls + 1);
  });

  it("«лучше юрту» — другой домик, а не ФИО; оплата юрты и согласие заново", async () => {
    await toNameStep();
    await handleAssistantUpdate(msg("лучше юрту"));
    expect(last()).toMatch(/^💳 Оплата: Юрта — 1 900 000 сум/);
    await press("bk:ok");
    expect(last()).toBe("Напишите, пожалуйста, ФИО — как в паспорте.");
  });

  it.each(["не сейчас", "потом", "я подумаю", "передумал, спасибо"])("«%s» посреди анкеты — выход, а не ФИО", async (text) => {
    await toNameStep();
    await handleAssistantUpdate(msg(text));
    expect(last()).toMatch(/^Хорошо, заявку не отправляю/);
  });

  it("«позовите администратора» посреди анкеты — к человеку, в черновике даты и состав", async () => {
    await toNameStep();
    await handleAssistantUpdate(msg("позовите администратора"));
    const b = button(sent().at(-1)!);
    expect(draftOf(b.url!)).toMatch(/^Здравствуйте!\nДаты: 20\.12\.2026 → 21\.12\.2026, 1 ночь\nГостей: 2 взр\./);
    // Анкета закрыта.
    await handleAssistantUpdate(msg("Каримов Азиз"));
    expect(answerConcierge).toHaveBeenCalledTimes(2);
  });

  it("как люди пишут на шагах: «мой номер …», «почты нет», «да, отправляйте», «согласен с условиями», домик словами", async () => {
    answerConcierge.mockResolvedValue({ ok: true, reply: "Свободно: глэмпинг, юрта, шале.", booking: META });
    await handleAssistantUpdate(msg("Что свободно на 20 декабря? Нас двое"));
    await handleAssistantUpdate(msg("хочу забронировать"));
    await handleAssistantUpdate(msg("шале"));
    expect(last()).toMatch(/^💳 Оплата: Шале — 3 400 000 сум/);
    await handleAssistantUpdate(msg("согласен с условиями"));
    expect(last()).toBe("Напишите, пожалуйста, ФИО — как в паспорте.");
    await handleAssistantUpdate(msg("Меня зовут Каримов Азиз"));
    await handleAssistantUpdate(msg("мой номер 90 123 45 67"));
    expect(last()).toMatch(/^Ваша электронная почта\?/);
    await handleAssistantUpdate(msg("почты нет"));
    expect(last()).toMatch(/^Проверьте заявку:\n🏡 Шале — 3 400 000 сум\n📅 20\.12\.2026 → 21\.12\.2026, 1 ночь\n👥 2 взр\.\n👤 Каримов Азиз\n📞 \+998901234567\n\nВсё верно\?/);
    await handleAssistantUpdate(msg("да, отправляйте"));
    expect(last()).toMatch(/^✅ Заявка отправлена! Администратор позвонит вам на \+998901234567/);
    // Данные гостя к ИИ не уходили.
    expect(answerConcierge).toHaveBeenCalledTimes(1);
  });

  /** Всё, что ушло консьержу (ИИ) за тест. */
  const toAi = () => JSON.stringify(answerConcierge.mock.calls);

  it("ФИО и номер одним сообщением — оба в анкету, в ИИ ничего", async () => {
    await toNameStep();
    const calls = answerConcierge.mock.calls.length;
    await handleAssistantUpdate(msg("Каримов Азиз, мой номер +998 90 123-45-67"));
    expect(last()).toMatch(/^Ваша электронная почта\?/);
    expect(answerConcierge.mock.calls.length).toBe(calls);
    await handleAssistantUpdate(msg("нет"));
    expect(last()).toMatch(/👤 Каримов Азиз\n📞 \+998901234567/);
  });

  it("ФИО и вопрос одним сообщением — ФИО в анкету, консьержу только вопрос", async () => {
    await toNameStep();
    answerConcierge.mockResolvedValue({ ok: true, reply: "Да, завтрак входит." });
    await handleAssistantUpdate(msg("Каримов Азиз, а завтрак входит?"));
    expect(texts().at(-3)).toBe("Да, завтрак входит.");
    expect(last()).toMatch(/^Ваш номер телефона\?/);
    expect(toAi()).toContain("а завтрак входит?");
    expect(toAi()).not.toMatch(/Каримов|Азиз/);
  });

  it("номер и вопрос на шаге телефона — номер в анкету, консьержу без номера", async () => {
    await toNameStep();
    await handleAssistantUpdate(msg("Каримов Азиз"));
    answerConcierge.mockResolvedValue({ ok: true, reply: "Администратор звонит в течение часа." });
    await handleAssistantUpdate(msg("+998 90 123 45 67, а когда позвоните? Азиз"));
    expect(last()).toMatch(/^Ваша электронная почта\?/);
    expect(toAi()).toContain("а когда позвоните?");
    expect(toAi()).not.toMatch(/901234567|90 123 45 67|Азиз/);
  });

  it("почта и вопрос на шаге почты — почта в анкету, консьержу без неё; «Каримов Азиз?» на шаге ФИО — это ФИО", async () => {
    await toNameStep();
    await handleAssistantUpdate(msg("Каримов Азиз?"));
    expect(last()).toMatch(/^Ваш номер телефона\?/);
    await handleAssistantUpdate(msg("90 123 45 67"));
    answerConcierge.mockResolvedValue({ ok: true, reply: "Чек придёт на почту." });
    await handleAssistantUpdate(msg("aziz.karimov@mail.ru — а чек придёт?"));
    expect(toAi()).toContain("а чек придёт?");
    expect(toAi()).not.toMatch(/aziz|karimov|mail\.ru|Каримов/i);
    expect(last()).toMatch(/^Проверьте заявку:[\s\S]*aziz\.karimov@mail\.ru/);
  });

  it("на шаге ФИО «Каримов Азиз 1990» — не вопрос и не ФИО: в ИИ не уходит", async () => {
    await toNameStep();
    const calls = answerConcierge.mock.calls.length;
    await handleAssistantUpdate(msg("Каримов Азиз 1990"));
    expect(last()).not.toBe("Продолжим заявку 👇");
    expect(answerConcierge.mock.calls.length).toBe(calls);
  });

  it("вопрос со «?» на последнем шаге — без ФИО и номера гостя", async () => {
    await toNameStep();
    await handleAssistantUpdate(msg("Каримов Азиз"));
    await handleAssistantUpdate(msg("90 123 45 67"));
    await handleAssistantUpdate(msg("нет"));
    answerConcierge.mockResolvedValue({ ok: true, reply: "Да, можно." });
    await handleAssistantUpdate(msg("Азиз приедет позже, можно позвонить жене на 90 765 43 21?"));
    expect(toAi()).not.toMatch(/Азиз|765/);
    expect(toAi()).toContain("позвонить жене на");
  });

  it("вопрос администратору без расчёта — в черновике пустые «Даты:» и «Гостей:», гость допишет", async () => {
    await handleAssistantUpdate(msg("Позовите администратора"));
    expect(draftOf(button(sent().at(-1)!).url!)).toBe("Здравствуйте!\nДаты:\nГостей:");
  });
});

describe("анкета: разбор ответов (16.12.2026)", () => {
  it.each(["лучше юрту", "Спасибо большое", "позовите администратора", "не знаю"])("не ФИО: %s", (t) => expect(parseName(t)).toBeNull());
  it.each([
    ["Меня зовут Каримов Азиз", "Каримов Азиз"],
    ["ФИО: Karimov Aziz", "Karimov Aziz"],
    ["Каримов Азиз Бахтиёрович", "Каримов Азиз Бахтиёрович"],
  ])("ФИО: %s", (t, want) => expect(parseName(t)).toBe(want));
  it.each([
    ["мой номер 90 123 45 67", "+998901234567"],
    ["Номер: +998 90 123 45 67", "+998901234567"],
    ["my number is +998901234567", "+998901234567"],
  ])("телефон: %s", (t, want) => expect(parsePhone(t)).toBe(want));
  it("номер со словами посередине — не номер", () => expect(parsePhone("90 123 звоните после 18")).toBeNull());
  it.each(["почты нет", "нет почты", "пропустить", "не хочу"])("без почты: %s", (t) => expect(parseEmail(t)).toBe(""));

  const draft = (step: BookingDraft["step"], extra: Partial<BookingDraft> = {}) =>
    ({ step, meta: {} as BookingDraft["meta"], at: 0, ...extra }) as BookingDraft;
  const q = (t: string) => offTopic(t);
  it.each([
    ["Каримов Азиз, а завтрак входит?", "а завтрак входит?"],
    ["Иванова Анна. А предоплату куда?", "А предоплату куда?"],
    ["а можно 20.01 приехать?", "а можно 20.01 приехать?"],
    // Вопрос без «?» и вопросительного слова в своей части — не отдаём: ФИО спросим снова.
    ["Завтрак входит, Анна Иванова?", ""],
    ["+998901234567 а когда позвоните?", "а когда позвоните?"],
    ["Каримов Азиз 1990", ""],
    ["anna@mail.ru", ""],
  ])("ИИ на шаге ФИО: «%s» → «%s»", (text, want) => expect(questionForAi(text, draft("name"), q)).toBe(want));
  it("ИИ на последнем шаге: без вписанных ФИО и почты, цены и даты не трогает", () => {
    const d = draft("confirm", { name: "Каримов Азиз", phone: "+998901234567", email: "aziz.k@mail.ru" });
    expect(questionForAi("Азиз спрашивает: 9 810 000 за 20.01–25.01 — это с завтраком? пишите на aziz.k@mail.ru", d, q)).toBe(
      "спрашивает: 9 810 000 за 20.01–25.01 — это с завтраком? пишите на",
    );
  });
  it("ФИО рядом с номером и почтой; ФИО со «?» — по большим буквам", () => {
    expect(nameBesideContacts("Каримов Азиз, мой номер +998 90 123-45-67")).toBe("Каримов Азиз");
    expect(nameBesideContacts("Karimov Aziz aziz@mail.ru")).toBe("Karimov Aziz");
    expect(nameBesideContacts("+998901234567")).toBeNull();
    expect(looksLikeName("Каримов Азиз?")).toBe(true);
    expect(looksLikeName("завтрак входит?")).toBe(false);
    expect(looksLikeName("Завтрак входит?")).toBe(false);
  });
});

describe("состав гостей назван? (Роман, 16.12.2026: даты и число гостей — главное для менеджера)", () => {
  const u = (content: string) => ({ role: "user" as const, content });
  const a = (content: string) => ({ role: "assistant" as const, content });
  const TWO = { adults: 2, kids: [] as number[] };
  it.each([
    ["2 взрослых и всё", TWO, true],
    ["Эртага шале борми? 2 кишимиз", TWO, true],
    ["chalet 20.12? 2 pax", TWO, true],
    ["мы с женой", TWO, true],
    ["нас трое", { adults: 3, kids: [] }, true],
    ["нас 3: двое взрослых и ребёнок 6 лет", { adults: 2, kids: [6] }, true],
    ["нас 4 человека", TWO, false],
  ] as const)("«%s» — состав назван, совпадение с расчётом: %s", (text, quote, match) => {
    expect(guestsStated([u(text)], quote.kids.length)).toBe(true);
    expect(partyMatches([u(text)], { adults: quote.adults, kids: [...quote.kids] })).toBe(match);
  });
  it.each(["Есть места на 20-25 января?", "мы с женой и друзьями", "Шале на выходные"])("«%s» — состав не назван", (text) =>
    expect(guestsStated([u(text)], 0)).toBe(false),
  );
  it("дети без возраста — ещё не состав; с возрастом в расчёте — состав", () => {
    expect(guestsStated([u("2 взрослых и ребёнок")], 0)).toBe(false);
    expect(guestsStated([u("2 взрослых и ребёнок")], 1)).toBe(true);
  });
  it("на «Сколько вас будет?» — «3» это состав, а «20-25 января» — нет", () => {
    expect(guestsStated([a("Шале свободно. Сколько вас будет?"), u("3")], 0)).toBe(true);
    expect(partyMatches([a("Шале свободно. Сколько вас будет?"), u("3")], { adults: 3, kids: [] })).toBe(true);
    expect(guestsStated([a("Шале свободно. Сколько вас будет?"), u("20-25 января")], 0)).toBe(false);
  });
});
