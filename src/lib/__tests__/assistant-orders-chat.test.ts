/**
 * Чат заявок @chimgandarbaza переживает выкладку и не лежит в публичном /blob/.
 *
 * Прод 16.12.2026: аккаунт @chimgandarbaza написал боту, бот ответил
 * «подключён», но запомнил чат только в памяти — запись файла
 * assistant/orders-chat.json была выключена ошибочной проверкой ключа Vercel.
 * Первая же выкладка стёрла бы его, и заявки из бота перестали бы приходить в
 * личные сообщения. Теперь чат — строка в базе (assistant_settings).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Q = { text: string; params?: unknown[] };
let queries: Q[] = [];
let saved: Record<string, string> = {};
let failAll = false;

vi.mock("@/lib/sql-client", () => ({
  sqlClient: () => ({
    query: async (text: string, params: unknown[] = []) => {
      queries.push({ text, params });
      if (failAll) throw new Error("connection refused");
      const t = text.trimStart();
      if (t.startsWith("INSERT INTO assistant_settings")) {
        saved[String(params[0])] = String(params[1]);
        return [];
      }
      if (t.startsWith("SELECT value FROM assistant_settings")) {
        const v = saved[String(params[0])];
        return v === undefined ? [] : [{ value: v }];
      }
      return [];
    },
  }),
}));

const putSpy = vi.fn();
vi.mock("@/lib/blob-store", async (orig) => ({
  ...(await orig<typeof import("@/lib/blob-store")>()),
  put: (...a: unknown[]) => putSpy(...a),
}));

async function freshProcess() {
  vi.resetModules();
  return import("../assistant-booking");
}

beforeEach(() => {
  queries = [];
  saved = {};
  failAll = false;
  putSpy.mockReset();
  vi.stubEnv("DATABASE_URL", "postgres://test");
  vi.stubEnv("TELEGRAM_ASSISTANT_ORDERS_CHAT_ID", "");
});
afterEach(() => vi.unstubAllEnvs());

describe("чат заявок @chimgandarbaza", () => {
  it("запоминается в базе и читается новым процессом после выкладки", async () => {
    const before = await freshProcess();
    await before.linkOrdersChat(111222333);
    expect(saved.orders_chat).toBe("111222333");

    const after = await freshProcess();
    expect(await after.ordersChatIds()).toEqual(["111222333"]);
  });

  it("в файловое хранилище (/blob/, nginx отдаёт наружу) ничего не пишется", async () => {
    const m = await freshProcess();
    await m.linkOrdersChat(111222333);
    expect(putSpy).not.toHaveBeenCalled();
  });

  it("база не ответила — чат всё равно работает до перезапуска, бот не падает", async () => {
    failAll = true;
    const m = await freshProcess();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    await expect(m.linkOrdersChat(555)).resolves.toBeUndefined();
    expect(await m.ordersChatIds()).toEqual(["555"]);
  });

  it("без DATABASE_URL (тесты, локально) — только память, в базу не ходит", async () => {
    vi.stubEnv("DATABASE_URL", "");
    const m = await freshProcess();
    await m.linkOrdersChat(42);
    expect(await m.ordersChatIds()).toEqual(["42"]);
    expect(queries).toEqual([]);
  });

  it("в базе мусор вместо номера — не шлём заявку непонятно куда", async () => {
    saved.orders_chat = "not-a-chat";
    const m = await freshProcess();
    expect(await m.ordersChatIds()).toEqual([]);
  });

  it("запасной путь из переменной складывается с чатом из базы, без повторов", async () => {
    saved.orders_chat = "100";
    vi.stubEnv("TELEGRAM_ASSISTANT_ORDERS_CHAT_ID", "100, 200");
    const m = await freshProcess();
    expect(await m.ordersChatIds()).toEqual(["100", "200"]);
  });
});
