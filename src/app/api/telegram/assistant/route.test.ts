import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const handle = vi.fn<(update: unknown) => Promise<void>>(async () => undefined);
vi.mock("@/lib/assistant-bot", () => ({
  assistantBotConfigured: () => !!process.env.TELEGRAM_ASSISTANT_BOT_TOKEN,
  handleAssistantUpdate: (update: unknown) => handle(update),
}));
const pending: Array<() => Promise<void>> = [];
vi.mock("next/server", async (orig) => ({
  ...(await orig<typeof import("next/server")>()),
  after: (fn: () => Promise<void>) => pending.push(fn),
}));

import { NextRequest } from "next/server";
import { GET, POST } from "./route";

const URL_ = "https://chimgandarbaza.uz/api/telegram/assistant";
const req = (headers: Record<string, string> = {}, body = '{"update_id":1}') =>
  new NextRequest(URL_, { method: "POST", headers, body });

beforeEach(() => {
  process.env.TELEGRAM_ASSISTANT_BOT_TOKEN = "123:test";
  process.env.TELEGRAM_ASSISTANT_WEBHOOK_SECRET = "s3cret-value";
  handle.mockClear();
  pending.length = 0;
});
afterEach(() => {
  delete process.env.TELEGRAM_ASSISTANT_BOT_TOKEN;
  delete process.env.TELEGRAM_ASSISTANT_WEBHOOK_SECRET;
});

describe("вебхук ИИ-помощника", () => {
  it("без секрета или с чужим — 403, обновление не обрабатывается", async () => {
    expect((await POST(req())).status).toBe(403);
    expect((await POST(req({ "x-telegram-bot-api-secret-token": "wrong" }))).status).toBe(403);
    expect(pending).toHaveLength(0);
  });

  it("секрет на сервере не задан — 503, даже если кто-то прислал пустой", async () => {
    delete process.env.TELEGRAM_ASSISTANT_WEBHOOK_SECRET;
    expect((await POST(req({ "x-telegram-bot-api-secret-token": "" }))).status).toBe(503);
  });

  it("верный секрет — 200 сразу, обработка — после ответа", async () => {
    const res = await POST(req({ "x-telegram-bot-api-secret-token": "s3cret-value" }));
    expect(res.status).toBe(200);
    expect(handle).not.toHaveBeenCalled();
    expect(pending).toHaveLength(1);
    await pending[0]();
    expect(handle).toHaveBeenCalledWith({ update_id: 1 });
  });

  it("GET показывает, настроен ли бот, без секретов", async () => {
    const body = await (await GET()).json();
    expect(body.service).toBe("chimgandarbaza telegram assistant");
    expect(JSON.stringify(body)).not.toContain("s3cret");
  });
});
