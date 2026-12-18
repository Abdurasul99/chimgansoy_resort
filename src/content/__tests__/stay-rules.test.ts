import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  accommodationCancellation,
  cabinOccupancy,
  dateTransfer,
  extraGuestPricing,
  poolPricing,
  stayRules,
  topchanPricing,
  touristTax,
  tubingPricing,
} from "@/content/pricing";
import { lateCheckOutNote, stayNightBand, stayNightRates } from "@/content/pricing";
import { faqItems } from "@/content/faq";
import { knowledge } from "@/content/assistant-knowledge";
import { policies } from "@/content/policies";
import { promotions } from "@/content/promotions";
import { rooms } from "@/content/rooms";
import { dictionaries } from "@/content/translations";
import { poolClosure } from "@/content/pool-closure";
import { homeShowcase } from "@/content/home-showcase";
import { legalPolicies } from "@/content/policies-legal";
import { amendmentSources } from "@/content/policies-legal-amendments";
import { tubingLegalPolicy } from "@/content/policies-tubing-legal";
import { fields } from "@/lib/price-catalog";
import { resolvePricing } from "@/lib/pricing-resolve";
import { money, venueCore, venueFacts } from "@/lib/venue-facts";

/**
 * The check-in hour is a content contract, not a UI default. Site copy, JSON-LD,
 * legal text, the Telegram bot and the assistant all have to agree, otherwise the
 * same booking detail reads differently in different places.
 *
 * These tests keep the hour centralized and prevent drift across the public
 * surface.
 */

const SRC = join(process.cwd(), "src");

/** Every .ts/.tsx file under src/, excluding tests and generated output. */
function sourceFiles(dir = SRC): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "__tests__" || entry.name === "node_modules") continue;
      out.push(...sourceFiles(full));
      continue;
    }
    if (/\.tsx?$/.test(entry.name)) out.push(full);
  }
  return out;
}

describe("stay rules — check-in hour", () => {
  it("is 15:00 — the operator decides the hour, and the offer follows", () => {
    expect(stayRules.checkIn).toBe("15:00");
    expect(stayRules.checkOut).toBe("12:00");
  });

  it("is not contradicted in public-facing source text", () => {
    const arrival = /заезд|kirish|check-?in|checkinTime/i;
    const wrongHour = /\b2:00\s?PM\b/i;
    const offenders: string[] = [];

    for (const file of sourceFiles()) {
      readFileSync(file, "utf8")
        .split(/\r?\n/)
        .forEach((line, i) => {
          if (/^\s*(\/\/|\/\*|\*)/.test(line)) return;
          if (!arrival.test(line)) return;
          if (!wrongHour.test(line)) return;
          offenders.push(`${file.slice(SRC.length + 1)}:${i + 1}`);
        });
    }

    expect(offenders).toEqual([]);
  });

  it("is what the room pages promise, in all three languages", () => {
    for (const room of rooms.filter((r) => r.slug !== "pool")) {
      for (const locale of ["ru", "uz", "en"] as const) {
        const features = room.features[locale].join(" ");
        expect(features, `${room.slug}/${locale}`).toContain(stayRules.checkIn);
      }
    }
  });

  it("is what the public offer says", () => {
    const offer = legalPolicies.find((p) => p.slug === "public-offer");
    expect(offer).toBeDefined();
    const body = JSON.stringify(offer);
    expect(body).toContain(`Расчётное время заезда – ${stayRules.checkIn}`);
    // Early arrival and a late departure are charged as a share of a night —
    // §5.2.1 and §5.2.2. The share matters: it is what a guest is billed.
    // Ред. № 4: заезд 00:00–13:00 — 50 % суток, 13:00–15:00 — без доплаты.
    expect(body).toContain("взимается плата за ранний заезд в размере 50 % стоимости суток проживания");
    expect(body).toContain("Заезд в период с 13:00 до 15:00 при наличии свободного объекта размещения производится без дополнительной платы");
    expect(body).toContain("Плата за поздний выезд (с 12:00 до 18:00) взимается в размере 50 %");
  });
});

describe("stay rules — the extra-person charge", () => {
  /**
   * С 2026-08-16 вилка вернулась: 600 000 с гостя от 12 лет, 400 000 с ребёнка
   * 5–11, до 4 лет включительно бесплатно. Между 10 и 16 августа ставка была
   * одна — 500 000 для всех от четырёх лет.
   */
  it("charges by age band: child, adult, and free below", () => {
    const { adult, child } = extraGuestPricing;
    expect(adult).toBe(600_000);
    expect(child).toBe(400_000);
    // Ребёнок дешевле взрослого — иначе вилка не вилка, а опечатка.
    expect(child).toBeLessThan(adult);
  });

  it("leaves no age in two bands and none in the gap", () => {
    const { freeThroughAge, childFrom, childTo, adultFromAge } = extraGuestPricing;
    // Каждый возраст попадает ровно в одну полосу. Дыра здесь означала бы
    // гостя, за которого непонятно, сколько брать, — а нахлёст спор с ним на
    // ресепшене. Двенадцатилетний идёт по взрослой ставке: оператор подтвердил
    // границу отдельно, потому что «5-12» и «12+» в его записке пересекались.
    expect(freeThroughAge + 1).toBe(childFrom);
    expect(childTo + 1).toBe(adultFromAge);
    expect(adultFromAge).toBe(12);
  });

  it("is editable from the admin panel", () => {
    const keys = fields().map((f) => f.key);
    expect(keys).toContain("extraGuest.adult");
    expect(keys).toContain("extraGuest.guestVisitCottage");
    // Детская ставка снова живая — и снова редактируется. Пока цена была одна,
    // строки здесь не было: поле, которое не читает ни один текст, — это
    // приглашение вписать число и не понять, почему оно никуда не попало.
    expect(keys).toContain("extraGuest.child");
    // The old shape charged by cabin type. It was live for hours and is gone;
    // if it ever reappears the two schemes will disagree about the same guest.
    expect(keys).not.toContain("extraGuest.glamping");
    expect(keys).not.toContain("extraGuest.cottage");
  });
});

describe("stay rules — occupancy", () => {
  it("matches the operator's figures", () => {
    // "Глемпинг стандарт - 2 человека. Максимум +1. Шале стандарт 4 человека.
    // Максимум +2." (operator, 2026-08-05)
    expect(cabinOccupancy.glamping).toEqual({ base: 2, max: 3 });
    expect(cabinOccupancy.cottage).toEqual({ base: 4, max: 6 });
  });

  it("keeps base below max, so an extra place is always possible", () => {
    for (const [slug, occ] of Object.entries(cabinOccupancy)) {
      expect(occ.base, slug).toBeLessThan(occ.max);
      expect(occ.base, slug).toBeGreaterThan(0);
    }
  });

  it("states BOTH numbers on the room cards, in all three languages", () => {
    // The capacity chip used to carry only the maximum, which is the number a
    // guest plans around and the wrong one: the rate covers the base.
    for (const slug of ["glamping", "cottage", "yurt"] as const) {
      const room = rooms.find((r) => r.slug === slug);
      expect(room, slug).toBeDefined();
      const occ = cabinOccupancy[slug];
      for (const locale of ["ru", "uz", "en"] as const) {
        const chip = room!.capacity[locale];
        expect(chip, `${slug}/${locale}`).toContain(String(occ.base));
        expect(chip, `${slug}/${locale}`).toContain(String(occ.max));
      }
    }
  });
});

describe("refund rules — Политика возврата ред. № 2 (18.12.2026) и оферта", () => {
  // С 18.12.2026 Политика возврата — ред. № 2, без поправок поверх: проверяем
  // то, что читает гость.
  const refund = policies.find((p) => p.slug === "payment-refund");
  const offer = policies.find((p) => p.slug === "public-offer");
  const refundText = JSON.stringify(refund);
  const offerText = JSON.stringify(offer);

  it("charges 50% of a stay up front (100% on the site) and holds the cabin while it is due", () => {
    // Политика ред. № 2, п. 1.2: 50 % за проживание, включая доплату за
    // дополнительных гостей; через сайт — 100 %, и вся сумма — предоплата;
    // дневной отдых — 100 %; пока идёт срок на оплату, объект удерживается.
    expect(refundText).toContain("Предоплата за услуги размещения составляет 50 % общей стоимости бронирования, включая доплату за дополнительных гостей");
    expect(refundText).toContain("При бронировании через Сайт (систему онлайн-бронирования) оплачивается 100 % общей стоимости бронирования, и вся внесённая сумма считается предоплатой");
    expect(refundText).toContain("За услуги дневного отдыха предоплата составляет 100 % их стоимости");
    for (const doc of [offerText, refundText]) {
      expect(doc).toContain("объект размещения удерживается за Заказчиком");
      expect(doc).not.toContain("Предоплата составляет 100 % стоимости забронированных услуг");
    }
    expect(refundText).toContain("Редакция № 2. Введена в действие 18 декабря 2026 года.");
    expect(stayRules.prepayShare).toBe(0.5);
  });

  it("refunds a stay in full five days out, 50% kept until 48 hours, 100% after", () => {
    // Политика ред. № 2, п. 2.1: вернулась ступень «менее 5 суток, но не позже
    // 48 часов — удерживается 50 %»; раннее бронирование (за 15+ дней) и
    // праздники — 100 %; ночь Сб→Вс — общее правило.
    expect(refundText).toContain("не позднее чем за 5 суток до расчётного времени заезда предоплата возвращается в полном объёме");
    expect(refundText).toContain("менее чем за 5 суток, но не позднее чем за 48 часов до расчётного времени заезда удерживается 50 % внесённой предоплаты");
    expect(refundText).toContain("менее чем за 48 часов до расчётного времени заезда либо при неявке удерживается 100 % внесённой предоплаты");
    expect(refundText).toContain("раннее бронирование (оформленное за 15 и более дней до даты заезда)");
    expect(refundText).toContain("период с 31 декабря по 10 января включительно");
    expect(refundText).toContain("включая ночи с пятницы на субботу и с субботы на воскресенье");
    expect(refundText).not.toContain("не более 50 % стоимости одной ночи");
    for (const doc of [offerText, refundText]) {
      expect(doc).toContain("не позднее чем за 5 суток до расчётного времени заезда предоплата возвращается в полном объёме");
      expect(doc).toContain("раннее бронирование (оформленное за 15 и более дней до даты заезда)");
    }
    expect(accommodationCancellation.fullRefundDays).toBe(5);
    expect(accommodationCancellation.partialRefundHours).toBe(48);
    expect(accommodationCancellation.partialHoldShare).toBe(0.5);
    expect(accommodationCancellation.earlyBookingDays).toBe(15);
  });

  it("holds a no-show until 18:00 on the arrival day, not 07:00 the next morning", () => {
    for (const doc of [offerText, refundText]) {
      expect(doc).toContain("до 18:00 дня заезда");
      expect(doc).not.toContain("до 07:00 по местному времени дня, следующего");
    }
  });

  it("never moves or refunds day-use paid by the guest", () => {
    // Ред. № 4, п. 6.5 вернула невозвратность: «остаток за вычетом расходов»
    // (ред. № 3) ушёл из обоих документов.
    expect(offerText).toContain("услуг дневного отдыха не возвращается при отмене, неявке");
    expect(refundText).toContain("Оплата услуг дневного отдыха является невозвратной");
    for (const doc of [offerText, refundText]) expect(doc).not.toContain("остаток оплаты возвращается Заказчику");
    // The ways a guest loses the money by their own doing — still spelled out.
    expect(refundText).toMatch(/неиспользовании оплаченной услуги/);
    expect(refundText).toMatch(/опоздании Заказчика/);
    expect(refundText).toMatch(/досрочном прекращении пользования услугой/);
    // Day-use must NOT pick up the accommodation ladder by association.
    expect(refundText).toMatch(/на другие даты не переносится/);
  });

  it("keeps force majeure and the resort's own fault refundable", () => {
    // The rule is about the guest's fault. A venue that keeps the money when IT
    // cancels is a different proposition, and not a lawful one.
    expect(refundText).toContain("обстоятельств непреодолимой силы");
    expect(refundText).toContain("возврат уплаченных денежных средств в полном объёме");
    expect(refundText).toMatch(/Если услуга не оказана по вине Исполнителя/);
    // The day-use section has to point at those exceptions, or it reads absolute.
    expect(refundText).toMatch(/Исключениями из настоящего раздела являются только случаи/);
    // And personal circumstances must be excluded by name, or every refusal
    // becomes a negotiation about whether flu counts as force majeure.
    expect(refundText).toMatch(/Личные обстоятельства Заказчика/);
    expect(offerText).toMatch(/болезнь, травма, беременность/);
  });

  it("makes the date transfer conditional, not a right", () => {
    expect(refundText).toContain("не является безусловным правом Заказчика");
    expect(refundText).toContain("по согласованию с Исполнителем");
    // Ред. № 4, п. 6.8: запрет переноса с выходных и на выходные снят, закрыты
    // только праздники и пакеты; переносить можно и раньше, и позже.
    for (const doc of [offerText, refundText]) {
      expect(doc).not.toMatch(/приходящимся на выходные дни \(пятницу, субботу и воскресенье\)/);
      expect(doc).toMatch(/к переносу на такие даты/);
      expect(doc).toMatch(/[Пп]еренос допускается как на более позднюю, так и на более раннюю дату/);
      expect(doc).toContain("стоимость бронирования остаётся равной первоначальной");
    }
    expect(dateTransfer.maxTimes).toBe(1);
    expect(dateTransfer.withinMonths).toBe(3);
  });

  it("takes no deposit and accepts refund applications in person at the office", () => {
    // Ред. № 4: п. 5.1.6 — депозит не взимается; п. 6.14 — заявление лично в офисе.
    expect(offerText).toContain("Депозит при заселении не взимается");
    expect(refundText).toContain("Депозит при заселении не взимается");
    for (const doc of [offerText, refundText]) {
      expect(doc).toContain("лично подаёт заявление в офисе");
      expect(doc).toContain("улица Моштабиб, 7");
    }
  });
});

describe("stay rules — what the AI is briefed on", () => {
  // The concierge answers from these two strings and nothing else, so a fact
  // that is missing here is a fact the AI will either omit or invent.
  const briefings = { venueFacts: venueFacts(), venueCore: venueCore() };

  for (const [name, text] of Object.entries(briefings)) {
    it(`${name}() carries the hours, the levy and the passport rule`, () => {
      expect(text).toContain(`Заезд с ${stayRules.checkIn}`);
      expect(text).toMatch(/туристский сбор/i);
      // Ставка одна — иностранная. С граждан и резидентов Узбекистана сбор не
      // взимается (уточнение оператора 2026-08-11), и брифинг обязан говорить
      // об этом прямо: иначе консьерж назовёт узбекистанцу платёж, которого
      // нет, и гость приедет с лишними деньгами в кармане и претензией.
      expect(text).toContain(money(touristTax.nonResident));
      expect(text).toMatch(/иностранн/i);
      expect(text).toMatch(/не взимается|не платят/i);
      expect(text).toMatch(/паспорт/i);
      // The two briefings word it differently — "ранний заезд" in the compact
      // one, "раннее заселение" in the full one — but both must say PAID.
      expect(text).toMatch(/(ранний заезд|раннее заселение) и поздний выезд платные/i);
    });

    it(`${name}() names the late check-out price approved on 05.10.2026`, () => {
      // «50 % до 18:00, стоимость от суммы тарифа на день заезда» — Роман.
      // Раньше брифинг запрещал называть сумму вовсе.
      expect(text).toContain("до 18:00 — 50% тарифа на день заезда");
      expect(text).not.toContain("${");
    });

    it(`${name}() carries the extra-person figures`, () => {
      // money() is the briefing own formatter. Grouping the number any other
      // way here would pass a search that the rendered briefing fails.
      expect(text).toContain(money(extraGuestPricing.adult));
      expect(text).toContain(money(extraGuestPricing.child));
    });
  }

  it("venueFacts() explains the guest visit as its own product", () => {
    // С 10.12.2026 (Роман) — в любой домик, не только в шале, и с человека.
    expect(venueFacts()).toMatch(/ГОСТЕВОЙ ВИЗИТ — в любой домик \(глэмпинг, шале, юрта\), не только в шале: [\d ]+ сум С ЧЕЛОВЕКА/);
  });

  for (const [name, text] of Object.entries(briefings)) {
    it(`${name}() states base occupancy, not just the maximum`, () => {
      // Asked about four adults and a six-year-old in a chalet on 2026-08-05,
      // the concierge answered "5 человек — дополнительная плата не требуется".
      // It was reasoning from the only number it had, which was the maximum.
      for (const occ of Object.values(cabinOccupancy)) {
        expect(text).toContain(String(occ.base));
        expect(text).toContain(String(occ.max));
      }
      expect(text).toMatch(/стандарт/i);
      expect(text).toMatch(/максимум/i);
    });

    it(`${name}() carries the refund rules the AI must not soften`, () => {
      // 50 % за проживание, срок от 1 до 24 часов, с автоматической отменой:
      // ИИ, пообещавший гостю лишний день, стоит брони.
      expect(text).toMatch(/предоплата — 50\s?%/i);
      expect(text).toMatch(/от 1 до 24 часов/);
      expect(text).toMatch(/аннулир/i);
      // The rules, in figures, in both briefings. The compact one used to say
      // only "невозвратная", which is the opposite of the contract.
      expect(text).toMatch(/5 (СУТОК|суток)/);
      // Порог раннего бронирования: полный текст — «за 15 и более дней», плашка
      // в подсказке консьержа — «за 15 дней до заезда и раньше».
      expect(text).toMatch(/15 и более дней|за 15 дней до заезда и раньше/);
      // Ред. № 6 (18.12.2026): ступень «до 48 часов — удерживается 50 %»
      // вернулась; «не более 50 % одной ночи» по-прежнему нет.
      expect(text).toMatch(/не позднее чем за 48 часов/);
      expect(text).toMatch(/удерживается 50\s?% внесённой суммы/);
      expect(text).not.toMatch(/не более 50\s?%\s?стоимости (одной|первой) ночи/i);
      // 03.12.2026 консьерж на «отменю за 3 дня» ответил «вернём полностью».
      // Брифинг раскладывает сроки: 15+ дней — раннее, меньше 5 суток — без возврата.
      expect(text).toMatch(/Считай срок:/);
      expect(text).toMatch(/(15\+ дней|15 дней и больше)/);
      expect(text).toMatch(/18:00/);
      // Day-use is the thing that IS non-refundable — kept distinct.
      expect(text).toMatch(/НЕПЕРЕНОСИМ/i);
      expect(text).toMatch(/(не автоматическое право|НЕ автоматическое право|только по согласованию)/i);
      // Personal circumstances, so the concierge does not hint at exceptions.
      expect(text).toMatch(/личные обстоятельства/i);
    });

    it(`${name}() spells out how to count the surcharge`, () => {
      expect(text).toMatch(/КАК СЧИТАТЬ ДОПЛАТУ/);
      expect(text).toMatch(/СВЕРХ СТАНДАРТА, а не сверх максимума/);
      // The worked example is the case that went wrong in production.
      expect(text).toMatch(/4 взрослых и ребёнок 6 лет в шале/);
    });
  }
});

describe("брифинги следуют правкам оператора, а не константам", () => {
  it("изменённая цена бассейна попадает в оба брифинга", () => {
    // The whole point of the pricing rewiring: an assistant that keeps quoting
    // the old figure contradicts the page it sits on, which is worse than
    // saying nothing.
    const patched = resolvePricing({ "pool.adult.weekday": 137_000 });
    // Закрытый до сезона бассейн краткий брифинг консьержа не называет.
    if (!poolClosure.closed) expect(venueCore(patched)).toContain(money(137_000));
    expect(venueFacts(patched)).toContain(money(137_000));
  });

  it("изменённая доплата за человека тоже", () => {
    const patched = resolvePricing({ "extraGuest.adult": 555_000 });
    expect(venueCore(patched)).toContain(money(555_000));
    expect(venueFacts(patched)).toContain(money(555_000));
  });

  it("без правок брифинг тот же, что и был", () => {
    expect(venueCore(resolvePricing())).toBe(venueCore());
    expect(venueFacts(resolvePricing())).toBe(venueFacts());
  });
});

describe("документы — поправки оператора поверх подписанного текста", () => {
  const offer = policies.find((p) => p.slug === "public-offer");
  const refund = policies.find((p) => p.slug === "payment-refund");
  const offerText = JSON.stringify(offer);
  const refundText = JSON.stringify(refund);

  it("срок предоплаты — от 1 до 24 часов, и час нигде не остался", () => {
    // Ред. № 4, п. 3.6. Политика возврата ещё от 05.08.2026 — её пункт 1.2
    // показывается с поправкой.
    expect(stayRules.prepayWithin.ru).toBe("от 1 до 24 часов");
    for (const doc of [offerText, refundText]) {
      expect(doc).toContain("от 1 (одного) до 24 (двадцати четырёх) часов");
      expect(doc).not.toContain("в течение 1 (одного) часа");
      expect(doc).toContain("автоматически аннулируется");
    }
  });

  it("оферта ред. № 4 показывает номер и дату в заголовке", () => {
    // П. 14.5: у каждой редакции номер и дата. Ред. № 4 пишет их в самом
    // документе — сразу под названием и в приложениях.
    expect(offer!.sections[0].items.ru.slice(0, 3)).toContain("Редакция № 5 от 10.12.2026");
    expect(offerText).toContain("«CHIMGAN DARBAZA», Редакция № 5 от 10.12.2026");
    expect(offerText).not.toContain("Редакция № 3");
  });

  it("изменённый пункт помечен, а не подменён молча", () => {
    // Молчаливая правка документа — это подлог. Под каждым исправленным пунктом
    // стоит примечание: что изменено, по какому документу и когда.
    // Политика ред. № 2 (18.12.2026) сама совпадает с офертой — поправок поверх
    // неё больше нет, и пометок тоже. Саму оферту никто не правит поверх.
    expect(refundText).not.toContain("Примечание к пункту:");
    expect(offerText).not.toContain("Примечание к пункту:");
  });

  it("исходные формулировки ещё существуют — иначе поправку пора удалить", () => {
    // Сторож на будущее. Когда придёт новая редакция .docx и старая фраза из
    // неё исчезнет, этот тест упадёт — и поправку нужно будет убрать, а не
    // оставлять висеть навсегда поверх текста, который уже исправлен.
    // Поправки накрывают два документа: оферту и правила горки. Сторож обязан
    // смотреть в оба, иначе он «не найдёт исходник» там, где его и не искал.
    const raw = JSON.stringify(legalPolicies) + JSON.stringify(tubingLegalPolicy);
    for (const source of amendmentSources) {
      expect(raw, "поправка больше не находит свой исходный текст").toContain(source);
    }
  });
});

describe("правила бассейна — отдельная страница под галочку в форме", () => {
  const page = policies.find((p) => p.slug === "pool-rules");

  it("существует и открыта для индексации", () => {
    expect(page).toBeDefined();
    expect(page!.indexable).toBe(true);
  });

  it("это официальный раздел оферты, а не пересказ своими словами", () => {
    const body = JSON.stringify(page);
    // Пункты из Приложения № 1, раздел 5 — те самые, под которыми подписан
    // юрист. Второй текст о том же разошёлся бы с первым на первой правке.
    expect(body).toContain("проносить и употреблять собственные продукты питания и напитки");
    expect(body).toContain("исключительно в купальном костюме");
    expect(page!.sections.some((s) => s.title.ru.includes("ПРАВИЛА ПОСЕЩЕНИЯ ПАНОРАМНОГО БАССЕЙНА"))).toBe(true);
  });

  it("называет оба окна работы: у проживающих и у посетителей они разные", () => {
    const hours = page!.sections[0];
    for (const locale of ["ru", "uz", "en"] as const) {
      const text = hours.items[locale].join(" ");
      expect(text, locale).toContain(poolPricing.hours);
      expect(text, locale).toContain(poolPricing.hoursForStayingGuests);
    }
  });
});

describe("бассейн вокруг проживания — распоряжение оператора от 17.08.2026, в оферте с ред. № 3", () => {
  const offer = JSON.stringify(policies.find((p) => p.slug === "public-offer"));
  const poolPage = JSON.stringify(policies.find((p) => p.slug === "pool-rules"));

  it("условия — пункт 5.15 самой оферты, а не приписка поверх", () => {
    expect(offer).toContain("5.15. Дополнительные условия посещения бассейна гостями с подтверждённой бронью");
    expect(offer).toContain("до заезда:");
    expect(offer).toContain("после выезда:");
    // Отдельный раздел «распоряжение оператора» больше не приписывается —
    // иначе одно и то же условие стояло бы в оферте дважды.
    expect(offer).not.toContain("(распоряжение оператора от 17.08.2026)");
    // Страница правил бассейна получает 5.15 вместе с разделом 5.
    expect(poolPage).toContain("5.15. Дополнительные условия посещения бассейна");
  });

  it("в договоре нет ни суммы, ни часов — только отсылка к сайту", () => {
    // Распоряжение оператора от 18.08.2026: цены и режим работы живут на сайте,
    // документ на них ссылается. Так их можно менять в админке, не перевыпуская
    // подписанный текст, — и никакая цифра в договоре не устареет молча.
    expect(offer).toContain("согласно Прейскуранту, опубликованному на Сайте");
    expect(offer).not.toContain(money(poolPricing.afterCheckOut));
    expect(offer).not.toContain(poolPricing.hours);
    expect(offer).not.toContain(topchanPricing.hours);

    // Сама цена при этом живая: правится в админке и доходит до формы.
    expect(fields().map((f) => f.key)).toContain("pool.afterCheckout");
    expect(resolvePricing({ "pool.afterCheckout": 123_000 }).pool.afterCheckOut).toBe(123_000);
  });

  it("часы объектов гость находит на сайте, а не в договоре", () => {
    // Страница правил бассейна — то место, куда ведёт галочка в форме, и там
    // окна названы. Договор же остаётся с отсылкой: п. 5.2 о том, что режим
    // устанавливает Исполнитель и публикует на Сайте.
    expect(poolPage).toContain(poolPricing.hours);
    expect(poolPage).toContain(poolPricing.hoursForStayingGuests);
    expect(offer).toContain("Сезон работы и время работы бассейна устанавливаются Исполнителем");
  });

  it("до заезда — бесплатно, но только с подтверждённой бронью", () => {
    expect(poolPricing.beforeCheckInFree).toBe(true);
    expect(offer).toContain("подтверждённой бронью");
    // Домик при этом не выдаётся: иначе это ранний заезд, а он платный (§5.2.1).
    expect(offer).toContain("объект размещения при этом не предоставляется");
  });

  it("оба брифинга ИИ знают про обе стороны условия", () => {
    // Пока бассейн закрыт, условия нет ни в одном брифинге: справка lookup_facts
    // отдавала его как действующее — «купайтесь до заезда бесплатно» (аудит 09.12.2026).
    if (poolClosure.closed) {
      for (const text of [venueFacts(), venueCore()]) expect(text).not.toContain("БАССЕЙН ВОКРУГ ПРОЖИВАНИЯ");
      return;
    }
    for (const text of [venueFacts(), venueCore()]) {
      expect(text).toMatch(/до заезда/i);
      expect(text).toMatch(/после выезда/i);
      expect(text).toContain(money(poolPricing.afterCheckOut));
    }
  });
});

describe("тюбинг — голосовое распоряжение оператора от 17.08.2026", () => {
  it("работает 10:00–20:00: после восьми вечера катание запрещено", () => {
    expect(tubingPricing.hours).toBe("10:00–20:00");
  });

  it("проживающему включён один спуск НА ГОСТЯ, а не на домик", () => {
    // Прежние «2 спуска глэмпингу, 4 шале» — то же правило, посчитанное за
    // домик: 2 и 4 это ровно базовая вместимость. На гостя честнее, и при
    // доплате за дополнительное место не нужно решать заново.
    expect(tubingPricing.includedRidesPerGuest).toBe(1);
    expect(cabinOccupancy.glamping.base * tubingPricing.includedRidesPerGuest).toBe(2);
    expect(cabinOccupancy.cottage.base * tubingPricing.includedRidesPerGuest).toBe(4);
  });

  it("оба брифинга ИИ знают про часы, инструктора и оговорку «при работающей горке»", () => {
    for (const text of [venueFacts(), venueCore()]) {
      expect(text).toContain(tubingPricing.hours);
      expect(text).toMatch(/без инструктора|с инструктором|только с инструктором/i);
      expect(text).toMatch(/при работающей горке|только при работающей/i);
    }
  });

  it("нигде не осталось обещания «включено 2 спуска / 4 спуска»", () => {
    // Обещание живёт в тексте, а не в числе: правка константы его не трогает.
    // Ищем именно ВКЛЮЧЁННЫЕ спуски — «пакеты 2 или 4 спуска» это тариф, он
    // верен и остаётся.
    const included = /включ|kiritilgan|included|проживани|yashash narxiga/i;
    const fixedCount = /(2|4)\s(спуска|marta uchish|rides)/;
    const offenders: string[] = [];

    for (const file of sourceFiles()) {
      readFileSync(file, "utf8")
        .split(/\r?\n/)
        .forEach((line, i) => {
          if (/^\s*(\/\/|\/\*|\*)/.test(line)) return;
          if (!included.test(line) || !fixedCount.test(line)) return;
          offenders.push(`${file.slice(SRC.length + 1)}:${i + 1}`);
        });
    }

    expect(offenders).toEqual([]);
  });
});

describe("тюбинг — спуск парами, на тюбинге один человек (оферта ред. № 3, 03.12.2026)", () => {
  const tubingDoc = JSON.stringify(policies.find((p) => p.slug === "tubing-rules"));
  const offer = JSON.stringify(policies.find((p) => p.slug === "public-offer"));

  it("оба документа говорят: парами, каждый на своём тюбинге", () => {
    // Правило живёт в двух текстах сразу — в оферте (приложение № 1, раздел 6)
    // и в отдельных правилах горки. Поправка обязана накрыть оба, иначе гость
    // найдёт одиночный спуск там, где мы забыли его убрать.
    for (const doc of [tubingDoc, offer]) {
      expect(doc).toMatch(/На (каждом|одном) тюбинге спускается только один человек/);
      expect(doc).toContain("исключительно парами");
    }
    expect(tubingDoc).toContain("Приведено в соответствие с Публичной офертой, редакция № 5 от 10.12.2026 (приложение № 1, раздел 6)");
  });

  it("нигде не осталось порядка совместной посадки и суммарного веса пары", () => {
    for (const doc of [tubingDoc, offer]) {
      expect(doc).not.toContain("ребёнок садится первым лицом по ходу движения, взрослый — позади и обязан");
      expect(doc).not.toContain("Суммарный вес взрослого и ребёнка при совместном спуске");
    }
  });

  it("возрастной порог остался: младше 5 лет не допускают", () => {
    // Запрет совместного спуска порог не отменил, но сделал строже по сути:
    // четырёхлетний формально допущен, а фактически поедет только тот, кто
    // держится сам. Обе половины должны быть в документе.
    expect(tubingDoc).toContain("Дети младше 5 лет");
    expect(tubingDoc).toContain("110 см");
  });

  it("ИИ знает про пары, запрет и порог — иначе пообещает «поедете вместе» или одиночный спуск", () => {
    for (const text of [venueFacts(), venueCore()]) {
      expect(text).toMatch(/ТОЛЬКО ПАРАМИ/);
      expect(text).toMatch(/одиночный спуск не проводится/i);
      expect(text).toMatch(/совместный спуск.{0,40}запрещ/i);
      expect(text).toMatch(/младше 5 лет/i);
      expect(text).toMatch(/110 см/);
    }
  });
});

describe("возраст ребёнка при заселении (оператор, 26.08.2026)", () => {
  it("платная полоса начинается с 5 лет, а не с 4", () => {
    // В присланном .docx две половины пункта пересекались: «до 5 лет
    // бесплатно» и тут же «от 4 до 12 лет — по Прейскуранту». Четырёхлетний
    // попадал в обе, и спор на ресепшене решался в пользу настойчивого.
    // legalPolicies уже отдаёт текст с применёнными поправками — это то, что
    // читает гость на странице, а не то, что осталось в исходном .docx.
    // Поправки применяет policies.ts — legalPolicies отдаёт исходный текст.
    // Ред. № 3 закрыла это в самом тексте: до 5 лет бесплатно, 5–11 по
    // детскому тарифу, с 12 — по взрослому (п. 5.1.7).
    const body = JSON.stringify(policies.find((p) => p.slug === "public-offer"));
    expect(body).toContain("дети от 5 до 11 лет включительно");
    expect(body).toContain("гости от 12 лет и старше размещаются по взрослому тарифу");
    expect(body).not.toContain("от 4 до 12 лет");
  });

  it("оферта не называет сумм доплат — они только в прайсе сайта", () => {
    // Ред. № 3 вписывала суммы в п. 5.1.7, и их приходилось сверять с
    // pricing.ts. Ред. № 4 отсылает к Сайту и Прейскуранту — второй цены за
    // одно место нет (п. 2.8).
    const body = JSON.stringify(policies.find((p) => p.slug === "public-offer"));
    expect(body).toContain("размеры доплат за дополнительных гостей публикуются на Сайте");
    expect(body).not.toContain(`${money(extraGuestPricing.child)} сум за ребёнка`);
  });

  it("прайс сайта говорит то же самое", () => {
    expect(extraGuestPricing.freeThroughAge).toBe(4);
    expect(extraGuestPricing.childFrom).toBe(5);
    expect(extraGuestPricing.adultFromAge).toBe(12);
  });
});

describe("акции", () => {
  it("метки акций совпадают с визиткой", () => {
    // slug уходит в utm_content и на сайте, и в визитке из шапки Instagram —
    // иначе статистика по одной и той же акции разъедется на два счётчика.
    // «chalet-october» пока только на сайте (оператор, 30.09.2026: «на сайт»).
    // «all-inclusive» и «slow-weekend» сняты 29.10.2026 — и с визитки тоже.
    // «new-year-package» и «early-booking» — зимний прайс владельца (01.12.2026).
    expect(promotions.map((p) => p.slug)).toEqual(["new-year-package", "early-booking", "2plus1", "chalet-october", "birthday"]);
  });

  it("цифра на стикере совпадает с цифрой акции", () => {
    // Стикер рисуется из текста `sticker.label`, а скидка считается из
    // `discount.percent`, — поменяли одно, забыли другое, и на карточке
    // «−25%» рядом с расчётом на 20%. Бейдж тоже должен начинаться с неё же.
    for (const p of promotions) {
      if (!p.sticker) continue;
      if (p.discount) expect(p.sticker.label).toBe(`−${p.discount.percent}%`);
      if (/^−\d+%$/.test(p.sticker.label)) {
        for (const lang of ["ru", "uz", "en"] as const) expect(p.badge[lang].startsWith(p.sticker.label)).toBe(true);
        for (const lang of ["ru", "uz", "en"] as const) expect(p.title[lang]).toContain(p.sticker.label.replace("−", ""));
      }
    }
  });

  it("связь акций объяснена на обеих карточках, а не в одной", () => {
    // Официальные условия оператора (пост от 08.09.2026): «Не суммируется с
    // тарифом „Всё включено“». Сайт какое-то время утверждал обратное — что
    // питание в «2+1» входит и платить за него не надо. Это обещание еды,
    // которой в акции нет: гость приезжает за полным пансионом, а отель его
    // не закладывал.
    //
    // Связь гость должен видеть на той карточке, которую открыл, — иначе
    // выяснять её придётся на ресепшене, когда деньги уже уплачены.
    const byslug = (s: string) => promotions.find((p) => p.slug === s)!;
    // С 30.09.2026 — одной фразой у всех акций, без перекрёстных ссылок
    // («убрать тавтологию»).
    for (const p of promotions) {
      expect(p.terms.ru, p.slug).toContain("Не суммируется с другими акциями и специальными предложениями");
    }
    expect(JSON.stringify(promotions)).not.toContain("питание уже входит");
  });

  it("у каждой акции есть условия на всех трёх языках", () => {
    for (const promo of promotions) {
      for (const locale of ["ru", "uz", "en"] as const) {
        expect(promo.terms[locale].length, `${promo.slug}/${locale}`).toBeGreaterThan(0);
      }
    }
  });

  it("ИИ знает про акции — иначе пообещает скидку, которой нет", () => {
    // Дата явно: брифинг зависит от сроков акций, и на реальных часах тест
    // начал бы падать сам собой, когда кончится последний заезд.
    const text = venueFacts(undefined, "2026-09-24");
    expect(text).toContain("«2+1»");
    // По официальным условиям питание в «2+1» НЕ входит. Если бот скажет
    // обратное, гость приедет за бесплатным пансионом — и будет прав, потому
    // что так ему ответил сайт.
    expect(text).toContain("НЕ суммируется");
    expect(text).not.toContain("ВХОДИТ в акцию");
  });

  it("в октябре ИИ знает «2+1» и «−20%», а «Всё включено» и «Выходной без спешки» — сняты", () => {
    // «2+1» снята владельцем 01.12.2026 — срок 30.11, в октябре бот её ещё
    // знает со сроком. Две акции сняты 29.10.2026: бот говорит, что их нет.
    const october = venueFacts(undefined, "2026-10-29");
    expect(october).toContain("«2+1» — оплачиваются 2 ночи");
    expect(october).toContain("СРОК: действует до 30 ноября");
    expect(october).toContain("«−20% на Chalet весь ноябрь»");
    expect(october).toContain("«Всё включено» и «Выходной без спешки» СНЯТЫ");
    for (const text of [october, venueCore()]) {
      expect(text).not.toMatch(/трёхразовое питание|поздний выезд в воскресенье/i);
    }
  });

  it("с 01.12.2026 «2+1» снята: бот её не предлагает и говорит, что акции нет", () => {
    const december = venueFacts(undefined, "2026-12-01");
    expect(december).not.toContain("«2+1» — оплачиваются 2 ночи");
    expect(december).toContain("«2+1» (третья ночь в подарок) СНЯТА");
    expect(december).toContain("«Новогодний пакет в горах»");
    expect(december).toContain("«Раннее бронирование»");
  });

  it("ИИ знает «−20% на Chalet» в ноябре и не суммирует её с другими", () => {
    const october = venueFacts(undefined, "2026-10-05");
    expect(october).toContain("«−20% на Chalet весь ноябрь»");
    expect(october).toContain("в ноябре");
    expect(october).toContain("Действует до 30 ноября");
    expect(october).toContain("3 000 000 → 2 400 000 сум за ночь");
    expect(october).toContain("НЕ суммируется с другими акциями");
    // Владелец продлил акцию на ноябрь (30.10.2026): в ноябре бот её знает,
    // с декабря — не предлагает.
    expect(venueFacts(undefined, "2026-11-30")).toContain("«−20% на Chalet весь ноябрь»");
    expect(venueFacts(undefined, "2026-12-01")).not.toContain("−20% на Chalet");
  });

  it("ИИ считает цену «2+1» за домик: шале на четверых, а не «на двоих»", () => {
    // Раньше брифинг говорил «цена акции — на ДВОИХ, сверх двоих доплата» —
    // и бот брал бы доплату с третьего и четвёртого гостя шале, в которое
    // четверо входят по тарифу. Дата — сентябрьская, пока акция шла.
    const text = venueFacts(undefined, "2026-09-24");
    expect(text).toContain("шале на 4 гостей");
    expect(text).toContain("глэмпинг на 2 гостей");
    expect(text).toContain("от 500 000 сум с человека за ночь");
    expect(text).not.toContain("на ДВОИХ");
  });
});

describe("закрытый бассейн не обещают на главной", () => {
  it("тексты главной не говорят «бассейн включён», пока он закрыт", () => {
    // Фотографии воды с главной убрали 05.09.2026, но обещание оставалось
    // текстом — а текст хуже: его читают все и запоминают дословно.
    if (!poolClosure.closed) return;
    const home = JSON.stringify([dictionaries.ru.home, dictionaries.uz.home, dictionaries.en.home, homeShowcase]);
    expect(home).not.toContain("Бассейн включён в проживание");
    expect(home).not.toMatch(/Basseyn ya(?:sh|ş)a(?:sh|ş) narxiga kiritilgan/);
    expect(home).not.toContain("The pool comes with every stay");
  });

  it("вариант с бассейном сохранён — вернётся вместе с сезоном", () => {
    // Удалить фразу насовсем значило бы писать её заново в мае.
    expect(dictionaries.ru.home.heroChipsPool).toContain("Бассейн включён");
  });
});

describe("площади домиков — владелец, 12.11.2026 и 14.12.2026", () => {
  /*
   * 12.11.2026 владелец: «глэмпинг = 32, шале = 41, убери размер террасы». До
   * этого стояли цифры с чертежа оператора: шале 91 м² (комнаты 16,0 + 16,0 +
   * 38,4 + 4,7 + 4,7 = 79,8) и терраса 42 м², глэмпинг 32 м² и терраса 15 м².
   * 14.12.2026 владелец: «шале он ж не 41 м» — выбрал 91 м², как на чертеже и
   * как говорят гостям менеджеры. Террасы по-прежнему без размера, комнаты
   * шале — без метража: 79,8 по комнатам с 91 не сходится.
   */
  it("глэмпинг 32 м², шале 91 м²", () => {
    expect(rooms.find((r) => r.slug === "glamping")?.size).toEqual({ ru: "32 м²", uz: "32 m²", en: "32 m²" });
    expect(rooms.find((r) => r.slug === "cottage")?.size).toEqual({ ru: "91 м²", uz: "91 m²", en: "91 m²" });
  });

  it("41 м² у шале не осталось нигде: ни на сайте, ни в ответах ИИ", () => {
    const texts = [JSON.stringify(rooms), JSON.stringify(faqItems()), JSON.stringify(homeShowcase), JSON.stringify(knowledge), venueFacts(), venueCore()];
    for (const t of texts) expect(t).not.toMatch(/\b41\s*(м²|m²)/);
    expect(venueFacts()).toMatch(/Шале[^\n]*площадь 91 м²/);
    expect(venueCore()).toMatch(/Шале[^\n]*91 м²/);
  });

  it("размера террасы и старых площадей нет ни в карточках, ни в ответах ИИ", () => {
    const texts = [JSON.stringify(rooms), venueFacts(), venueCore()];
    for (const t of texts) {
      // Обратные слэши здесь однажды потерялись при правке через heredoc
      // (`s*d` вместо `\s*\d`) — проверка искала буквы «s» и «d» и ловила
      // имя кадра yurtBedTerraceDoor. Регулярка восстановлена 10.12.2026.
      expect(t).not.toMatch(/(42|35|15)\s*(м²|m²)/);
      expect(t).not.toMatch(/террас[аы]\s*\d|\d+\s*(м²|m²)\s*(li\s*)?terras|terrace\s*\d|\d+\s*m²\s*terrace/i);
    }
  });

  it("шале: комнаты без метража, который спорил бы с 91 м²", () => {
    const chalet = rooms.find((r) => r.slug === "cottage")!;
    const текст = [chalet.features.ru, chalet.features.uz, chalet.features.en].flat().join(" ");
    expect(текст).toContain("Спальня 1: двуспальная кровать 180×200");
    expect(текст).not.toMatch(/16[.,]0|38[.,]4|4[.,]7/);
  });
});

describe("прайс проживания по ночам — оператор, 24.09.2026", () => {
  it("совпадает с объявленными ценами", () => {
    expect(stayNightRates.glamping).toEqual({ sunThu: 1_500_000, fri: 1_650_000, sat: 1_800_000 });
    expect(stayNightRates.cottage).toEqual({ sunThu: 3_000_000, fri: 3_300_000, sat: 3_600_000 });
  });

  it("ночь на воскресенье — будничная, пятница и суббота — каждая своя", () => {
    // 24.09.2026 — четверг. Полосы — не выходные дневных услуг (пт, сб, вс):
    // перепутать их значит поставить воскресенью цену пятницы.
    expect(stayNightBand("2026-09-24")).toBe("sunThu"); // чт
    expect(stayNightBand("2026-09-25")).toBe("fri");
    expect(stayNightBand("2026-09-26")).toBe("sat");
    expect(stayNightBand("2026-09-27")).toBe("sunThu"); // вс
    expect(stayNightBand("2026-09-28")).toBe("sunThu"); // пн
  });

  it("выгода «2+1» равна будничной ночи — иначе расчёт акции врёт", () => {
    // Все три схемы акции (Вс→Ср, Пн→Чт, Вт→Пт) ложатся на ночи Вс–Чт,
    // поэтому бесплатная ночь стоит ровно будничную цену. Кто поменяет одно
    // без другого, получит таблицу «3 ночи без акции» с чужими числами.
    const promo = promotions.find((p) => p.slug === "2plus1")!;
    expect(promo.savings?.map((s) => s.amount)).toEqual([
      stayNightRates.glamping.sunThu,
      stayNightRates.cottage.sunThu,
    ]);
  });
});

describe("поздний выезд — Роман, 05.10.2026", () => {
  it("одна фраза на трёх языках: до 18:00, 50 % тарифа на день заезда", () => {
    expect(lateCheckOutNote.ru).toContain("до 18:00 — 50 % тарифа на день заезда");
    expect(lateCheckOutNote.uz).toContain("18:00 gaça");
    expect(lateCheckOutNote.en).toContain("until 18:00 costs 50% of the check-in day's rate");
  });

  it("вопросы перед поездкой называют её рядом с часами заезда и выезда", () => {
    for (const locale of ["ru", "uz", "en"] as const) {
      const all = faqItems().map((i) => i.answer[locale]).join("\n");
      expect(all, locale).toContain(lateCheckOutNote[locale]);
    }
  });
});
