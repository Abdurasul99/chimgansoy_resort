import { describe, expect, it } from "vitest";
import { buildSystemPrompt } from "@/lib/ai-context";
import { poolClosure } from "@/content/pool-closure";
import { topchanClosure } from "@/content/topchan-closure";
import type { AvailOption } from "@/lib/exely";

/**
 * Three faults the operator caught in one screenshot on 2026-08-05, asking the
 * live concierge about 20 August:
 *
 *   1. it answered with a raw Markdown pipe table, which the chat panel shows
 *      character for character;
 *   2. it stayed in English after the guest switched language;
 *   3. it promised "free cancellation up to 48 hours before check-in" on a
 *      prepayment the public offer makes non-refundable.
 *
 * (3) is the expensive one: it is a written commitment to a guest that
 * contradicts the contract they accept at booking.
 */

describe("concierge — the promise it must never make", () => {
  it("has no cancellation terms in the availability payload", () => {
    // A type-level assertion: the tool result is serialised straight into the
    // model's context, so any field here is something the model can quote.
    const option: AvailOption = { name: "Шале", price: 3_000_000 };
    expect(Object.keys(option).sort()).toEqual(["name", "price"]);

    // @ts-expect-error — Exely's rate plan exposes free_cancellation; it must
    // not travel with the price. See the note on AvailOption.
    const leaked: AvailOption = { name: "Шале", price: 3_000_000, freeCancellation: true };
    expect(leaked).toBeTruthy();
  });

  it("is told the engine is not the source of cancellation terms", () => {
    const prompt = buildSystemPrompt("ru");
    expect(prompt).toMatch(/инструмент бронирования НЕ является источником условий отмены/i);
    expect(prompt).toMatch(/free cancellation/i);
    expect(prompt).toMatch(/предоплата невозвратная/i);
  });

  it("лестница отмены — удержание от первой ночи, а не «50 % вернут»", () => {
    // Живая проверка 03.12.2026: по краткой записи «48 часов → 50%» консьерж
    // по-узбекски написал, что 50 % первой ночи «qaytariladi» (возвращается),
    // а их удерживают. Запись развёрнута, узбекская формулировка — с сайта.
    const prompt = buildSystemPrompt("uz");
    expect(prompt).not.toMatch(/48 часов → 50%/);
    // 03.12.2026: фразу в кавычках «Домик закрепляется…» модель вставляла
    // по-русски в узбекский и английский ответ.
    expect(prompt).not.toContain("«Домик закрепляется");
    expect(prompt).toMatch(/ПЕРВОЙ строкой \(на языке ответа, с заглавной буквы\)/);
    // Живая проверка 03.12.2026: «ночь с субботы на воскресенье, отменим за
    // 10 дней» → консьерж пересказал лестницу и пообещал полный возврат.
    expect(prompt).toMatch(/ИСКЛЮЧЕНИЕ ГЛАВНЕЕ ЛЕСТНИЦЫ: гость назвал бронь с субботы на воскресенье/);
    // 03.12.2026 по-узбекски: «qolgan 50 % qaytariladi» — при трёх ночах
    // возвращается куда больше половины.
    expect(prompt).toContain("вся прочая предоплата, а не «остальные 50%»");
    expect(prompt).toMatch(/удерживается не более 50% ПЕРВОЙ НОЧИ, остальное возвращается/);
    // Узбекская лестница — только узбекской странице: ключ Groq даёт 8000
    // токенов в минуту, лишние 150 на ru/en — это 413 и повтор.
    expect(buildSystemPrompt("ru")).not.toContain("birinchi kechaning tarif bo'yicha narxidan");
    expect(prompt).toContain("ushlab qolinadi");
    expect(prompt).toContain("birinchi kechaning tarif bo'yicha narxidan");
    // Тот же день, бронь на три ночи: «birinchi kechaning narxining 50 %
    // qaytariladi» и «hafta oxiri» вместо ночи с субботы на воскресенье.
    expect(prompt).toContain("«50 % qaytariladi» — ошибка");
    // 04.12.2026 на коротком рассуждении: «50 % ushlab qolinadi» без «ko'pi bilan» —
    // гость читает, что удержат ровно половину, а правило — «не более».
    expect(prompt).toContain("без «ko'pi bilan» — ошибка");
    expect(prompt).toContain("shanbadan yakshanbaga o'tar kecha");
    // «Bronni qanday bekor qilaman?» — лестница была, а КАК отменить — нет.
    expect(prompt).toContain("faqat yozma ravishda: Telegram @chimgandarbaza");
  });

  it("не обещает свободный топчан или место у бассейна по приезде", () => {
    // Модель не видит загрузку дня — у неё нет инструмента наличия для дневных
    // услуг, только цены. Без прямого запрета она отвечает «приезжайте, места
    // есть», потому что так звучит услужливее, и гость приезжает в выходной
    // на полный курорт.
    const prompt = buildSystemPrompt("ru");
    // Оба закрыты до сезона — консьерж о них знает только то, что они закрыты.
    if (poolClosure.closed && topchanClosure.closed) {
      expect(prompt).toContain("БАССЕЙН ЗАКРЫТ ДО ЛЕТНЕГО СЕЗОНА");
      expect(prompt).toContain("ТОПЧАНЫ И ПИКНИК-ЗОНА ЗАКРЫТЫ ДО НОВОГО СЕЗОНА");
      return;
    }
    expect(prompt).toMatch(/НАЛИЧИЕ МЕСТ/);
    expect(prompt).toMatch(/приезжайте, места есть/i);
    expect(prompt).toMatch(/НЕ ГАРАНТИРОВАН/);
  });
});

describe("concierge — размер подсказки", () => {
  it("укладывается в минутную квоту Groq", () => {
    // Ключ Groq даёт 8 000 токенов в минуту на всё сразу: эта подсказка,
    // описание инструментов, история, результат инструмента и бюджет ответа
    // (900). 03.12.2026 подсказка доросла до 20 500 знаков (~6 700 токенов
    // o200k), и узбекский консьерж отвечал «Javob berib bo'lmadi»: 413, повтор
    // без истории, затем 429. 18 000 знаков — около 5 900 токенов.
    // Не влезает — ужимать правила или уносить подробности в lookup_facts,
    // а не поднимать порог. Летом, когда откроют бассейн и топчан, их строки
    // вернутся в подсказку (venueCore) — этот тест скажет, хватает ли места.
    for (const locale of ["ru", "uz", "en"] as const) {
      expect(buildSystemPrompt(locale).length, locale).toBeLessThan(18_000);
    }
  });
});

describe("concierge — formatting", () => {
  const prompt = buildSystemPrompt("ru");

  it("forbids the markup the chat panel cannot render", () => {
    expect(prompt).toMatch(/ЗАПРЕЩЕНЫ: таблицы Markdown/);
    // Links are the one thing the panel does render, so they must stay allowed.
    expect(prompt).toMatch(/Единственная разрешённая разметка — ссылки/);
  });
});

describe("concierge — language", () => {
  for (const locale of ["ru", "uz", "en"] as const) {
    it(`${locale}: says the language is decided per message, not per conversation`, () => {
      const prompt = buildSystemPrompt(locale);
      expect(prompt).toMatch(/Язык определяется ЗАНОВО для КАЖДОГО ответа/);
      expect(prompt).toMatch(/предыдущие пять реплик были на английском/);
    });
  }
});
