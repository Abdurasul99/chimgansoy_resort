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

const seen = vi.hoisted(() => ({
  bodies: [] as { messages: { role: string; content?: string }[] }[],
  reply: "",
  // Первый проход вызывает инструмент — как модель на «шале на 20 декабря».
  tool: null as null | { name: string; args: string },
  quote: {} as Record<string, unknown>,
}));

vi.mock("@/lib/ai-provider", async (orig) => {
  const real = await orig<typeof import("@/lib/ai-provider")>();
  return {
    ...real,
    askAi: vi.fn(async (_kind: string, body: { messages: { role: string; content?: string }[] }) => {
      seen.bodies.push(JSON.parse(JSON.stringify(body)));
      // Первый проход — в запросе ещё нет результата инструмента.
      const call = seen.tool && !body.messages.some((m) => m.role === "tool");
      const message = call
        ? { role: "assistant", content: "", tool_calls: [{ id: "t1", type: "function", function: seen.tool }] }
        : { role: "assistant", content: seen.reply };
      const data = { choices: [{ message, finish_reason: call ? "tool_calls" : "stop" }] };
      return { ok: true, res: new Response(JSON.stringify(data)), target: { label: "groq", url: "", key: "", model: "test" } };
    }),
  };
});

vi.mock("@/lib/stay-quote", async (orig) => {
  const real = await orig<typeof import("@/lib/stay-quote")>();
  return { ...real, quoteStay: vi.fn(async () => seen.quote) };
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

import { answerConcierge, dropRepeatGreeting, respectfulGreeting, restoreThousands, tidyReply } from "@/lib/concierge";
import { DISCLAIMER } from "@/lib/ai-context";

const ask = (q: string) => answerConcierge([{ role: "user", content: q }], "ru");
const facts = () =>
  seen.bodies[0].messages.find((m) => m.role === "system" && m.content?.startsWith("СПРАВКА К ВОПРОСУ ГОСТЯ"))?.content ?? "";

beforeEach(() => {
  seen.bodies = [];
  seen.reply = "Ответ 😊";
  seen.tool = null;
  seen.quote = {};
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

  it("«Сколько стоит тюбинг для троих детей?» — цена пакета, итог не считать, ребёнок в паре со взрослым", async () => {
    // Прод 09.12.2026: «100 000 сум за день», затем «2 пакета, итого 150 000», о паре со взрослым — ни слова.
    await ask("Сколько стоит тюбинг для троих детей 6, 8 и 10 лет?");
    expect(facts()).toMatch(/Цена — за ПАКЕТ спусков, одна всю неделю: 2 спуска — 50 000 сум, 4 спуска — 100 000 сум/);
    expect(facts()).toMatch(/Число пакетов на компанию НЕ называй[^\n]*итог не складывай/);
    expect(facts()).toMatch(/ТОЛЬКО в паре со взрослым; двое детей парой не катаются/);
    expect(facts()).toMatch(/Заявка: \/ru\/tubing$/);
    seen.bodies = [];
    await answerConcierge([{ role: "user", content: "Tyubing narxi qança?" }], "uz");
    expect(facts()).toMatch(/Заявка: \/uz\/tubing$/);
  });

  it("слова, похожие на еду, справку не тянут: «с супругой», «приеду», «рыбалка»; «кухня в шале» — удобства, не меню", async () => {
    for (const q of ["Мы с супругой хотим шале на 20 декабря", "Я приеду в среду", "Есть рыбалка рядом?"]) {
      seen.bodies = [];
      await ask(q);
      expect(facts(), q).toBe("");
    }
    seen.bodies = [];
    await ask("В шале есть кухня?");
    expect(facts()).toMatch(/^СПРАВКА К ВОПРОСУ ГОСТЯ[^\n]*\nУДОБСТВА В ДОМИКАХ/);
    expect(facts()).not.toMatch(/Сазанчик|Лагман/);
  });

  it("узбекский разговор, ответ модели по-русски — остаётся русским, в латиницу не переводится (прод 15.12.2026)", async () => {
    const history = [
      { role: "user" as const, content: "Ассаламу алейкум" },
      { role: "assistant" as const, content: "Vaalaykum assalom! Sizga qanday yordam bera olaman?" },
      { role: "user" as const, content: "Кашелёг" },
    ];
    seen.reply = "Здравствуйте! Вы потеряли или забыли кошелёк на территории курорта? Сообщите цвет и приметы кошелька — проверим среди найденных вещей.";
    const ru = await answerConcierge(history, "uz", { lang: "uz", uzScript: "latn" });
    expect(ru.ok && ru.reply).toMatch(/Вы потеряли или забыли кошелёк[\s\S]*цвет и приметы кошелька[\s\S]*найденных вещей/);
    // Узбекская кириллица от модели — по-прежнему латиницей (новый алфавит).
    seen.reply = "Сизга қандай ёрдам бера оламан?";
    const uz = await answerConcierge(history, "uz", { lang: "uz", uzScript: "latn" });
    expect(uz.ok && uz.reply).toMatch(/^Sizga qanday yordam bera olaman\?/);
  });

  it("«Uyçada oşxona bormi?» — удобства с сайта: в глэмпинге кухни нет, в шале плита электрическая", async () => {
    // Прод 09.12.2026: «маленькая кухня с газовой плитой» в глэмпинге и юрте, «газовая плита» в шале.
    await answerConcierge([{ role: "user", content: "Wifi bormi? Uyçada oşxona bormi?" }], "uz");
    expect(facts()).toMatch(/- Глэмпинг A-frame: [^\n]*Wi-Fi[^\n]*\. Кухни и плиты в списке нет — не обещай\./);
    expect(facts()).toMatch(/- Шале: [^\n]*Электрическая плита/);
    expect(facts()).not.toMatch(/газов/i);
    expect(facts()).toMatch(/Ванн нет нигде/);
  });
});

describe("строка «Для полного уточнения можете позвонить…» — только про цены и бронь", () => {
  const withDisclaimer = "Завтрак включён 😊\n\nДля полного уточнения можете позвонить на номер [+998 70 176 00 11](tel:+998701760011)";

  it("«Завтрак включён?» — без оговорки", async () => {
    seen.reply = withDisclaimer;
    const out = await ask("Завтрак включён?");
    expect(out.ok && out.reply).toBe("Завтрак включён 😊");
  });

  it("«Сколько стоит шале?» — оговорка остаётся", async () => {
    seen.reply = withDisclaimer;
    const out = await ask("Сколько стоит шале?");
    expect(out.ok && out.reply).toContain(DISCLAIMER.ru);
  });

  it("«Завтрак включён в стоимость?» и «Kechki ovqat narxga kiradimi?» — про питание, не про цену: без оговорки", async () => {
    seen.reply = withDisclaimer;
    const out = await ask("Завтрак включён в стоимость? А обед и ужин?");
    expect(out.ok && out.reply).toBe("Завтрак включён 😊");
    seen.reply = "Faqat nonuşta 😊\n\nMen xato qilişim mumkin — aniq ma’lumotni administrator tasdiqlaydi";
    const uz = await answerConcierge([{ role: "user", content: "Kechki ovqat narxga kiradimi?" }], "uz");
    expect(uz.ok && uz.reply).toBe("Faqat nonuşta 😊");
  });

  it("оговорка в кавычках и своими словами — заменяется сайтовой", async () => {
    seen.reply = "Шале — 3 400 000 сум.\n\n«Я могу ошибаться — администратор подтвердит точные детали: +998 70 176 00 11».";
    const out = await ask("Сколько стоит шале?");
    expect(out.ok && out.reply).toBe(`Шале — 3 400 000 сум.\n\n${DISCLAIMER.ru}`);
  });
});

describe("на «вы» и с уважением (владелец, 08.12.2026)", () => {
  it("«Привет!», «Salom!», «Hi there!» в начале ответа — уважительное приветствие", async () => {
    expect(respectfulGreeting("Привет! Чем могу помочь?")).toBe("Здравствуйте! Чем могу помочь?");
    expect(respectfulGreeting("Привет, Азиз 😊")).toBe("Здравствуйте, Азиз 😊");
    expect(respectfulGreeting("Salom! Qanday yordam bera olaman?")).toBe("Assalomu alaykum! Qanday yordam bera olaman?");
    expect(respectfulGreeting("Salom aleykum!")).toBe("Assalomu alaykum!");
    expect(respectfulGreeting("Hi there! How can I help?")).toBe("Hello! How can I help?");
    expect(respectfulGreeting("Hey, sure.")).toBe("Hello, sure.");
    // «Приветствую», «Хайкинг» и «привет» не в начале — не трогаем.
    for (const ok of ["Приветствую вас!", "Хайкинг рядом есть.", "Передаём привет!"]) expect(respectfulGreeting(ok)).toBe(ok);
  });

  it("второй раз за разговор не здоровается, если гость не здоровался (живая проверка 09.12.2026)", async () => {
    expect(dropRepeatGreeting("Здравствуйте! 😊 Да, на субботу есть шале.", "а на субботу?")).toBe("Да, на субботу есть шале.");
    expect(dropRepeatGreeting("Здравствуйте, Азиз!\n\nДа, есть.", "а цена?")).toBe("Да, есть.");
    expect(dropRepeatGreeting("Assalomu alaykum! Ha, bor.", "ertaga joy bormi?")).toBe("Ha, bor.");
    expect(dropRepeatGreeting("Hello! Yes, we do.", "a chalet?")).toBe("Yes, we do.");
    // Гость поздоровался — отвечаем тем же; от ответа без приветствия ничего не остаётся — не трогаем.
    expect(dropRepeatGreeting("Добрый день! Шале свободно.", "Добрый день, шале есть?")).toBe("Добрый день! Шале свободно.");
    expect(dropRepeatGreeting("Здравствуйте!", "ок")).toBe("Здравствуйте!");

    seen.reply = "Здравствуйте! 😊 Да, свободно.";
    const first = await ask("Шале есть?");
    expect(first.ok && first.reply).toBe("Здравствуйте! 😊 Да, свободно.");
    const again = await answerConcierge(
      [
        { role: "user", content: "Шале есть?" },
        { role: "assistant", content: "Да, свободно." },
        { role: "user", content: "А глэмпинг?" },
      ],
      "ru",
    );
    expect(again.ok && again.reply).toBe("Да, свободно.");
    const greeted = await answerConcierge([{ role: "user", content: "Шале есть?" }], "ru", { greeted: true });
    expect(greeted.ok && greeted.reply).toBe("Да, свободно.");
  });

  it("«на страницу [страница бронирования]» — «на [страницу бронирования]»", async () => {
    seen.reply = "Забронировать можно, перейдя на страницу [страница бронирования](/ru/bron) 😊";
    const out = await ask("Как забронировать?");
    expect(out.ok && out.reply).toBe("Забронировать можно, перейдя на [страницу бронирования](/ru/bron) 😊");
  });

  it("сквозь консьержа: ответ модели «Привет!» гость видит как «Здравствуйте!»", async () => {
    seen.reply = "Привет! Чем могу помочь?";
    const out = await ask("Здравствуйте");
    expect(out.ok && out.reply).toBe("Здравствуйте! Чем могу помочь?");
  });
});

describe("сначала ответ, потом правила оплаты", () => {
  const boiler = "Бронь действительна только после оплаты — предоплата 50 % в срок от 1 до 24 часов.  ";

  it("«Можно на Новый год? Сколько стоит?» — строка про оплату уходит вниз, перед оговоркой", async () => {
    seen.reply = `${boiler}\nНовогодний пакет — 2 ночи, шале — 28 000 000 сум.\n\nЯ могу ошибаться — точную информацию подтвердит администратор`;
    const out = await ask("Можно на Новый год приехать? Сколько стоит?");
    expect(out.ok && out.reply).toBe(
      `Новогодний пакет — 2 ночи, шале — 28 000 000 сум.\n\n${boiler.trim()}\n\n${DISCLAIMER.ru}`,
    );
  });

  it("вопрос про отмену или оплату — строка остаётся первой", async () => {
    seen.reply = `${boiler}\nОтмена за 5 суток — возврат.`;
    const out = await ask("Как отменить бронь и вернуть предоплату?");
    expect(out.ok && out.reply).toMatch(/^Бронь действительна только после оплаты/);
  });
});

describe("вопрос о детях после шахматки — всегда (владелец, 08.12.2026)", () => {
  const priced = "Шале на 20.12 свободно — 3 400 000 сум за ночь.\n\nЯ могу ошибаться — точную информацию подтвердит администратор";

  beforeEach(() => {
    seen.tool = { name: "check_availability", args: JSON.stringify({ checkin: "2026-12-20", adults: 2 }) };
    seen.quote = { ok: true, children_rules: "спроси про детей" };
  });

  it("«Хотим шале на 20 декабря» — модель не спросила: строка с ценами детей перед оговоркой", async () => {
    seen.reply = priced;
    const out = await ask("Хотим шале на 20 декабря");
    expect(out.ok && out.reply).toMatch(
      /^Шале на 20\.12 свободно[^\n]*\n\n👶 С вами будут дети\? Подскажите, сколько им лет, — посчитаю точно\. Малышам до 4 лет — бесплатно, детям 5–11 лет — тоже бесплатно, если вы укладываетесь в стандарт домика \(в шале 4 места, в глэмпинге и юрте — 2\), а сверх него — [\d ]+ сум за ночь; с 12 лет — как взрослый\.\n\nДля полного уточнения можете позвонить на номер/,
    );
  });

  it("по-узбекски — по-узбекски, новыми буквами; «şale (shale)» без повтора, «sum» — «söm»", async () => {
    seen.reply = "20-dekabrga şale (shale) bor — 3 400 000 sum.";
    const out = await answerConcierge([{ role: "user", content: "Assalomu alaykum, 20-dekabrga şale bormi?" }], "ru");
    expect(out.ok && out.reply).toMatch(/^20-dekabrga şale bor — 3 400 000 söm\.\n\n👶 Siz bilan bolalar ham böladimi\? Yoşini ayting — aniq hisoblab beraman\. 4 yoşgaça kiçkintoylar — bepul,/);
  });

  it("новогодние даты — детские цены пакета", async () => {
    seen.quote = { ok: true, children_rules: "спроси", new_year: "пакет" };
    seen.reply = "На Новый год — только пакет.";
    const out = await ask("Шале на 31 декабря");
    // Доплата пакета — только за гостя сверх 2 (глэмпинг, юрта) или 4 (шале):
    // ребёнок с одним взрослым в глэмпинге в цену пакета входит (аудит 09.12.2026).
    expect(out.ok && out.reply).toMatch(
      /👶 С вами будут дети\? [^\n]*Новогодний пакет рассчитан на 2 гостей в глэмпинге и юрте и на 4 в шале; за каждого гостя сверх этого, за весь пакет: малыши до 4 лет — бесплатно, дети 5–11 лет — 2 500 000 сум, с 12 лет — 4 000 000 сум\./,
    );
  });

  it("модель спросила, но цен детей не назвала — только цены; назвала, но не спросила — только вопрос", async () => {
    seen.reply = "Шале свободно. Сколько лет детям?";
    const asked = await ask("Хотим шале на 20 декабря");
    expect(asked.ok && asked.reply).toMatch(/^Шале свободно\. Сколько лет детям\?\n👶 Для детей: малышам до 4 лет — бесплатно,/);

    // Как новогодний ответ на проде 08.12.2026: цены детей списком, вопроса нет.
    seen.reply = "Пакет — 28 000 000 сум.\nДополнительный гость в пакете:\n• 5‑11 лет — 2 500 000 сум\n• до 4 лет — бесплатно";
    const priced2 = await ask("Хотим шале на 20 декабря");
    expect(priced2.ok && priced2.reply).toMatch(/\n\n👶 С вами будут дети\? Подскажите, сколько им лет, — посчитаю точно\.$/);

    seen.reply = "Шале свободно. Будут ли дети? До 4 лет — бесплатно, детям 5–11 лет — бесплатно в пределах 4 мест.";
    const both = await ask("Хотим шале на 20 декабря");
    expect(both.ok && both.reply).not.toMatch(/👶/);
  });

  it("«для уточнения детей (возраст) перейдите на страницу брони» — не вопрос: полная строка", async () => {
    seen.reply = "Шале свободно — 3 400 000 сум.\nДля уточнения количества взрослых и детей (возраст) перейдите на страницу бронирования.";
    const out = await ask("Хотим шале на 20 декабря");
    expect(out.ok && out.reply).toMatch(/👶 С вами будут дети\? Подскажите, сколько им лет, — посчитаю точно\. Малышам до 4 лет/);
  });

  it("гость сказал «без детей» или дети уже учтены — строку не добавляем", async () => {
    seen.reply = priced;
    const noKids = await ask("Нас двое, без детей, шале на 20 декабря");
    expect(noKids.ok && noKids.reply).not.toMatch(/👶/);

    seen.quote = { ok: true, guests: "2 взр., дети: 6 лет" };
    const counted = await ask("Шале на 20 декабря, 2 взрослых и ребёнок");
    expect(counted.ok && counted.reply).not.toMatch(/👶/);
  });

  it("гость сказал, кто едет, — «2 взрослых и всё»: ни строки от кода, ни правила «спроси про детей» модели (владелец, 10.12.2026)", async () => {
    const toolResult = () => seen.bodies.at(-1)!.messages.find((m) => m.role === "tool")?.content ?? "";
    seen.reply = priced;
    // Прод 10.12.2026: юрта на завтра → «2 взрослых и всё» → под ценой снова «Будут ли с вами дети?».
    const dialog = await answerConcierge(
      [
        { role: "user", content: "нужно оформить бронь на юрту на завтра" },
        { role: "assistant", content: "Юрта свободна. Сколько вас будет?" },
        { role: "user", content: "2 взрослых и всё" },
      ],
      "ru",
    );
    expect(dialog.ok && dialog.reply).not.toMatch(/👶/);
    expect(toolResult()).not.toMatch(/children_rules/);

    for (const [q, lang] of [
      ["Сколько стоит шале на 20-21 декабря на двоих?", "ru"],
      ["Нас трое взрослых, шале на 20 декабря", "ru"],
      ["20-dekabrga şale, 2 katta, boşqa hech kim", "uz"],
      ["Chalet for 20 December, just 2 adults", "en"],
    ] as const) {
      seen.quote = { ok: true, children_rules: "спроси про детей" };
      const out = await answerConcierge([{ role: "user", content: q }], lang);
      expect(out.ok && out.reply, q).not.toMatch(/👶/);
      expect(toolResult(), q).not.toMatch(/children_rules/);
    }
  });

  it("«2 взрослых и 2 детей» без возраста — правило модели остаётся: нужен возраст", async () => {
    seen.reply = priced;
    await ask("Шале на 20 декабря, 2 взрослых и 2 детей");
    expect(seen.bodies.at(-1)!.messages.find((m) => m.role === "tool")?.content).toMatch(/children_rules/);
  });

  it("«please let us know their ages» — модель уже спросила о детях, второго вопроса нет", async () => {
    seen.reply =
      "The chalet is free — 3 400 000 UZS.\n\nIf you are traveling with children, please let us know their ages: children aged 0–4 stay free; 5–11 — 400 000 UZS per night for an extra bed.";
    const out = await answerConcierge([{ role: "user", content: "I want to book the chalet for 20 December" }], "en");
    expect(out.ok && out.reply).not.toMatch(/👶/);
  });

  it("«Если планируете детей, уточните их возраст» — это вопрос: второго не добавляем, только цены", async () => {
    // Прод 08.12.2026 («номера на завтра»): вопрос о детях шёл дважды.
    seen.reply = `Шале свободно — 3 400 000 сум.\n\nЕсли планируете детей, уточните их возраст — посчитаю точно.  \n\nЗабронировать можно на [странице бронирования](/ru/bron).\n\n${DISCLAIMER.ru}`;
    const out = await ask("Мне нужны номера на завтра");
    expect(out.ok && out.reply).not.toMatch(/С вами будут дети\?/);
    // Цены — сразу под вопросом модели, а не отдельным абзацем в конце.
    expect(out.ok && out.reply).toMatch(
      /\n\nЕсли планируете детей, уточните их возраст — посчитаю точно\.\n👶 Для детей: малышам до 4 лет — бесплатно,[^\n]+\n\nЗабронировать можно/,
    );
  });

  it("справка к вопросу и шахматка не влезают во второй проход — справка режется до правила, ответ есть", async () => {
    // Прод 08.12.2026: «шале на 19–20 декабря? завтрак включён? можно с собакой?» — 413 и 502.
    const big = Array.from({ length: 300 }, (_, i) => `ш${i}`).join(" ");
    seen.quote = { ok: true, rooms: [{ room: "Шале", about: big.repeat(12) }] };
    seen.reply = "Шале свободно, завтрак входит 😊";
    const out = await ask("Сколько стоит шале на 19-20 декабря? Завтрак включён?");
    expect(out.ok).toBe(true);
    const second = seen.bodies.at(-1)!.messages.find((m) => m.content?.startsWith("СПРАВКА К ВОПРОСУ ГОСТЯ"))?.content ?? "";
    expect(second).toMatch(/\nВ проживание входит ТОЛЬКО завтрак/);
    expect(second.length).toBeLessThan(facts().length);
  });

  it("«уточнить детали?» — не вопрос о детях", async () => {
    seen.reply = "Шале свободно. Хотите уточнить детали?";
    const out = await ask("Хотим шале на 20 декабря");
    expect(out.ok && out.reply).toMatch(/👶 С вами будут дети\?/);
  });
});

describe("ссылки и даты — как у человека (прод, 08.12.2026)", () => {
  it("строка из одной ссылки на бронь — фразой; «Google Карты: [Google Карты]» — без повтора", () => {
    expect(tidyReply("Глэмпинг свободен.\n\n[Бронирование](/ru/bron)  \n[Контакты](/ru/contact)", "ru")).toBe(
      "Глэмпинг свободен.\n\nЗабронировать можно на [странице бронирования](/ru/bron).\n[Контакты](/ru/contact)",
    );
    expect(tidyReply("Ertaga bor.\n[onlayn bron qiliş](/uz/bron)", "uz")).toBe("Ertaga bor.\nBron qilişingiz mumkin: [onlayn bron qiliş](/uz/bron).");
    expect(tidyReply("• Google Карты: [Google Карты](https://maps.google.com/x)\n• Яндекс Карты: [Яндекс Карты](https://yandex.uz/maps/x)", "ru")).toBe(
      "• [Google Карты](https://maps.google.com/x)\n• [Яндекс Карты](https://yandex.uz/maps/x)",
    );
    // Ссылка внутри фразы — не трогаем.
    const inline = "Забронировать можно на [странице бронирования](/ru/bron) 😊";
    expect(tidyReply(inline, "ru")).toBe(inline);
  });

  it("по-английски «sum» — «UZS»", () => {
    expect(tidyReply("Total for 2 nights: **7 100 000 sum** (pre-payment 3 550 000 sum).", "en")).toBe(
      "Total for 2 nights: **7 100 000 UZS** (pre-payment 3 550 000 UZS).",
    );
    // Модель ставит неразрывные пробелы (прод, 08.12.2026) — их тоже.
    expect(tidyReply("**4\u202f000\u202f000\u00a0sum**", "en")).toBe("**4\u202f000\u202f000\u00a0UZS**");
  });

  it("«[Позвонить](+998 70 176 00 11)» — рабочая ссылка tel:", () => {
    expect(tidyReply("Свяжитесь с нами:\n[Позвонить](+998 70 176 00 11)", "ru")).toBe("Свяжитесь с нами:\n[+998 70 176 00 11](tel:+998701760011)");
    // Обычные ссылки не трогаем.
    const ok = "[+998 70 176 00 11](tel:+998701760011) и [карта](https://yandex.uz/maps/?pt=69.99,41.51)";
    expect(tidyReply(ok, "ru")).toBe(ok);
  });

  it("«chalet (shale)» по-английски и «шале (shale)» по-русски — без узбекского термина в скобках", () => {
    expect(tidyReply("Yes, we have a chalet (shale) available.", "en")).toBe("Yes, we have a chalet available.");
    expect(tidyReply("Шале (şale) свободно.", "ru")).toBe("Шале свободно.");
    // По-узбекски не трогаем.
    expect(tidyReply("Şale (shale) bor.", "uz")).toBe("Şale (shale) bor.");
  });

  it("«а на выходные?» — в запросе календарь с днями недели; «на 15 декабря» — без него", async () => {
    const calendar = () => seen.bodies[0].messages.find((m) => m.role === "system" && m.content?.startsWith("КАЛЕНДАРЬ"))?.content ?? "";
    await ask("А на выходные есть шале?");
    expect(calendar()).toMatch(/Ближайшие выходные — заезд сб \d\d\.\d\d/);
    seen.bodies = [];
    await ask("Шале на 15 декабря есть?");
    expect(calendar()).toBe("");
  });
});

describe("суммы без тысяч — код возвращает нули (прод, 08.12.2026)", () => {
  const before = "• Глэмпинг A-frame — 1 700 000 сум\n• Юрта — 1 900 000 сум\n• Шале — 3 400 000 сум";

  it("«Юрта — 1 900 сум» после ответа с «1 900 000 сум» — 1 900 000", () => {
    const reply = "• Глэмпинг A-frame – 1 700 000 сум за ночь\n• Юрта – 1 900 сум за ночь\n• Шале – 3 400 сум за ночь";
    expect(restoreThousands(reply, [before])).toBe(
      "• Глэмпинг A-frame – 1 700 000 сум за ночь\n• Юрта – 1 900 000 сум за ночь\n• Шале – 3 400 000 сум за ночь",
    );
    expect(restoreThousands("Şale — 3 400 söm", [before])).toBe("Şale — 3 400 000 söm");
    expect(restoreThousands("Chalet — 3400 UZS", [before])).toBe("Chalet — 3 400 000 UZS");
  });

  it("настоящие небольшие суммы не трогает", () => {
    const ctx = [before, "ТЮБИНГ: пакеты 2 спуска — 50 000 сум; сбор 61 800 сум; Лагман — 45 000 сум"];
    for (const ok of ["Пакет 2 спуска — 50 000 сум", "Лагман — 45 000 сум", "Сбор — 61 800 сум", "Чай — 8 000 сум"]) {
      expect(restoreThousands(ok, ctx)).toBe(ok);
    }
    // Числа без валюты — не цены.
    expect(restoreThousands("Шале 1 900 м над морем", [before])).toBe("Шале 1 900 м над морем");
  });
});
