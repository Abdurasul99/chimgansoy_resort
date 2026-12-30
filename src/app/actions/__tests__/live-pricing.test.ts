/**
 * The link nobody sees: does the SERVER charge what the form showed?
 *
 * The operator asked it plainly — "если поменять цену определённой услуги, то
 * на форме заявок поменяется?" The form is the easy half, and it is already
 * covered. The dangerous half is here: the action recomputes the total from
 * scratch, because a total posted by a browser is a suggestion. If it read the
 * build's constants while the form read the operator's edit, a guest would be
 * quoted one number and the administrator would receive another — and nobody
 * would notice until somebody argued about a bill.
 *
 * The overrides store is mocked, so no Blob and no network: this asserts the
 * wiring, not Vercel.
 */
import { describe, expect, it, vi, beforeEach } from "vitest";
import { EMPTY } from "@/lib/site-overrides";

/**
 * Бассейн закрыт оператором 27.08.2026, и серверное действие отказывает
 * раньше расчёта. Здесь проверяется сам расчёт — он понадобится в день, когда
 * бассейн откроют, — поэтому флаг подменён на «открыт». Отдельный тест ниже
 * следит за тем, что закрытие действительно закрывает.
 */
vi.mock("@/content/pool-closure", () => ({
  poolClosure: {
    closed: false,
    since: "27.08.2026",
    title: { ru: "", uz: "", en: "" },
    text: { ru: "", uz: "", en: "" },
    alternative: { ru: "", uz: "", en: "" },
    formError: { ru: "закрыт", uz: "yopiq", en: "closed" },
  },
}));

/** Топчаны закрыты 12.10.2026 — расчёт их цены проверяется на день, когда их откроют. */
vi.mock("@/content/topchan-closure", () => ({
  topchanClosure: {
    closed: false,
    since: "12.10.2026",
    title: { ru: "", uz: "", en: "" },
    text: { ru: "", uz: "", en: "" },
    formError: { ru: "закрыты", uz: "yopiq", en: "closed" },
  },
  openInstead: { ru: "", uz: "", en: "" },
}));

const { readOverrides, deliverRequest } = vi.hoisted(() => ({
  readOverrides: vi.fn(),
  deliverRequest: vi.fn(async (opts: unknown) => {
    void opts;
    return { telegramOk: true, emailOk: true };
  }),
}));

vi.mock("@/lib/site-overrides", async (orig) => ({
  ...(await orig<typeof import("@/lib/site-overrides")>()),
  readOverrides,
}));

// The dispatcher is where the computed total ends up, so it is the probe.
vi.mock("@/lib/request-delivery", async (orig) => {
  const real = await orig<Record<string, unknown>>();
  return { ...real, deliverRequest };
});

import { submitTopchanRequest } from "@/app/actions/topchan";
import { submitPoolRequest } from "@/app/actions/pool";
import { submitTubingRequest } from "@/app/actions/tubing";
import { topchanPricing, poolPricing, poolFacts, tubingPricing } from "@/content/pricing";

/** A date that is always in the future and always a Monday — weekday band. */
function nextMonday(): string {
  const d = new Date(Date.now() + 5 * 3600_000);
  d.setUTCDate(d.getUTCDate() + ((8 - d.getUTCDay()) % 7 || 7));
  return d.toISOString().slice(0, 10);
}

function form(fields: Record<string, string>, includeLegalConsents = true): FormData {
  const fd = new FormData();
  if (includeLegalConsents) {
    fd.set("offerConsent", "on");
    fd.set("privacyConsent", "on");
    // Правила бассейна — своё согласие, как и правила горки у тюбинга.
    fd.set("poolRulesConsent", "on");
    // Правила активностей: топчан, багги, «Снежок», санки.
    fd.set("activityRulesConsent", "on");
  }
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  return fd;
}

/** The total the administrator was told, parsed back out of the message. */
function sentTotal(): number {
  const call = deliverRequest.mock.calls.at(-1)?.[0] as { record?: { total?: number } } | undefined;
  return call?.record?.total ?? -1;
}

beforeEach(() => {
  deliverRequest.mockClear();
  readOverrides.mockResolvedValue(EMPTY);
});

describe("серверная проверка обязательных юридических согласий", () => {
  const base = {
    locale: "en",
    name: "Alex",
    phone: "+998901234567",
    date: nextMonday(),
  };

  it("топчан: отклоняет заявку без согласия с публичной офертой", async () => {
    const result = await submitTopchanRequest(form({ ...base, guests: "2", privacyConsent: "on", activityRulesConsent: "on" }, false));

    expect(result).toEqual({ ok: false, error: expect.stringMatching(/public offer/i) });
    expect(deliverRequest).not.toHaveBeenCalled();
  });

  it("бассейн: отклоняет заявку без согласия на обработку персональных данных", async () => {
    const result = await submitPoolRequest(
      form({ ...base, guests: "2", kids: "0", toddlers: "0", offerConsent: "on", poolRulesConsent: "on" }, false),
    );

    expect(result).toEqual({ ok: false, error: expect.stringMatching(/personal data/i) });
    expect(deliverRequest).not.toHaveBeenCalled();
  });

  it("бассейн: отклоняет заявку без согласия с правилами бассейна", async () => {
    // Оператор потребовал отдельную галочку под правилами воды: запрет своей
    // еды и купальный костюм — это то, из-за чего гостя разворачивают на месте,
    // и «я не читал» тут дороже, чем непринятая оферта.
    const result = await submitPoolRequest(
      form({ ...base, guests: "2", kids: "0", toddlers: "0", offerConsent: "on", privacyConsent: "on" }, false),
    );

    expect(result).toEqual({ ok: false, error: expect.stringMatching(/Pool Rules|правил/i) });
    expect(deliverRequest).not.toHaveBeenCalled();
  });

  it("тюбинг: проверяет правила, оферту и персональные данные независимо", async () => {
    const result = await submitTubingRequest(
      form(
        {
          ...base,
          guests: "2",
          pack0: "1",
          consent: "on",
          rulesConsent: "on",
          offerConsent: "on",
        },
        false,
      ),
    );

    expect(result).toEqual({ ok: false, error: expect.stringMatching(/personal data/i) });
    expect(deliverRequest).not.toHaveBeenCalled();
  });
});

describe("топчан: сервер считает по цене из админки", () => {
  const base = { locale: "ru", name: "Тест", phone: "+998901234567", guests: "4" };

  it("без правок — по цене из кода", async () => {
    await submitTopchanRequest(form({ ...base, date: nextMonday() }));
    expect(sentTotal()).toBe(topchanPricing.rent.weekday);
  });

  it("оператор поднял цену — сервер считает по новой", async () => {
    readOverrides.mockResolvedValue({ ...EMPTY, prices: { "topchan.rent": 777_000 } });
    await submitTopchanRequest(form({ ...base, date: nextMonday() }));
    expect(sentTotal()).toBe(777_000);
  });

  it("четверо гостей — это один топчан, а не четыре билета", async () => {
    // The single most expensive misunderstanding on this form: the topchan is
    // priced per platform, up to eight guests.
    readOverrides.mockResolvedValue({ ...EMPTY, prices: { "topchan.rent": 100_000 } });
    await submitTopchanRequest(form({ ...base, guests: "4", date: nextMonday() }));
    expect(sentTotal()).toBe(100_000);
  });

  it("девять гостей — два топчана по новой цене", async () => {
    readOverrides.mockResolvedValue({ ...EMPTY, prices: { "topchan.rent": 100_000 } });
    await submitTopchanRequest(form({ ...base, guests: "9", date: nextMonday() }));
    expect(sentTotal()).toBe(200_000);
  });
});

describe("бассейн: сервер считает по цене из админки", () => {
  const base = { locale: "ru", name: "Тест", phone: "+998901234567" };

  it("без правок — по цене из кода", async () => {
    await submitPoolRequest(form({ ...base, date: nextMonday(), guests: "2", kids: "0", toddlers: "0" }));
    expect(sentTotal()).toBe(poolPricing.adult.weekday * 2);
  });

  it("оператор изменил взрослый билет — сервер считает по новому", async () => {
    readOverrides.mockResolvedValue({ ...EMPTY, prices: { "pool.adult.weekday": 111_000 } });
    await submitPoolRequest(form({ ...base, date: nextMonday(), guests: "3", kids: "0", toddlers: "0" }));
    expect(sentTotal()).toBe(333_000);
  });

  it("детский билет правится отдельно от взрослого", async () => {
    // guests — это ВЗРОСЛЫЕ, а не все гости: дети 5–15 и малыши считаются
    // отдельными полями. Легко прочитать наоборот — отсюда и этот тест.
    readOverrides.mockResolvedValue({ ...EMPTY, prices: { "pool.child.weekday": 7_000 } });
    await submitPoolRequest(form({ ...base, date: nextMonday(), guests: "3", kids: "2", toddlers: "0" }));
    expect(sentTotal()).toBe(poolPricing.adult.weekday * 3 + 14_000);
  });
});

describe("мусор в сторе не меняет счёт", () => {
  it("отрицательная цена игнорируется, считается кодовая", async () => {
    readOverrides.mockResolvedValue({ ...EMPTY, prices: { "topchan.rent": -1 } });
    await submitTopchanRequest(
      form({ locale: "ru", name: "Т", phone: "+998901234567", guests: "2", date: nextMonday() }),
    );
    expect(sentTotal()).toBe(topchanPricing.rent.weekday);
  });
});

describe("бунгало: сервер не даёт заказать больше, чем есть", () => {
  const base = { locale: "ru", name: "Тест", phone: "+998901234567", guests: "1", kids: "0", toddlers: "0" };

  it("считает количество каждого типа", async () => {
    await submitPoolRequest(
      form({ ...base, date: nextMonday(), bungalowSmall: "2", bungalowLarge: "1" }),
    );
    expect(sentTotal()).toBe(
      poolPricing.adult.weekday + 2 * poolPricing.extras.bungalow4 + poolPricing.extras.bungalow10,
    );
  });

  it("обрезает по наличию — 8 маленьких и 4 больших", async () => {
    // max у input снимается инспектором за две секунды, поэтому потолок
    // проверяется здесь: гость не должен получить счёт на сто бунгало.
    await submitPoolRequest(
      form({ ...base, date: nextMonday(), bungalowSmall: "99", bungalowLarge: "99" }),
    );
    expect(sentTotal()).toBe(
      poolPricing.adult.weekday +
        poolFacts.bungalows.small.count * poolPricing.extras.bungalow4 +
        poolFacts.bungalows.large.count * poolPricing.extras.bungalow10,
    );
  });

  it("отрицательное количество не уменьшает счёт", async () => {
    await submitPoolRequest(
      form({ ...base, date: nextMonday(), bungalowSmall: "-5", bungalowLarge: "-5" }),
    );
    expect(sentTotal()).toBe(poolPricing.adult.weekday);
  });

  it("цена бунгало из админки применяется к каждому", async () => {
    readOverrides.mockResolvedValue({ ...EMPTY, prices: { "pool.extra.bungalow4": 10_000 } });
    await submitPoolRequest(form({ ...base, date: nextMonday(), bungalowSmall: "3" }));
    expect(sentTotal()).toBe(poolPricing.adult.weekday + 30_000);
  });
});

/** Текст, который администратор читает в телеграме. */
function sentTelegram(): string {
  const call = deliverRequest.mock.calls.at(-1)?.[0] as { telegramHtml?: string } | undefined;
  return call?.telegramHtml ?? "";
}

describe("подписи в сообщении администратору", () => {
  const base = { locale: "ru", name: "Тест", phone: "+998901234567" };

  /**
   * Оператор увидел в заявке на топчан строку «(до 8 чел.)» и прочитал её как
   * бунгало — у которого вместимость 4. Вместимость топчана и правда 8, счёт
   * был верный, но подпись рядом с суммой сбивала с толку. Эти два теста
   * держат обе строки такими, чтобы их нельзя было спутать.
   */
  it("строка топчана не называет вместимость рядом с суммой", async () => {
    await submitTopchanRequest(form({ ...base, guests: "8", date: nextMonday() }));
    const html = sentTelegram();
    expect(html).toContain("Аренда топчана");
    expect(html, "вместимость рядом с ценой читается как характеристика бунгало")
      .not.toMatch(/Топчан \(до \d+ чел\.\)/);
  });

  it("строки бунгало называют СВОЮ вместимость: 4 и 10", async () => {
    await submitPoolRequest(
      form({ ...base, guests: "1", date: nextMonday(), bungalowSmall: "1", bungalowLarge: "1" }),
    );
    const html = sentTelegram();
    expect(html).toContain(`Бунгало ${poolFacts.bungalows.small.name} (до ${poolFacts.bungalows.small.capacity} чел.)`);
    expect(html).toContain(`Бунгало ${poolFacts.bungalows.large.name} (до ${poolFacts.bungalows.large.capacity} чел.)`);
    // Восьмёрка — это топчан, и в заявке на бассейн ей делать нечего.
    expect(html).not.toMatch(/Бунгало[^:]*до 8 чел/);
  });
});

describe("топчан: парковка НЕ попадает в счёт", () => {
  const base = { locale: "ru", name: "Тест", phone: "+998901234567", guests: "4" };

  it("парковка у топчана бесплатная — постер оператора", async () => {
    // Час она была платной строкой: «Парковка стандарт 50 000, добавить» плюс
    // «тут не исправлено» на скриншоте прайса читались как просьба включить её
    // в счёт. Постер сказал прямо: «Парковка: Бесплатная, но не
    // гарантированная». Даже если поле cars придёт из старой вкладки, счёт
    // меняться не должен.
    await submitTopchanRequest(form({ ...base, date: nextMonday(), cars: "3" }));
    expect(sentTotal()).toBe(topchanPricing.rent.weekday);
  });
});

describe("тюбинг: парковка оплачивается отдельно от заявки", () => {
  it("даже старое поле cars не добавляет парковку в сумму заявки", async () => {
    await submitTubingRequest(
      form({
        locale: "ru",
        name: "Тест",
        phone: "+998901234567",
        guests: "2",
        date: nextMonday(),
        pack0: "1",
        cars: "3",
        rulesConsent: "on",
      }),
    );

    expect(sentTotal()).toBe(tubingPricing.packages[0].price);
  });
});

describe("тюбинг: согласие с правилами и офертой", () => {
  const base = {
    locale: "ru",
    name: "Тест",
    phone: "+998901234567",
    guests: "2",
    date: nextMonday(),
    pack0: "1",
  };

  it("не принимает заявку без явного согласия", async () => {
    const result = await submitTubingRequest(form(base));

    expect(result.ok).toBe(false);
    expect(result).toMatchObject({ error: expect.stringMatching(/правил|оферт/i) });
    expect(deliverRequest).not.toHaveBeenCalled();
  });

  it("фиксирует согласие в сообщении и архивной записи", async () => {
    const result = await submitTubingRequest(form({ ...base, rulesConsent: "on" }));
    const sent = deliverRequest.mock.calls.at(-1)?.[0] as {
      telegramHtml?: string;
      emailHtml?: string;
      record?: { extras?: string[] };
    };

    expect(result).toEqual({ ok: true });
    expect(sent.telegramHtml).toMatch(/согласие.+правил.+оферт/i);
    // Правила горки — ред. № 4 (03.12.2026): спуск парами по оферте ред. № 3.
    expect(sent.telegramHtml).toMatch(/редакция № 4/i);
    expect(sent.telegramHtml).toContain("03.12.2026");
    expect(sent.telegramHtml).toMatch(/персональн/i);
    expect(sent.emailHtml).toMatch(/согласие.+правил.+оферт/i);
    expect(sent.emailHtml).toMatch(/персональн/i);
    expect(sent.record?.extras?.join("\n")).toMatch(/согласие.+правил.+оферт/i);
    expect(sent.record?.extras?.join("\n")).toMatch(/персональн/i);
    expect(sent.record?.extras?.join("\n")).toContain("03.12.2026");
  });
});

describe("бассейн закрыт — сервер не принимает заявку", () => {
  it("отказывает даже при полностью корректной форме", async () => {
    // Проверка в вёрстке снимается в инструментах разработчика, а форму можно
    // отправить из сохранённой копии страницы. Отказ должен стоять на сервере.
    vi.resetModules();
    vi.doMock("@/content/pool-closure", () => ({
      poolClosure: {
        closed: true,
        since: "27.08.2026",
        title: { ru: "", uz: "", en: "" },
        text: { ru: "", uz: "", en: "" },
        alternative: { ru: "", uz: "", en: "" },
        formError: {
          ru: "Бассейн временно не работает — заявки не принимаются.",
          uz: "Basseyn vaqtincha ishlamaydi.",
          en: "The pool is temporarily closed.",
        },
      },
    }));

    const { submitPoolRequest } = await import("@/app/actions/pool");
    const fd = new FormData();
    fd.set("locale", "ru");
    fd.set("name", "Гость");
    fd.set("phone", "+998 90 123 45 67");
    fd.set("date", "2026-09-10");
    fd.set("adults", "2");
    fd.set("offerConsent", "on");
    fd.set("privacyConsent", "on");
    fd.set("poolRulesConsent", "on");

    const result = await submitPoolRequest(fd);

    expect(result.ok).toBe(false);
    expect(result.ok === false && result.error).toMatch(/временно не работает/i);
    // И ничего не ушло оператору: заявки на закрытую услугу в телеграм не идут.
    expect(deliverRequest).not.toHaveBeenCalled();
  });
});

describe("топчаны закрыты — сервер не принимает заявку", () => {
  it("отказывает даже при полностью корректной форме", async () => {
    vi.resetModules();
    vi.doMock("@/content/topchan-closure", () => ({
      topchanClosure: {
        closed: true,
        since: "12.10.2026",
        title: { ru: "", uz: "", en: "" },
        text: { ru: "", uz: "", en: "" },
        formError: {
          ru: "Топчаны закрыты до нового сезона — заявки не принимаются.",
          uz: "Topchanlar yopiq.",
          en: "The topchans are closed.",
        },
      },
      openInstead: { ru: "", uz: "", en: "" },
    }));

    const { submitTopchanRequest: submitClosed } = await import("@/app/actions/topchan");
    const fd = new FormData();
    fd.set("locale", "ru");
    fd.set("name", "Гость");
    fd.set("phone", "+998 90 123 45 67");
    fd.set("date", "2026-10-20");
    fd.set("guests", "4");
    fd.set("offerConsent", "on");
    fd.set("privacyConsent", "on");

    const result = await submitClosed(fd);

    expect(result.ok).toBe(false);
    expect(result.ok === false && result.error).toMatch(/закрыты до нового сезона/i);
    expect(deliverRequest).not.toHaveBeenCalled();
  });
});
