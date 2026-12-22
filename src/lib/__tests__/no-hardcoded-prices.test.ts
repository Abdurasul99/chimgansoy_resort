import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { resolvePricing } from "@/lib/pricing-resolve";
import { faqItems } from "@/content/faq";
import { poolClosure } from "@/content/pool-closure";
import { topchanClosure } from "@/content/topchan-closure";
import { venueCore, venueFacts, money } from "@/lib/venue-facts";
import { buildSystemPrompt } from "@/lib/ai-context";

/**
 * A price written into the source as prose is a price the operator cannot
 * change from anywhere — not from the admin, and not even by editing
 * pricing.ts, because it is a sentence rather than a number.
 *
 * The site had 38 of them. The gold pool button on the first screen was one:
 * "Kun bo'yi tarif · 100 000 so'mdan". These tests keep the count from growing
 * back, and check the surfaces that matter actually follow the tariff.
 */

const SRC = join(process.cwd(), "src");

function sourceFiles(dir = SRC): string[] {
  const out: string[] = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name === "__tests__" || e.name === "node_modules") continue;
      out.push(...sourceFiles(full));
      continue;
    }
    if (/\.tsx?$/.test(e.name)) out.push(full);
  }
  return out;
}

/**
 * Files allowed to contain a literal price, with the reason.
 *
 * Not a blanket exemption: each entry is a place where the number is not a
 * price a guest is quoted.
 */
const ALLOWED: Record<string, string> = {
  "app/admin/uslugi/ServicesForm.tsx": "placeholder-примеры в полях ввода",
  "components/sections/ServicesGrid.tsx": "пример в комментарии",
  "content/assistant-knowledge.ts": "мёртвый файл, его никто не импортирует",
  "content/partners-portal.ts": "B2B-прайс спонсорских пакетов из данных владельца — не цена для гостя, в админке её нет",
  "content/policies-legal.ts": "дословный текст оферты ред. № 3: доплаты «на дату введения редакции» и пример расчёта удержания из самого документа; актуальные цены оферта отсылает в Прейскурант на сайте, а совпадение доплат с прайсом проверяет stay-rules.test",
  "lib/ai-context.ts": "примеры форматирования чисел в правилах ответа",
  "lib/staff-ai.ts": "примеры форматирования чисел в правилах бота",
};

describe("цены не зашиты в текст", () => {
  it("новых захардкоженных цен не появилось", () => {
    const offenders: string[] = [];

    for (const file of sourceFiles()) {
      const rel = file.slice(SRC.length + 1).replace(/\\/g, "/");
      if (ALLOWED[rel]) continue;
      readFileSync(file, "utf8")
        .split(/\r?\n/)
        .forEach((line, i) => {
          if (/^\s*(\/\/|\*|\/\*)/.test(line)) return; // комментарии объясняют, а не отображаются
          if (/\d{2,3}[\s ]\d{3}(?:[\s ]\d{3})?\s*(?:сум|so'm|so‘m|UZS)/i.test(line)) {
            offenders.push(`${rel}:${i + 1}`);
          }
        });
    }

    expect(
      offenders,
      `цена вписана текстом и не изменится из админки:\n  ${offenders.join("\n  ")}`,
    ).toEqual([]);
  });
});

describe("правка цены доходит до каждой витрины", () => {
  const patched = resolvePricing({
    "pool.adult.weekday": 424_242,
    "topchan.rent.weekday": 313_131,
    "parking.flat": 121_212,
    // До 05.12.2026 здесь стоял депозит за домик — его отменила оферта ред. № 4
    // (п. 5.1.6). Сбор с иностранцев так же назван в обоих брифингах.
    "touristTax.nonResident": 98_765,
  });

  it("FAQ на главной — и он же уходит в Google как FAQPage", () => {
    const text = JSON.stringify(faqItems(patched));
    // Цена топчана в FAQ — только пока он работает (content/topchan-closure.ts).
    if (!topchanClosure.closed) expect(text).toContain(money(313_131));
    // Парковка названа в ответе «на день» — раньше там стояла цена бассейна.
    expect(text).toContain(money(121_212));
    // Цены бассейна в FAQ — только пока он работает; закрытый бассейн FAQ не
    // продаёт (content/pool-closure.ts).
    if (!poolClosure.closed) expect(text).toContain(money(424_242));
  });

  it("краткий брифинг ИИ", () => {
    const text = venueCore(patched);
    // Закрытый бассейн краткий брифинг не продаёт — цена остаётся в полном
    // (lookup_facts), см. тест ниже.
    if (!poolClosure.closed) expect(text).toContain(money(424_242));
    expect(text).toContain(money(98_765));
  });

  it("полный брифинг ИИ", () => {
    const text = venueFacts(patched);
    expect(text).toContain(money(424_242));
    expect(text).toContain(money(121_212));
    expect(text).toContain(money(98_765));
  });

  it("правила ответа консьержа", () => {
    // Парковка названа не только в знаниях, но и в правилах — если правило
    // отстанет, модель поверит правилу.
    expect(buildSystemPrompt("ru", patched)).toContain(money(121_212));
  });

  it("без правок всё как в коде", () => {
    expect(JSON.stringify(faqItems(resolvePricing()))).toBe(JSON.stringify(faqItems()));
    expect(venueCore(resolvePricing())).toBe(venueCore());
  });
});
