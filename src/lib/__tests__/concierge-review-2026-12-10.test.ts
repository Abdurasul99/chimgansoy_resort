import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildSystemPrompt } from "@/lib/ai-context";
import { paymentInfo } from "@/lib/assistant-booking";
import { faqItems } from "@/content/faq";
import { legalPolicies } from "@/content/policies-legal";
import { isHolidayNight, parkingPricing, touristTax } from "@/content/pricing";
import { resolvePricing } from "@/lib/pricing-resolve";
import { refundHint } from "@/lib/refund-hint";
import { cancelTermsLine, earlyPercent, type BookingMeta } from "@/lib/stay-quote";
import { quickFacts, venueCore, venueFacts } from "@/lib/venue-facts";
import { venueTopic } from "@/lib/venue-topics";

/**
 * Сверка онлайн-консьержа с «рабочим контекстом» — Роман, 10.12.2026
 * («Онлайн-консьерж Telegram — исправления по сверке 10.12.2026»), и
 * Публичная оферта ред. № 5 от 10.12.2026. Каждый пункт ТЗ — отдельной проверкой.
 * С 18.12.2026 (Политика возврата ред. № 2, оферта ред. № 6) два решения той
 * сверки сняты: «при онлайн-оплате 100 % удерживается только 50 %» и «разницу
 * при переносе на более дешёвые даты можно потратить на услуги» — проверки
 * ниже переписаны под новую редакцию.
 */

const live = resolvePricing();

describe("критичные исправления (раздел 1)", () => {
  it("п. 1: туристский сбор — 44 000 с иностранца за ночь, дети до 16 лет освобождены", () => {
    expect(touristTax.nonResident).toBe(44_000);
    for (const text of [venueCore(), venueFacts()]) {
      expect(text).toMatch(/44 000 сум за ночь с человека/);
      expect(text).not.toMatch(/61 800/);
      expect(text).toMatch(/до 16 лет/i);
    }
  });

  it("п. 3: раннее бронирование — −10 % за 15–30 дней, −15 % дальше, до 31.03.2027", () => {
    expect(earlyPercent("2026-12-26", "2026-12-11")).toBe(10); // 15 дней
    expect(earlyPercent("2027-01-10", "2026-12-11")).toBe(10); // 30 дней
    expect(earlyPercent("2027-01-11", "2026-12-11")).toBe(15); // 31 день
    expect(earlyPercent("2026-12-25", "2026-12-11")).toBe(0); // 14 дней
    expect(earlyPercent("2027-04-20", "2026-12-11")).toBe(0); // после прайса до 31.03.2027
  });

  it("п. 4: праздничный период 31.12–10.01 — без возврата и переноса, скидок нет", () => {
    for (const d of ["2026-12-31", "2027-01-01", "2027-01-02", "2027-01-10"]) expect(isHolidayNight(d), d).toBe(true);
    for (const d of ["2026-12-30", "2027-01-11"]) expect(isHolidayNight(d), d).toBe(false);
    expect(venueTopic("policy")).toMatch(/праздничный период 31\.12–10\.01 \(новогодний пакет и каникулы 2–10 января\)/);
    expect(venueTopic("policy")).toMatch(/Конкретные даты праздников 2027 года не называй/);
    expect(venueCore()).toMatch(/Праздники \(31\.12–10\.01, госпраздники РУз; даты 2027 не называй\) — без возврата и переноса, скидки не действуют/);
    // Вопрос об отмене на 5 января — праздничный ответ, а не «за 5 суток вернём».
    expect(refundHint("Если отменить бронь на 5 января за неделю, деньги вернут?")).toMatch(/удерживается 100 % .* при ЛЮБОМ сроке/);
    expect(refundHint("Бронь на 03.01, отмена за 10 дней — вернут?")).toMatch(/удерживается 100 % .* при ЛЮБОМ сроке/);
    expect(refundHint("Отмена брони на 15 января за 6 дней — вернут?")).not.toMatch(/праздничн/);
  });

  it("п. 5: на сайте оферта ред. № 5 от 10.12.2026 — с юртами и курением на открытой террасе", () => {
    const offer = JSON.stringify(legalPolicies.find((p) => p.slug === "public-offer"));
    expect(offer).toContain("Редакция № 5 от 10.12.2026");
    expect(offer).toContain("юрта – стандартная вместимость 2 (два) гостя, максимальная вместимость 3 (три) гостя.");
    expect(offer).toContain("к которым относится и открытая терраса объекта размещения");
    expect(offer).not.toContain("Редакция № 4 от 05.12.2026");
  });

  it("п. 6: парковка — Пн–Чт 50 000, Пт–Вс и праздники 100 000, проживающим бесплатно", () => {
    expect(parkingPricing).toEqual({ flat: 50_000, weekend: 100_000 });
    expect(live.parking).toBe(50_000);
    expect(live.parkingWeekend).toBe(100_000);
    expect(venueCore()).toMatch(/Парковка: проживающим бесплатно, остальным 50 000 Пн–Чт \/ 100 000 Пт–Вс и праздники сум за автомобиль/);
    expect(venueFacts()).not.toMatch(/цена не зависит от дня недели|только у тех, кто приехал на ТЮБИНГ/);
    // Правка из админки доходит до брифинга, FAQ и правил.
    const patched = resolvePricing({ "parking.weekend": 131_313 });
    expect(venueCore(patched)).toContain("131 313");
    expect(JSON.stringify(faqItems(patched))).toContain("131 313");
    expect(venueFacts(patched)).toContain("131 313");
  });

  it("пп. 7–8: доплата за гостей — в общей сумме; онлайн 100 % — вся сумма предоплата (Политика ред. № 2)", () => {
    expect(venueTopic("booking")).toMatch(/ДОПЛАТА ЗА ДОП\. ГОСТЕЙ входит в общую стоимость брони; предоплата 50% считается от общей суммы/);
    // Правило Романа от 10.12.2026 («удерживается только 50 %») снято п. 1.2 Политики ред. № 2.
    expect(venueTopic("booking")).toMatch(/ВСЯ она считается предоплатой: удержания при отмене считаются от всей оплаченной суммы/);
    expect(venueCore()).toMatch(/Онлайн вся сумма — предоплата, удержания при отмене считаются от неё/);
    for (const text of [venueCore(), venueTopic("booking")]) {
      expect(text).not.toMatch(/удерживает только 50%|невозвратная предоплата и тогда — 50%/);
    }
  });
});

describe("уточнения управляющего (раздел 2)", () => {
  it("курение: в домике нельзя, на террасе можно — там пепельница", () => {
    expect(venueCore()).toMatch(/КУРИТЬ в домике ЗАПРЕЩЕНО \(вейп и кальян тоже\); на террасе можно — там пепельница/);
    expect(venueTopic("rules")).toMatch(/На террасе домика курить МОЖНО — там стоит пепельница/);
    for (const text of [venueCore(), venueFacts()]) expect(text).not.toMatch(/на (их )?крытой террасе/);
  });

  it("группы больше 10 — обычными бронями, без договоров и писем", () => {
    expect(venueTopic("rules")).toMatch(/ГРУППЫ БОЛЬШЕ 10 ЧЕЛОВЕК бронируются как обычные индивидуальные брони/);
    expect(venueFacts()).not.toMatch(/по отдельному договору/);
  });

  it("дорогу закрыли в день выезда — без доплаты в пределах суток и если домик не нужен другим", () => {
    expect(venueTopic("rules")).toMatch(/в пределах текущих суток и если домик не нужен другим гостям/);
  });

  it("перенос на более дешёвые даты — стоимость прежняя, разница не компенсируется (п. 4.4 Политики ред. № 2)", () => {
    expect(venueTopic("policy")).toMatch(/разница не возвращается и не компенсируется/);
    expect(venueTopic("policy")).not.toMatch(/разницу можно потратить на услуги/);
  });
});

describe("добавлено в базу знаний (раздел 3)", () => {
  const facts = venueFacts();
  it("трансфер, камин и ёлка, Paysend, гостевой визит в любой домик", () => {
    expect(facts).toMatch(/минивэн — около \$80 в одну сторону \(в конце декабря \$80–100\)/);
    expect(facts).toMatch(/Яндекс Такси «Комфорт\+»/);
    expect(facts).toMatch(/КАМИНА в домиках нет/);
    expect(facts).toMatch(/ёлка стоит на территории курорта; в домиках ёлок нет/);
    expect(facts).toMatch(/Paysend на карту UzCard/);
    expect(facts).toMatch(/ГОСТЕВОЙ ВИЗИТ — в любой домик/);
    expect(venueCore()).toMatch(/ГОСТЕВОЙ ВИЗИТ в любой домик/);
  });

  it("дорога закрыта до заезда — форс-мажор, перенос в течение 12 месяцев; досрочный выезд и ранний заезд", () => {
    expect(venueTopic("rules")).toMatch(/ДОРОГУ ОФИЦИАЛЬНО ЗАКРЫЛИ ДО ЗАЕЗДА — это форс-мажор: перенос на любой доступный период в течение 12 месяцев без удержаний/);
    expect(venueTopic("rules")).toMatch(/РАННИЙ ЗАЕЗД И ПОЗДНИЙ ВЫЕЗД не гарантируются/);
    expect(venueTopic("policy")).toMatch(/ДОСРОЧНЫЙ ВЫЕЗД \(п\. 6\.9\): за неиспользованные сутки деньги не возвращаются/);
    expect(venueTopic("policy")).toMatch(/Гостям из других городов и стран порядок дистанционной подачи сообщают по запросу/);
  });

  it("короткие справки к вопросу — по словам гостя, не больше трёх", () => {
    const q = (s: string) => quickFacts(s.toLowerCase().replace(/ё/g, "е"), live);
    expect(q("Есть трансфер из Ташкента?")).toMatch(/около \$80/);
    expect(q("В домике есть камин? А ёлка будет?")).toMatch(/КАМИНА в домиках нет.*ёлка стоит на территории/);
    expect(q("Оплата по ссылке не проходит, что делать?")).toMatch(/Paysend на карту UzCard/);
    expect(q("Сколько стоит парковка в субботу?")).toMatch(/50 000 сум за машину в Пн–Чт и 100 000 сум в Пт–Вс/);
    expect(q("Можно курить на террасе?")).toMatch(/на террасе домика можно, там стоит пепельница/);
    expect(q("Нас 15 человек, как забронировать?")).toMatch(/без отдельных договоров и писем/);
    expect(q("Можно перенести на более дешёвые даты?")).toMatch(/разница не возвращается и не компенсируется/);
    expect(q("Хотим приехать в гости к друзьям в шале")).toMatch(/300 000 сум с человека, в любой домик/);
    expect(q("Если дорогу закроют из-за снега?")).toMatch(/форс-мажор: перенос в течение 12 месяцев/);
    expect(q("Если уедем раньше, вернут деньги?")).toMatch(/неиспользованные сутки не возвращаются/);
    expect(q("Можно ранний заезд?")).toMatch(/не гарантируются/);
    expect(q("Какой туристический сбор для иностранцев?")).toMatch(/44 000 сум за ночь с человека.*до 16 лет освобождены/);
    expect(q("Мы из другого города, как вернуть деньги?")).toMatch(/дистанционно/);
    // «Из другого города» без возврата — не про заявление.
    expect(q("Мы из другого города, как доехать?")).not.toMatch(/ЗАЯВЛЕНИЕ НА ВОЗВРАТ/);
    // «Без ночёвки» — это дневной отдых, а не гостевой визит.
    expect(q("Можно приехать на день без ночёвки?")).toBe("");
    expect(q("Есть свободные шале на 20 декабря?")).toBe("");
    expect(q("трансфер, камин, парковка и курение?").split("\n")).toHaveLength(3);
  });
});

describe("открытые вопросы (раздел 4)", () => {
  it("ночной режим: «администратор ответит утром, после 08:00» убран из ответов и подтверждения заявки", () => {
    for (const file of ["assistant-bot.ts", "assistant-booking.ts"]) {
      const src = readFileSync(join(process.cwd(), "src", "lib", file), "utf8");
      expect(src, file).not.toMatch(/после 08:00|08:00 dan keyin|after 08:00/);
    }
  });

  it("ярмарки-феста в знаниях нет", () => {
    for (const text of [venueCore(), venueFacts(), buildSystemPrompt("ru")]) expect(text).not.toMatch(/ярмарк/i);
  });
});

describe("анкета бота: в блоке оплаты — условия отмены по сроку брони (п. 2)", () => {
  const meta = (checkin: string, checkout: string): BookingMeta => ({
    checkin,
    checkout,
    nights: 2,
    adults: 2,
    kids: [],
    guestsRu: "2 взр.",
    options: [{ slug: "glamping", houses: 1, amount: 4_570_000, approx: false, package: false }],
  });
  const option = { slug: "glamping" as const, houses: 1, amount: 4_570_000, approx: false, package: false };

  it("раннее бронирование — удерживается 100 %, перенос до готовой даты", () => {
    const text = paymentInfo(option, "ru", meta("2027-01-15", "2027-01-17"), "2026-12-20");
    expect(text).toMatch(/^💳 Оплата: Глэмпинг A-frame — 4 570 000 сум\. Предоплата 50% — 2 285 000 сум/);
    expect(text).toMatch(/\n↩️ Отмена: это раннее бронирование — бесплатной отмены нет, при отмене и неявке удерживается 100 % внесённой суммы; даты можно перенести, если написать до 10\.01 15:00\.$/);
    expect(text).not.toMatch(/возвращается полностью/);
  });

  it("обычная бронь — полный возврат до даты, 50 % до 48 часов; праздники — без возврата и переноса", () => {
    expect(paymentInfo(option, "ru", meta("2026-12-20", "2026-12-22"), "2026-12-11")).toMatch(
      /↩️ Отмена до 15\.12 15:00 — внесённая сумма возвращается полностью; до 18\.12 15:00 — удерживается 50 %; позже или при неявке — 100 %\.$/,
    );
    expect(paymentInfo(option, "ru", meta("2027-01-03", "2027-01-05"), "2026-12-11")).toMatch(/праздничный период 31\.12–10\.01 — удерживается 100 % внесённой суммы, даты не переносятся/);
    expect(paymentInfo(option, "ru", meta("2026-12-13", "2026-12-14"), "2026-12-11")).toMatch(/↩️ Отмена до 11\.12 15:00 — удерживается 50 % внесённой суммы/);
    expect(paymentInfo(option, "ru", meta("2026-12-12", "2026-12-13"), "2026-12-11")).toMatch(/меньше 48 часов — .*удерживается 100 %/);
  });

  it("на узбекском — новой латиницей, на английском — по-английски", () => {
    expect(cancelTermsLine("2027-01-15", "2027-01-17", "2026-12-20", "uz")).toBe(
      "↩️ Bekor qiliş: bu erta bron — bepul bekor qiliş yöq, bekor qilinganda ham, kelinmaganda ham kiritilgan summaning 100 foizi uşlab qolinadi; 10.01 15:00 gaça yozsangiz, sanani köçiriş mumkin.",
    );
    expect(cancelTermsLine("2026-12-20", "2026-12-22", "2026-12-11", "en")).toBe(
      "↩️ Cancellation by 15.12 15:00 — the amount paid is refunded in full; by 18.12 15:00 — 50% is kept; later or no-show — 100%.",
    );
    expect(paymentInfo(option, "uz", meta("2026-12-20", "2026-12-22"), "2026-12-11")).not.toMatch(/[ʻ'‘’]/);
  });

  it("пакет — без строки об отмене по сроку (у него своя: без возврата и переноса)", () => {
    const pkg = { ...option, package: true, amount: 14_000_000 };
    expect(paymentInfo(pkg, "ru", meta("2026-12-31", "2027-01-02"), "2026-12-11")).not.toMatch(/↩️/);
  });
});
