/**
 * Бот пишет в журнал переписок всё, что видит гость: его сообщения, ответы,
 * фото, точку на карте, передачу администратору — и не пишет чат основного
 * аккаунта (владелец, 14.12.2026).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { JournalEntry } from "@/lib/assistant-journal";

const entries: JournalEntry[] = [];
vi.mock("@/lib/assistant-journal", async (orig) => ({
  ...(await orig<typeof import("@/lib/assistant-journal")>()),
  journal: (e: JournalEntry) => void entries.push(e),
}));
const answerConcierge = vi.fn();
vi.mock("@/lib/concierge", async (orig) => ({
  ...(await orig<typeof import("@/lib/concierge")>()),
  answerConcierge: (...args: unknown[]) => answerConcierge(...args),
}));
vi.mock("@/lib/site-overrides", async (orig) => {
  const real = await orig<typeof import("@/lib/site-overrides")>();
  return { ...real, readOverrides: async () => real.EMPTY };
});

import { guestJournalText, handleAssistantUpdate, resetAssistantBotState, type AssistantUpdate } from "@/lib/assistant-bot";
import { ORDERS_USERNAME } from "@/lib/assistant-booking";

const GUEST = 5550001;
let deliver = true;

function msg(text: string | undefined, extra: Record<string, unknown> = {}, from: Record<string, unknown> = {}): AssistantUpdate {
  return {
    message: {
      message_id: 1,
      chat: { id: GUEST, type: "private" },
      from: { id: GUEST, first_name: "Азиз", last_name: "Каримов", username: "aziz_k", language_code: "ru", ...from },
      text,
      ...extra,
    },
  };
}

beforeEach(() => {
  process.env.TELEGRAM_ASSISTANT_BOT_TOKEN = "123:test";
  resetAssistantBotState();
  entries.length = 0;
  deliver = true;
  answerConcierge.mockReset();
  answerConcierge.mockResolvedValue({ ok: true, reply: "Глэмпинг A-frame — уютный домик на двоих 😊" });
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      const method = String(url).split("/").pop();
      const ok = deliver || method === "answerCallbackQuery" || method === "sendChatAction";
      return new Response(JSON.stringify(ok ? { ok: true, result: { message_id: 9 } } : { ok: false, description: "Forbidden: bot was blocked by the user" }));
    }),
  );
});

afterEach(() => vi.unstubAllGlobals());

describe("журнал переписок", () => {
  it("вопрос гостя и ответ бота — с именем, @username и языком", async () => {
    await handleAssistantUpdate(msg("Расскажите про глэмпинг"));
    expect(entries[0]).toEqual({ chatId: GUEST, who: "guest", text: "Расскажите про глэмпинг", name: "Азиз Каримов", username: "aziz_k" });
    const bot = entries.filter((e) => e.who === "bot");
    expect(bot[0].text).toMatch(/^Глэмпинг A-frame — уютный домик на двоих/);
    expect(bot[0].lang).toBe("ru");
    expect(bot[0].kind).toBeUndefined();
  });

  it("три сообщения подряд — три строки гостя, как он их написал", async () => {
    await Promise.all([
      handleAssistantUpdate(msg("на завтра есть домик?")),
      handleAssistantUpdate(msg("и по чем")),
      handleAssistantUpdate(msg("нас 2")),
    ]);
    expect(entries.filter((e) => e.who === "guest").map((e) => e.text)).toEqual(["на завтра есть домик?", "и по чем", "нас 2"]);
  });

  it("фото и точка на карте — событиями, с подписью", async () => {
    await handleAssistantUpdate(msg("скиньте фото шале"));
    expect(entries.some((e) => e.kind === "media" && /^📷 Фото \(\d+\)/.test(e.text))).toBe(true);
    entries.length = 0;
    await handleAssistantUpdate(msg("Локация"));
    expect(entries.some((e) => e.kind === "media" && e.text === "📍 Точка на карте")).toBe(true);
  });

  it("просьба позвать человека — событие «к администратору»", async () => {
    await handleAssistantUpdate(msg("позовите администратора"));
    const ev = entries.find((e) => e.who === "event");
    expect(ev).toMatchObject({ kind: "handover", text: expect.stringMatching(/Гость попросил живого человека/) });
  });

  it("нажатая кнопка — её подпись", async () => {
    await handleAssistantUpdate({
      callback_query: {
        id: "cb1",
        from: { id: GUEST, first_name: "Азиз" },
        data: "m:loc",
        message: {
          message_id: 5,
          chat: { id: GUEST, type: "private" },
          reply_markup: { inline_keyboard: [[{ text: "📍 Как добраться", callback_data: "m:loc" }]] },
        },
      },
    });
    expect(entries[0]).toMatchObject({ who: "guest", text: "🔘 📍 Как добраться" });
  });

  it("голосовое, фото и номер — понятным текстом", () => {
    const m = (extra: Record<string, unknown>) => msg(undefined, extra).message!;
    expect(guestJournalText(m({ voice: {} }))).toBe("[🎤 Голосовое]");
    expect(guestJournalText(m({ photo: [{}], caption: "это у вас?" }))).toBe("📷 Фото: это у вас?");
    expect(guestJournalText(m({ sticker: { emoji: "👍" } }))).toBe("[Стикер 👍]");
    expect(guestJournalText(m({ contact: { phone_number: "+998901234567" } }))).toBe("📱 Номер телефона: +998901234567");
  });

  it("гость заблокировал бота — ответ помечен «не доставлено»", async () => {
    deliver = false;
    await handleAssistantUpdate(msg("/start"));
    const bot = entries.find((e) => e.who === "bot")!;
    expect(bot.kind).toBe("failed");
    expect(bot.text).toMatch(/^⚠️ Не доставлено гостю:/);
  });

  it("основной аккаунт @chimgandarbaza — не гость, его чат не пишется", async () => {
    await handleAssistantUpdate(msg("/start", {}, { username: ORDERS_USERNAME }));
    await handleAssistantUpdate(msg("проверка", {}, { username: ORDERS_USERNAME }));
    expect(entries).toEqual([]);
  });
});
