/**
 * Журнал переписок Telegram-бота: пишет по порядку, в фоне, ничего не ломает,
 * хранит 30 дней и удаляет старое сам (владелец, 14.12.2026).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Q = { text: string; params?: unknown[] };
let queries: Q[] = [];
let failNext = false;
let rows: Record<string, unknown>[] = [];

vi.mock("@/lib/sql-client", () => ({
  sqlClient: () => ({
    query: async (text: string, params?: unknown[]) => {
      queries.push({ text, params });
      if (failNext && text.startsWith("INSERT")) {
        failNext = false;
        throw new Error("connection refused");
      }
      return text.trimStart().startsWith("SELECT at") || text.trimStart().startsWith("WITH") ? rows : [];
    },
  }),
}));

async function load() {
  vi.resetModules();
  return import("../assistant-journal");
}

const inserts = () => queries.filter((q) => q.text.startsWith("INSERT"));

beforeEach(() => {
  queries = [];
  rows = [];
  failNext = false;
  vi.stubEnv("DATABASE_URL", "postgres://test");
});
afterEach(() => vi.unstubAllEnvs());

describe("запись", () => {
  it("по порядку вызова, с временем вызова, гость и бот", async () => {
    const { journal, journalIdle } = await load();
    journal({ chatId: 7, who: "guest", text: "цена на 20 декабря?", name: "Азиз", username: "aziz" });
    journal({ chatId: 7, who: "bot", text: "Глэмпинг — 1 400 000 сум", lang: "ru" });
    journal({ chatId: 7, who: "event", text: "📝 Заявка отправлена менеджеру", kind: "booking" });
    await journalIdle();
    const ins = inserts();
    expect(ins.map((q) => q.params?.[2])).toEqual(["guest", "bot", "event"]);
    expect(ins[0].params).toEqual([7, expect.any(Date), "guest", null, "цена на 20 декабря?", "Азиз", "aziz", null]);
    expect(ins[1].params?.[7]).toBe("ru");
    expect(ins[2].params?.[3]).toBe("booking");
    const times = ins.map((q) => (q.params?.[1] as Date).getTime());
    expect([...times].sort((a, b) => a - b)).toEqual(times);
    // Схема создаётся сама, отдельной миграции нет.
    expect(queries[0].text).toMatch(/CREATE TABLE IF NOT EXISTS assistant_journal/);
  });

  it("старше 30 дней удаляется само", async () => {
    const { journal, journalIdle, JOURNAL_DAYS } = await load();
    expect(JOURNAL_DAYS).toBe(30);
    journal({ chatId: 7, who: "guest", text: "привет" });
    await journalIdle();
    const del = queries.find((q) => q.text.startsWith("DELETE"));
    expect(del?.text).toMatch(/at < now\(\) - interval '30 days'/);
  });

  it("без DATABASE_URL — ничего не пишет и не падает", async () => {
    vi.stubEnv("DATABASE_URL", "");
    const { journal, journalIdle, journalConfigured } = await load();
    journal({ chatId: 7, who: "guest", text: "привет" });
    await journalIdle();
    expect(queries).toEqual([]);
    expect(journalConfigured()).toBe(false);
  });

  it("база не ответила — бот не узнаёт об этом, следующая запись проходит", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const { journal, journalIdle } = await load();
    failNext = true;
    expect(() => journal({ chatId: 7, who: "guest", text: "раз" })).not.toThrow();
    journal({ chatId: 7, who: "guest", text: "два" });
    await journalIdle();
    expect(inserts().map((q) => q.params?.[4])).toEqual(["раз", "два"]);
    expect(err).toHaveBeenCalledTimes(1);
    err.mockRestore();
  });

  it("пустое не пишет, длинное обрезает", async () => {
    const { journal, journalIdle } = await load();
    journal({ chatId: 7, who: "bot", text: "   " });
    journal({ chatId: 7, who: "bot", text: "я".repeat(5000) });
    await journalIdle();
    expect(inserts()).toHaveLength(1);
    expect(String(inserts()[0].params?.[4])).toHaveLength(4000);
  });
});

describe("ответ бота — обычным текстом", () => {
  it("без разметки, с кнопками, которые видел гость", async () => {
    const { journalText } = await load();
    const html = 'Шале — <b>2 200 000</b> сум &amp; завтрак\n<a href="https://chimgandarbaza.uz/ru/nomera">Домики</a> &lt;3';
    const kb = { inline_keyboard: [[{ text: "📝 Оставить заявку", callback_data: "bk:go" }, { text: "Не сейчас", callback_data: "bk:no" }]] };
    expect(journalText(html, kb)).toBe("Шале — 2 200 000 сум & завтрак\nДомики <3\n[кнопки: 📝 Оставить заявку · Не сейчас]");
    expect(journalText("Готово")).toBe("Готово");
  });
});

describe("чтение для панели", () => {
  it("поиск по номеру — цифрами, как бы гость его ни записал; % и _ — буквально", async () => {
    const { listChats } = await load();
    await listChats("+998 90 123-45-67");
    const sel = queries.find((q) => q.text.trimStart().startsWith("WITH"))!;
    expect(sel.params?.[2]).toBe("998901234567");
    await listChats("50%_скидка");
    const sel2 = queries.filter((q) => q.text.trimStart().startsWith("WITH")).pop()!;
    expect(sel2.params?.[1]).toBe("%50\\%\\_скидка%");
    expect(sel2.params?.[2]).toBe("");
    // Показывается только свежее, даже если удаление ещё не дошло.
    expect(sel2.text).toMatch(/at > now\(\) - interval '30 days'/);
  });

  it("переписка: имя и @username — последние известные", async () => {
    rows = [
      { at: new Date("2026-12-14T10:00:00Z"), who: "guest", kind: null, text: "привет", name: "Азиз", username: "" },
      { at: new Date("2026-12-14T10:00:05Z"), who: "bot", kind: null, text: "Здравствуйте!", name: null, username: null },
      { at: new Date("2026-12-14T11:00:00Z"), who: "guest", kind: null, text: "цена?", name: "Азиз Каримов", username: "aziz" },
    ];
    const { chatLog } = await load();
    const log = await chatLog(7);
    expect(log.name).toBe("Азиз Каримов");
    expect(log.username).toBe("aziz");
    expect(log.lines.map((l) => l.who)).toEqual(["guest", "bot", "guest"]);
    expect(log.lines[0].at).toBe("2026-12-14T10:00:00.000Z");
  });
});
