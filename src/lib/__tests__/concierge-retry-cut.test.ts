import { beforeEach, describe, expect, it, vi } from "vitest";

/*
 * Ответ, обрезанный на потолке токенов, — и в первом проходе, и в повторе.
 *
 * QA 21.12.2026: на «Если отменю бронь за 3 дня до заезда, сколько вернут?»
 * первая попытка упёрлась в 900 токенов, повтор — в 1600, и бот отправил
 * «…не позднее чем за 48 часов до заезда) удерживается» — без процента.
 * Обрывок первого прохода код подрезал до законченной фразы, повтор — нет.
 */

const seen = vi.hoisted(() => ({ calls: 0, replies: [] as string[], finish: [] as string[] }));

vi.mock("@/lib/ai-provider", async (orig) => {
  const real = await orig<typeof import("@/lib/ai-provider")>();
  return {
    ...real,
    askAi: vi.fn(async () => {
      const i = Math.min(seen.calls, seen.replies.length - 1);
      seen.calls++;
      const data = { choices: [{ message: { role: "assistant", content: seen.replies[i] }, finish_reason: seen.finish[i] ?? "length" }] };
      return { ok: true, res: new Response(JSON.stringify(data)), target: { label: "clodex", url: "", key: "", model: "test" } };
    }),
  };
});

vi.mock("@/lib/pricing-live", async () => {
  const { resolvePricing } = await import("@/lib/pricing-resolve");
  return { getPricing: async () => resolvePricing() };
});

import { answerConcierge } from "@/lib/concierge";

const ask = (q: string) => answerConcierge([{ role: "user", content: q }], "ru");

beforeEach(() => {
  seen.calls = 0;
  seen.replies = [];
  seen.finish = [];
});

describe("обрезанный на лимите ответ гостю не уходит недописанным", () => {
  it("повтор тоже обрезан — до последней законченной фразы", async () => {
    seen.replies = [
      "Можно с собакой до 10 кг. Залог за питомца не берё",
      "Да, с собакой можно, если она до 10 кг.\nЗалог за питомца не берётся, но нуж",
    ];
    const out = await ask("Можно приехать с собакой?");
    expect(seen.calls).toBe(2);
    expect(out.ok).toBe(true);
    const reply = out.ok ? out.reply : "";
    expect(reply).toContain("Да, с собакой можно, если она до 10 кг.");
    expect(reply).not.toContain("но нуж");
  });

  it("повтор цел — уходит как есть", async () => {
    seen.replies = ["Можно с собакой до 10 кг. Залог за питомца не берё", "Да, с собакой можно, если она до 10 кг.\nЗалог не берётся"];
    seen.finish = ["length", "stop"];
    const out = await ask("Можно приехать с собакой?");
    expect(seen.calls).toBe(2);
    expect(out.ok && out.reply).toContain("Залог не берётся");
  });
});
