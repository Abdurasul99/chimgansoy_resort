import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Category, Dish } from "@/lib/restaurant/model";

/*
 * Справка к вопросу по его смыслу и оговорка «Я могу ошибаться» — сквозь
 * answerConcierge, с подменённой моделью.
 *
 * Проверка на проде 08.12.2026: на «Какие супы есть в ресторане?» модель меню
 * не открыла («широкий выбор», телефон курорта вместо ресторана), на «Можно на
 * Новый год?» пообещала перенос предоплаты, а под «Завтрак включён?» и «Ты
 * бот?» ставила оговорку про администратора.
 */

const seen = vi.hoisted(() => ({ bodies: [] as { messages: { role: string; content?: string }[] }[], reply: "" }));

vi.mock("@/lib/ai-provider", async (orig) => {
  const real = await orig<typeof import("@/lib/ai-provider")>();
  return {
    ...real,
    askAi: vi.fn(async (_kind: string, body: { messages: { role: string; content?: string }[] }) => {
      seen.bodies.push(JSON.parse(JSON.stringify(body)));
      const data = { choices: [{ message: { role: "assistant", content: seen.reply }, finish_reason: "stop" }] };
      return { ok: true, res: new Response(JSON.stringify(data)), target: { label: "groq", url: "", key: "", model: "test" } };
    }),
  };
});

vi.mock("@/lib/pricing-live", async () => {
  const { resolvePricing } = await import("@/lib/pricing-resolve");
  return { getPricing: async () => resolvePricing() };
});

const soups: Category = { id: 1, title: { ru: "Супы", uz: "Sho'rvalar", en: "Soups" }, sort: 1, visible: true };
const lagman: Dish = {
  id: 2,
  categoryId: 1,
  title: { ru: "Лагман", uz: "Lag'mon", en: "Lagman" },
  description: { ru: "", uz: "", en: "" },
  portion: "",
  price: 50_000,
  image: "",
  availability: "available",
  state: "published",
  sort: 1,
};

vi.mock("@/lib/restaurant/live", async () => {
  const { DEFAULT_SETTINGS } = await import("@/lib/restaurant/rules");
  return {
    getRestaurantSettings: async () => ({ ...DEFAULT_SETTINGS, state: "open" }),
    getRestaurantMenu: async () => ({ categories: [soups], dishes: [lagman] }),
  };
});

import { answerConcierge } from "@/lib/concierge";

const ask = (q: string) => answerConcierge([{ role: "user", content: q }], "ru");
const facts = () =>
  seen.bodies[0].messages.find((m) => m.role === "system" && m.content?.startsWith("СПРАВКА К ВОПРОСУ ГОСТЯ"))?.content ?? "";

beforeEach(() => {
  seen.bodies = [];
  seen.reply = "Ответ 😊";
});

describe("справка к вопросу — по словам гостя, без вызова инструмента", () => {
  it("«Какие супы есть в ресторане?» — меню из базы уже в запросе", async () => {
    await ask("Какие супы есть в ресторане?");
    expect(facts()).toMatch(/Супы: Лагман — 50 000/);
    expect(facts()).toMatch(/внутренний номер 1206/);
  });

  it("«Обед и ужин включены?» — правило о питании первым", async () => {
    await ask("Обед и ужин включены?");
    expect(facts()).toMatch(/^СПРАВКА К ВОПРОСУ ГОСТЯ[^\n]*\nВ проживание входит ТОЛЬКО завтрак/);
  });

  it("«Можно на Новый год приехать?» — пакет с ценами и «без возврата и переноса»", async () => {
    await ask("Можно на Новый год приехать? Сколько стоит?");
    expect(facts()).toMatch(/Новогодний пакет/);
    expect(facts()).toMatch(/Без возврата и переноса/);
  });

  it("слова, похожие на еду, справку не тянут: «с супругой», «приеду», «рыбалка», «кухня в шале»", async () => {
    for (const q of ["Мы с супругой хотим шале на 20 декабря", "Я приеду в среду", "Есть рыбалка рядом?", "В шале есть кухня?"]) {
      seen.bodies = [];
      await ask(q);
      expect(facts(), q).toBe("");
    }
  });
});

describe("оговорка «Я могу ошибаться» — только про цены и бронь", () => {
  const withDisclaimer = "Завтрак включён 😊\n\nЯ могу ошибаться — точную информацию подтвердит администратор: [+998 70 176 00 11](tel:+998701760011)";

  it("«Завтрак включён?» — без оговорки", async () => {
    seen.reply = withDisclaimer;
    const out = await ask("Завтрак включён?");
    expect(out.ok && out.reply).toBe("Завтрак включён 😊");
  });

  it("«Сколько стоит шале?» — оговорка остаётся", async () => {
    seen.reply = withDisclaimer;
    const out = await ask("Сколько стоит шале?");
    expect(out.ok && out.reply).toMatch(/Я могу ошибаться/);
  });
});
