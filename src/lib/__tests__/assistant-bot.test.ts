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
  offersBooking,
  ordersChatIds,
  parseEmail,
  parseName,
  parsePhone,
  wantsToBook,
} from "@/lib/assistant-booking";
import {
  adminLink,
  asksWhoAnswers,
  handleAssistantUpdate,
  isCancelRequest,
  resetAssistantBotState,
  smallTalk,
  toTelegramHtml,
  wantsHuman,
  type AssistantUpdate,
} from "@/lib/assistant-bot";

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
    expect(html).toContain("+998 70 176 00 11");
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
    // Владелец, 08.12.2026: «более приветливый» — по имени и с перечнем, чем помочь.
    expect(String(m.body.text)).toMatch(/^Здравствуйте, Азиз! 👋 Добро пожаловать в CHIMGAN DARBAZA/);
    expect(String(m.body.text)).toMatch(/🍽 ресторан «Сазанчик» и меню/);
    // Владелец, 08.12.2026: бот не представляется ИИ-помощником.
    expect(String(m.body.text)).not.toMatch(/ИИ|искусственн|нейросет|бот/i);
    // Владелец, 08.12.2026: кнопку «Написать администратору» — убрать.
    // Следом — «Фото» и «Локация»: «только после того как попросят».
    expect(m.body.reply_markup).toBeUndefined();
    expect(String(m.body.text)).toMatch(/Пришлю фото домиков и локацию — просто попросите 📸/);
    expect(String(m.body.text)).toMatch(/Пишите на русском, узбекском или английском — отвечу на вашем языке\./);
    expect(String(m.body.text)).toMatch(/напишите «позовите администратора» или сразу в @chimgandarbaza/);
    expect(answerConcierge).not.toHaveBeenCalled();
  });

  it("/start по-английски и по-узбекски — тоже без кнопки, путь к администратору словами", async () => {
    await handleAssistantUpdate(msg("/start", { from: { id: GUEST, language_code: "en" } }));
    await handleAssistantUpdate(msg("/start", { from: { id: GUEST, language_code: "uz" } }));
    const [en, uz] = sent();
    expect(String(en.body.text)).toMatch(/Write “call the administrator” or message @chimgandarbaza directly/);
    expect(String(uz.body.text)).toMatch(/«administratorni çaqiring» deb yozing/);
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
    expect(String(sent()[1].body.text)).toMatch(/^Конечно, пишу по-русски 😊\n\nЗдравствуйте, Abdurasul! 👋 Добро пожаловать/);
    await handleAssistantUpdate(msg("/start", en));
    expect(String(sent()[2].body.text)).toMatch(/^Здравствуйте, Abdurasul!/);
  });

  it.each([
    ["Özbekça yozing", "uz", /^Albatta, özbekça yozaman 😊\n\nAssalomu alaykum, Азиз! 👋/],
    ["o'zbek tilida yozing iltimos", "uz", /^Albatta, özbekça yozaman/],
    ["Can you write in English please?", "en", /^Of course, I'll write in English 😊\n\nHello, Азиз! 👋/],
    ["по-английски", "en", /^Of course, I'll write in English/],
    ["Можно по-русски?", "ru", /^Конечно, пишу по-русски/],
  ])("«%s» — переход на %s", async (text, _lang, re) => {
    await handleAssistantUpdate(msg(text));
    expect(answerConcierge).not.toHaveBeenCalled();
    expect(String(sent()[0].body.text)).toMatch(re);
  });

  it("«Есть меню на английском?» — вопрос о меню, а не смена языка", async () => {
    await handleAssistantUpdate(msg("Есть меню на английском?"));
    expect(answerConcierge).toHaveBeenCalledTimes(1);
  });

  it("вопрос — ответ консьержа без кнопок, с предложением прислать фото домиков", async () => {
    await handleAssistantUpdate(msg("Сколько стоит глэмпинг?"));
    const [history, locale] = answerConcierge.mock.calls[0];
    expect(locale).toBe("ru");
    expect(history.at(-1)).toEqual({ role: "user", content: "Сколько стоит глэмпинг?" });

    const [m] = sent();
    expect(m.body.chat_id).toBe(GUEST);
    expect(m.body.parse_mode).toBe("HTML");
    expect(m.body.business_connection_id).toBeUndefined();
    expect(String(m.body.text)).toMatch(/^Глэмпинг A-frame — уютный домик на двоих 😊/);
    expect(m.body.reply_markup).toBeUndefined();
    expect(String(m.body.text)).toMatch(/\n\n📸 Хотите, пришлю фото домиков\? Просто напишите «да»\.$/);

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
    expect(String(m.body.text)).toContain("+998 70 176 00 11");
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
    expect(String(m.body.text)).toContain("+998 70 176 00 11");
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
    expect(draftOf(b.url!)).toMatch(/^Assalomu alaykum!\nSavol: /);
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
    expect(hello).toMatch(/^Здравствуйте, Азиз! 😊 Чем могу помочь\?/);
    expect(thanks).toMatch(/^Пожалуйста! 😊 Будем рады видеть вас в CHIMGAN DARBAZA/);
    expect(ack).toMatch(/^Хорошо 😊/);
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
    expect(String(ru.body.text)).toMatch(/^Я автоматический онлайн-консьерж курорта CHIMGAN DARBAZA/);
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
    expect(uz).toMatch(/^Assalomu alaykum, Aziz! 😊 Qanday yordam bera olaman\?/);
    expect(en).toMatch(/^You're welcome! 😊/);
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
    expect(String(sent()[0].body.text)).toMatch(/📸 Хотите, пришлю фото домиков\? Просто напишите «да»\.$/);
    await handleAssistantUpdate(msg("Да, пожалуйста"));
    expect(answerConcierge).toHaveBeenCalledTimes(1);
    expect(media()).toHaveLength(2); // глэмпинг и шале
    // Фото уже были — второй ответ про домики без предложения.
    await handleAssistantUpdate(msg("А на субботу?"));
    expect(String(sent().at(-1)!.body.text)).not.toMatch(/📸/);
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
    expect(String(sent().at(-1)!.body.text)).toMatch(/📸 Uyçalar rasmlarini yuboraymi\? «Ha» deb yozing\.$/);
    await handleAssistantUpdate(msg("ha", { from: { id: GUEST, language_code: "uz" } }));
    expect(media().length + calls.filter((c) => c.method === "sendPhoto").length).toBeGreaterThan(0);

    resetAssistantBotState();
    calls = [];
    answerConcierge.mockResolvedValue({ ok: true, reply: "The restaurant Sazanchik is open daily." });
    await handleAssistantUpdate(msg("Is there a restaurant?", { from: { id: GUEST, language_code: "en" } }));
    expect(String(sent().at(-1)!.body.text)).toMatch(/📸 Would you like me to send photos of the restaurant\? Just reply “yes”\.$/);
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
    expect(String(sent().at(-1)!.body.text)).toMatch(/напишите даты/);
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
  const last = () => String(sent().at(-1)!.body.text);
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
    expect(last()).toMatch(/📝 Хотите, приму заявку на бронь\? Наши коллеги свяжутся с вами, подтвердят бронь и получение оплаты\./);
    // Предложение заявки вместо предложения фото — «да» в ответ одно.
    expect(last()).not.toMatch(/пришлю фото/);

    await handleAssistantUpdate(msg("да"));
    expect(last()).toBe("Какой домик бронируем? 👇");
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
      "Проверьте заявку:\n🏡 Шале — 3 400 000 сум\n📅 20.12.2026 → 21.12.2026, 1 ночь\n👥 2 взр., дети: 6 лет\n👤 Каримов Азиз Бахтиёрович\n📞 +998901234567\n✉️ aziz@mail.uz\n\nВсё верно?",
    );

    await press("bk:send");
    const order = String(to(ORDERS_CHAT).at(-1)!.body.text);
    expect(order).toMatch(/^📝 <b>Заявка на бронь — из Telegram-бота<\/b>\nПросим подтвердить бронь и получение оплаты на сумму <b>3 400 000 сум<\/b>/);
    expect(order).toMatch(/💳 К оплате: 3 400 000 сум, предоплата 50% — 1 700 000 сум, остаток при заселении/);
    expect(order).toMatch(/👤 Каримов Азиз Бахтиёрович\n📞 \+998901234567\n✉️ aziz@mail\.uz\n💬 Telegram: @aziz_k/);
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
    await handleAssistantUpdate(msg("хочу забронировать"));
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
    await handleAssistantUpdate(msg("шале на 20 декабря?"));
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
      await handleAssistantUpdate(msg("что свободно на 20 декабря?"));
      await handleAssistantUpdate(msg("да, давайте шале"));
      expect(last()).toMatch(/^💳 Оплата: Шале — 3 700 000 сум/);
    });

    it("последний названный домик главнее: спросил юрту, потом «а глэмпинг?»", async () => {
      await handleAssistantUpdate(msg("юрта на 20 декабря"));
      await handleAssistantUpdate(msg("а глэмпинг сколько?"));
      await handleAssistantUpdate(msg("да"));
      expect(last()).toMatch(/^💳 Оплата: Глэмпинг A-frame — 1 850 000 сум/);
    });

    it("назвал два домика или ни одного — выбор кнопками", async () => {
      await handleAssistantUpdate(msg("юрта или шале — что лучше на 20 декабря?"));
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
      await handleAssistantUpdate(msg("юрта на 20 декабря"));
      expect(last()).toBe(
        "Юрта — 2 050 000 сум за ночь.\n\nПредоплата 50% — 1 025 000 сум.\n\n📝 Хотите, приму заявку на бронь? Наши коллеги свяжутся с вами, подтвердят бронь и получение оплаты. Просто напишите «да».",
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
    await uz("20-dekabrga şale bormi?");
    expect(last()).toMatch(/📝 Bronga arizangizni qabul qilaymi\?/);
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
  const last = () => String(sent().at(-1)!.body.text);

  it("прод: цены → «да примите заявку» — анкета, а не «оформите через наш сайт»; ссылки на бронь в ответе нет", async () => {
    answerConcierge.mockResolvedValueOnce({
      ok: true,
      booking: META,
      reply:
        "Да, свободно 😊\n• Шале — 3 400 000 сум за 1 ночь\n\nДля бронирования перейдите на страницу онлайн‑бронирования: [страница бронирования](https://chimgandarbaza.uz/ru/bron).\n\nДля полного уточнения можете позвонить на номер [+998 70 176 00 11](tel:+998701760011)",
    });
    await handleAssistantUpdate(msg("Есть шале на 20 декабря?"));
    expect(last()).not.toMatch(/бронирования|chimgandarbaza\.uz/);
    expect(last()).toMatch(/^Да, свободно 😊\n• Шале — 3 400 000 сум за 1 ночь\n\nДля полного уточнения/);
    expect(last()).toMatch(/Хотите, приму заявку на бронь\?/);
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
    expect(last()).toMatch(/в официальный Telegram @chimgandarbaza \(кнопка ниже — текст уже подготовлен\) или в WhatsApp \+998 70 176 00 11\./);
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
    await handleAssistantUpdate(msg("Шале на 20 декабря?"));
    const text = String(sent().at(-1)!.body.text);
    expect(text).not.toMatch(/оформления заявки|@chimgandarbaza/);
    expect(text.match(/176 00 11/g)).toHaveLength(1);
    expect(text).toMatch(/Хотите, приму заявку на бронь\?/);
  });
});
