import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const answerConcierge = vi.fn();
vi.mock("@/lib/concierge", async (orig) => ({
  ...(await orig<typeof import("@/lib/concierge")>()),
  answerConcierge: (...args: unknown[]) => answerConcierge(...args),
}));

import {
  adminLink,
  handleAssistantUpdate,
  isCancelRequest,
  resetAssistantBotState,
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
const button = (c: Call) => (c.body.reply_markup as Keyboard).inline_keyboard[0][0];
/** Черновик, который увидит администратор: из ?text= ссылки кнопки. */
const draftOf = (url: string) => decodeURIComponent(url.split("?text=")[1]);

beforeEach(() => {
  process.env.TELEGRAM_ASSISTANT_BOT_TOKEN = "123:test";
  resetAssistantBotState();
  calls = [];
  answerConcierge.mockReset();
  answerConcierge.mockResolvedValue({ ok: true, reply: "Глэмпинг — [страница бронирования](/ru/bron)" });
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
    expect(draftOf(url)).toBe("Здравствуйте! Пишу из ИИ-помощника.\nВопрос: Есть свободные шале на 20 декабря?");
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
  it("/start — приветствие и кнопка к администратору", async () => {
    await handleAssistantUpdate(msg("/start"));
    const [m] = sent();
    expect(String(m.body.text)).toMatch(/^Здравствуйте! Я ИИ-помощник/);
    expect(button(m).text).toBe("👤 Написать администратору");
    expect(button(m).url).toMatch(/^https:\/\/t\.me\/chimgandarbaza\?text=/);
    expect(answerConcierge).not.toHaveBeenCalled();
  });

  it("вопрос — ответ консьержа с кнопкой, в черновике — этот вопрос", async () => {
    await handleAssistantUpdate(msg("Сколько стоит глэмпинг?"));
    const [history, locale] = answerConcierge.mock.calls[0];
    expect(locale).toBe("ru");
    expect(history.at(-1)).toEqual({ role: "user", content: "Сколько стоит глэмпинг?" });

    const [m] = sent();
    expect(m.body.chat_id).toBe(GUEST);
    expect(m.body.parse_mode).toBe("HTML");
    expect(m.body.business_connection_id).toBeUndefined();
    expect(String(m.body.text)).toContain("https://chimgandarbaza.uz/ru/bron");
    expect(draftOf(button(m).url!)).toContain("Вопрос: Сколько стоит глэмпинг?");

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
    expect(String(m.body.text)).toMatch(/Этот чат с ботом официальным каналом не является/);
    expect(draftOf(button(m).url!)).toMatch(/^Здравствуйте! Хочу отменить или перенести бронь\./);
  });

  it("ИИ не ответил — гость не остаётся без ответа: кнопка к администратору и телефон", async () => {
    answerConcierge.mockResolvedValue({ ok: false, error: "unavailable" });
    await handleAssistantUpdate(msg("Есть свободные домики на субботу?"));
    const m = sent()[0];
    expect(String(m.body.text)).toMatch(/не получается ответить автоматически/);
    expect(String(m.body.text)).toContain("+998 70 176 00 11");
    expect(draftOf(button(m).url!)).toContain("Есть свободные домики на субботу?");
  });

  it("больше 20 ответов за час — дальше к администратору, без ИИ", async () => {
    for (let i = 0; i < 20; i++) await handleAssistantUpdate(msg(`вопрос ${i}`));
    await handleAssistantUpdate(msg("ещё вопрос"));
    expect(answerConcierge).toHaveBeenCalledTimes(20);
    expect(String(sent().at(-1)!.body.text)).toMatch(/Вопросов много/);
  });

  it("узбекский гость — ответ на узбекском, кнопка и черновик новой латиницей", async () => {
    await handleAssistantUpdate(msg("Glemping narxi qancha?", { from: { id: GUEST, language_code: "uz" } }));
    expect(answerConcierge.mock.calls[0][1]).toBe("uz");
    const b = button(sent()[0]);
    expect(b.text).toBe("👤 Administratorga yoziş");
    expect(draftOf(b.url!)).toMatch(/^Assalomu alaykum! Sun'iy intellekt yordamçisidan yozyapman\.\nSavol: /);
  });

  it("фото без подписи — одна подсказка писать текстом, без ИИ", async () => {
    await handleAssistantUpdate(msg(undefined));
    await handleAssistantUpdate(msg(undefined));
    expect(answerConcierge).not.toHaveBeenCalled();
    expect(sent()).toHaveLength(1);
    expect(String(sent()[0].body.text)).toMatch(/понимаю только текст/);
  });

  it("сообщения одного чата обрабатываются по очереди", async () => {
    let release!: () => void;
    answerConcierge.mockImplementationOnce(
      () => new Promise((r) => (release = () => r({ ok: true, reply: "первый" }))),
    );
    const first = handleAssistantUpdate(msg("вопрос 1"));
    const second = handleAssistantUpdate(msg("вопрос 2"));
    await new Promise((r) => setTimeout(r, 10));
    expect(answerConcierge).toHaveBeenCalledTimes(1);
    release();
    await Promise.all([first, second]);
    expect(answerConcierge).toHaveBeenCalledTimes(2);
    expect(answerConcierge.mock.calls[1][0].map((m: { content: string }) => m.content)).toEqual([
      "вопрос 1",
      "первый",
      "вопрос 2",
    ]);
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
