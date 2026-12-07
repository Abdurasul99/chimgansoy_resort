import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const answerConcierge = vi.fn();
vi.mock("@/lib/concierge", async (orig) => ({
  ...(await orig<typeof import("@/lib/concierge")>()),
  answerConcierge: (...args: unknown[]) => answerConcierge(...args),
}));
const staffSend = vi.fn(async (_chatId: string, _html: string) => ({}));
vi.mock("@/lib/telegram", async (orig) => ({
  ...(await orig<typeof import("@/lib/telegram")>()),
  sendMessage: (chatId: string, html: string) => staffSend(chatId, html),
}));
vi.mock("@/lib/request-delivery", () => ({ adminChatIds: () => ["-100777"] }));

import {
  handleBusinessUpdate,
  isCancelRequest,
  isPaused,
  resetBusinessBotState,
  toTelegramHtml,
  wantsHuman,
  type BusinessUpdate,
} from "@/lib/business-bot";

const GUEST = 5550001;
const OWNER = 9990001;
const CONN = "conn-abc";

type Call = { method: string; body: Record<string, unknown> };
let calls: Call[] = [];
let dir = "";

function guestMsg(text: string, extra: Record<string, unknown> = {}): BusinessUpdate {
  return {
    business_message: {
      message_id: Math.floor(Math.random() * 1e6),
      chat: { id: GUEST, type: "private" },
      from: { id: GUEST, first_name: "Азиз", username: "aziz_guest", language_code: "ru" },
      text,
      business_connection_id: CONN,
      ...extra,
    },
  };
}

const sent = () => calls.filter((c) => c.method === "sendMessage");

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "business-bot-"));
  process.env.TELEGRAM_BUSINESS_BOT_TOKEN = "123:test";
  process.env.TELEGRAM_BUSINESS_STATE_FILE = join(dir, "state.json");
  resetBusinessBotState();
  calls = [];
  answerConcierge.mockReset();
  answerConcierge.mockResolvedValue({ ok: true, reply: "Глэмпинг — [страница бронирования](/ru/bron)" });
  staffSend.mockClear();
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
  rmSync(dir, { recursive: true, force: true });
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

describe("бизнес-чат @chimgandarbaza", () => {
  it("отвечает от имени аккаунта, с кнопкой «человек» и представлением в первом ответе", async () => {
    await handleBusinessUpdate(guestMsg("Сколько стоит глэмпинг?"));
    expect(answerConcierge).toHaveBeenCalledTimes(1);
    const [history, locale] = answerConcierge.mock.calls[0];
    expect(locale).toBe("ru");
    expect(history.at(-1)).toEqual({ role: "user", content: "Сколько стоит глэмпинг?" });

    const [msg] = sent();
    expect(msg.body.business_connection_id).toBe(CONN);
    expect(msg.body.chat_id).toBe(GUEST);
    expect(msg.body.parse_mode).toBe("HTML");
    expect(String(msg.body.text)).toMatch(/^<i>🤖 Отвечает ИИ-помощник/);
    expect(String(msg.body.text)).toContain("https://chimgandarbaza.uz/ru/bron");
    expect(msg.body.reply_markup).toEqual({
      inline_keyboard: [[{ text: "👤 Связаться с администратором", callback_data: "human" }]],
    });

    // Второй ответ — без повторного представления, но с историей.
    await handleBusinessUpdate(guestMsg("А шале?"));
    expect(String(sent()[1].body.text)).not.toContain("ИИ-помощник");
    expect(answerConcierge.mock.calls[1][0]).toHaveLength(3);
  });

  it("собственный ответ бота не обрабатывает", async () => {
    await handleBusinessUpdate(
      guestMsg("Глэмпинг стоит …", { from: { id: OWNER }, sender_business_bot: { id: 1, is_bot: true } }),
    );
    expect(answerConcierge).not.toHaveBeenCalled();
    expect(await isPaused(GUEST)).toBe(false);
  });

  it("администратор ответил сам — бот замолкает в этом чате, и это переживает перезапуск", async () => {
    await handleBusinessUpdate(guestMsg("Здравствуйте, я администратор", { from: { id: OWNER } }));
    expect(await isPaused(GUEST)).toBe(true);
    resetBusinessBotState(); // как после выкладки
    expect(await isPaused(GUEST)).toBe(true);
    await handleBusinessUpdate(guestMsg("Спасибо! А парковка есть?"));
    expect(answerConcierge).not.toHaveBeenCalled();
    expect(sent()).toHaveLength(0);
  });

  it("«позовите администратора» — чат человеку: гостю ответ, сотрудникам уведомление, бот молчит", async () => {
    await handleBusinessUpdate(guestMsg("Позовите администратора"));
    expect(answerConcierge).not.toHaveBeenCalled();
    expect(String(sent()[0].body.text)).toMatch(/Передал ваш вопрос администратору — он ответит здесь же/);
    expect(sent()[0].body.business_connection_id).toBe(CONN);
    expect(staffSend).toHaveBeenCalledTimes(1);
    const [chatId, html] = staffSend.mock.calls[0];
    expect(chatId).toBe("-100777");
    expect(html).toContain("Гость просит администратора");
    expect(html).toContain('<a href="tg://user?id=5550001">Азиз</a> @aziz_guest');
    expect(html).toContain("«Позовите администратора»");

    await handleBusinessUpdate(guestMsg("Алло?"));
    expect(answerConcierge).not.toHaveBeenCalled();
    expect(sent()).toHaveLength(1);
  });

  it("кнопка «человек»: передаёт чат; второе нажатие — только подсказка", async () => {
    await handleBusinessUpdate(guestMsg("Сколько стоит шале?"));
    const press: BusinessUpdate = {
      callback_query: {
        id: "cq1",
        from: { id: GUEST, first_name: "Азиз" },
        data: "human",
        message: { message_id: 1, chat: { id: GUEST }, business_connection_id: CONN },
      },
    };
    await handleBusinessUpdate(press);
    expect(calls.some((c) => c.method === "answerCallbackQuery" && c.body.callback_query_id === "cq1")).toBe(true);
    expect(await isPaused(GUEST)).toBe(true);
    expect(String(sent().at(-1)!.body.text)).toMatch(/Передал ваш вопрос администратору/);
    expect(staffSend).toHaveBeenCalledTimes(1);

    await handleBusinessUpdate({ callback_query: { ...press.callback_query!, id: "cq2" } });
    const second = calls.find((c) => c.method === "answerCallbackQuery" && c.body.callback_query_id === "cq2")!;
    expect(second.body.text).toMatch(/уже получил/);
    expect(staffSend).toHaveBeenCalledTimes(1);
  });

  it("ИИ не ответил — гость не остаётся без ответа: чат уходит администратору", async () => {
    answerConcierge.mockResolvedValue({ ok: false, error: "unavailable" });
    await handleBusinessUpdate(guestMsg("Есть свободные домики на субботу?"));
    expect(String(sent()[0].body.text)).toMatch(/не получается ответить автоматически/);
    expect(String(sent()[0].body.text)).toContain("+998 70 176 00 11");
    expect(await isPaused(GUEST)).toBe(true);
    expect(String(staffSend.mock.calls[0]?.[1])).toContain("ИИ не смог ответить");
  });

  it("просьба отменить бронь: ИИ не «принимает» отмену, администратор получает уведомление", async () => {
    await handleBusinessUpdate(guestMsg("Хочу отменить бронь на 20 декабря, Азиз"));
    const opts = answerConcierge.mock.calls[0][2] as { note?: string };
    expect(opts.note).toMatch(/отмену не подтверждаешь/);
    expect(opts.note).toMatch(/срок считается от момента отправки/);
    expect(sent()).toHaveLength(1);
    expect(String(staffSend.mock.calls[0]?.[1])).toContain("Гость пишет об отмене или переносе брони");
    expect(await isPaused(GUEST)).toBe(false); // на следующие вопросы ИИ отвечает
  });

  it("узбекский гость — кнопка и тексты новой латиницей", async () => {
    await handleBusinessUpdate(guestMsg("Glemping narxi qancha?", { from: { id: GUEST, language_code: "uz" } }));
    expect(answerConcierge.mock.calls[0][1]).toBe("uz");
    const keyboard = sent()[0].body.reply_markup as { inline_keyboard: { text: string }[][] };
    expect(keyboard.inline_keyboard[0][0].text).toBe("👤 Administrator bilan boğlaniş");
  });

  it("фото без подписи — одна подсказка писать текстом, без ИИ", async () => {
    await handleBusinessUpdate(guestMsg("", { text: undefined }));
    await handleBusinessUpdate(guestMsg("", { text: undefined }));
    expect(answerConcierge).not.toHaveBeenCalled();
    expect(sent()).toHaveLength(1);
    expect(String(sent()[0].body.text)).toMatch(/понимаю только текст/);
  });

  it("сообщения одного чата обрабатываются по очереди", async () => {
    let release!: () => void;
    answerConcierge.mockImplementationOnce(
      () => new Promise((r) => (release = () => r({ ok: true, reply: "первый" }))),
    );
    const first = handleBusinessUpdate(guestMsg("вопрос 1"));
    const second = handleBusinessUpdate(guestMsg("вопрос 2"));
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
});

describe("прямой чат с ботом", () => {
  const direct = (text: string): BusinessUpdate => ({
    message: { message_id: 1, chat: { id: 42, type: "private" }, from: { id: 42, language_code: "en" }, text },
  });

  it("/start — приветствие на языке Telegram и контакт живого администратора", async () => {
    await handleBusinessUpdate(direct("/start"));
    const text = String(sent()[0].body.text);
    expect(text).toMatch(/^Hello! I'm the AI assistant/);
    expect(text).toContain("https://t.me/chimgandarbaza");
    expect(sent()[0].body.business_connection_id).toBeUndefined();
  });

  it("вопрос — ответ консьержа без кнопки и без бизнес-подключения", async () => {
    await handleBusinessUpdate(direct("How much is the chalet?"));
    expect(answerConcierge).toHaveBeenCalledTimes(1);
    expect(sent()[0].body.reply_markup).toBeUndefined();
    expect(sent()[0].body.business_connection_id).toBeUndefined();
  });

  it("сообщения в группах игнорирует", async () => {
    await handleBusinessUpdate({
      message: { message_id: 1, chat: { id: -100, type: "supergroup" }, from: { id: 42 }, text: "цены?" },
    });
    expect(calls).toHaveLength(0);
  });
});
