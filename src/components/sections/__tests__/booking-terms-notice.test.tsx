import { act, fireEvent, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BookingTermsNotice } from "../BookingTermsNotice";
import { bookingTermsCopy } from "@/content/booking-terms";
import { faqItems } from "@/content/faq";
import { accommodationCancellation, stayRules } from "@/content/pricing";
import { poolClosure } from "@/content/pool-closure";
import { topchanClosure } from "@/content/topchan-closure";
import { venueCore, venueFacts } from "@/lib/venue-facts";
import { venueTopic } from "@/lib/venue-topics";
import { REFUND_LINK_LABEL, buildSystemPrompt } from "@/lib/ai-context";

const LOCALES = ["ru", "uz", "en"] as const;

/**
 * Блок «Важно перед бронированием» — то, что гость читает перед оплатой.
 *
 * 23.10.2026 в нём не было ни часа на оплату, ни правил отмены, а ИИ на
 * «правила возврата» отвечал своим списком. Тесты держат три места вместе:
 * блок, сводку консьержа и FAQ.
 */
describe("блок условий брони", () => {
  for (const locale of LOCALES) {
    it(`${locale}: называет срок на оплату, долю предоплаты и правила отмены из констант`, () => {
      const all = [...bookingTermsCopy[locale].lines, ...bookingTermsCopy[locale].refundLines].join(" ");
      expect(all).toContain(stayRules.prepayWithin[locale]);
      expect(all).toContain(String(stayRules.prepayShare * 100));
      expect(all).toContain(String(accommodationCancellation.fullRefundDays));
      expect(all).toContain(String(accommodationCancellation.earlyBookingDays));
      expect(all).toContain(stayRules.checkIn);
    });

    it(`${locale}: на странице бронирования показывает правила отмены, а не только ссылку`, () => {
      const { container } = render(<BookingTermsNotice locale={locale} variant="booking" />);
      const text = container.textContent ?? "";
      expect(text).toContain(bookingTermsCopy[locale].refundTitle);
      for (const line of bookingTermsCopy[locale].refundLines) expect(text).toContain(line);
      expect(container.querySelector(`a[href="/${locale}/legal/payment-refund"]`)).not.toBeNull();
    });

    // 04.12.2026, Роман: на виду — плашка с общими значениями, всё остальное — в окне.
    // 18.12.2026, черновик владельца: на плашке пять случаев.
    it(`${locale}: плашка — пять случаев с числами из констант, полный текст — в окне`, () => {
      const t = bookingTermsCopy[locale];
      const { container } = render(<BookingTermsNotice locale={locale} variant="booking" />);
      const plate = container.querySelector("[data-refund-summary]");
      expect(plate).not.toBeNull();
      expect(plate!.closest("dialog")).toBeNull();
      expect(plate!.querySelectorAll("ol > li")).toHaveLength(5);
      const plateText = plate!.textContent ?? "";
      expect(plateText).toContain(String(accommodationCancellation.fullRefundDays));
      expect(plateText).toContain(String(accommodationCancellation.partialRefundHours));
      expect(plateText).toContain(String(accommodationCancellation.earlyBookingDays));
      expect(plateText).toContain(t.refundWritten);
      expect(container.textContent).toContain(t.refundIntro);
      // Длинные пункты на виду больше не стоят — только в окне.
      const dialog = container.querySelector("dialog");
      expect(dialog).not.toBeNull();
      for (const line of t.refundLines) {
        expect(plateText).not.toContain(line);
        expect(dialog!.textContent).toContain(line);
      }
      expect(dialog!.querySelector(`a[href="/${locale}/legal/payment-refund"]`)).not.toBeNull();
    });

    it(`${locale}: туристский сбор — в блоке на странице бронирования, с живым числом`, () => {
      const t = bookingTermsCopy[locale];
      const { container } = render(<BookingTermsNotice locale={locale} variant="booking" levy={44_000} />);
      const text = container.textContent ?? "";
      expect(text).toContain(t.taxTitle);
      for (const line of t.taxLines("44\u00a0000")) expect(text).toContain(line);
      // Под формой заявки и без числа — раздела нет.
      const request = render(<BookingTermsNotice locale={locale} />).container.textContent ?? "";
      expect(request).not.toContain(t.taxTitle);
    });
  }

  it("порядок строк — как в черновике владельца 18.12.2026", () => {
    const t = bookingTermsCopy.ru;
    const { container } = render(<BookingTermsNotice locale="ru" variant="booking" />);
    const items = [...container.querySelectorAll("[data-terms-notice] > ul > li")].map((li) => li.textContent);
    expect(items).toEqual([t.firstBooking, ...t.bookingLines, t.contactBooking]);
    expect(t.firstBooking).toBe("Бронь действительна только после поступления оплаты.");
    expect(t.bookingLines[0]).toBe("При бронировании через сайт оплачивается 100 % стоимости брони.");
    expect(t.bookingLines[1]).toMatch(/^При бронировании через Telegram или WhatsApp предоплата — 50 % стоимости брони, включая доплату за дополнительных гостей/);
    expect(t.refundIntro).toBe("Срок считается от 15:00 дня заезда. Удержание считается от внесённой суммы.");
  });

  it("сводка на плашке не расходится с полным текстом (Политика возврата ред. № 2)", () => {
    const { ru, uz, en } = bookingTermsCopy;
    // Лестница: 5 суток — полностью; до 48 часов — 50 %; позже и неявка — 100 %.
    expect(ru.refundSteps.map((s) => s.what)).toEqual([
      "Внесённая сумма возвращается полностью",
      "Удерживается 50 % внесённой суммы",
      "Удерживается 100 % внесённой суммы",
      expect.stringMatching(/^Бесплатной отмены нет, удерживается 100 % внесённой суммы; даты можно перенести/),
      "Без возврата и без переноса при любом сроке",
    ]);
    expect(ru.refundSteps[1].when).toMatch(/Менее 5 суток, но не позднее чем за 48 часов/);
    expect(ru.refundLines[2]).toMatch(/Менее чем за 5 суток, но не позднее чем за 48 часов до заезда — удерживается 50 %/);
    expect(uz.refundLines[2]).toMatch(/48 soat qolganda — kiritilgan summaning 50 foizi uşlab qolinadi/);
    expect(en.refundLines[2]).toMatch(/at least 48 hours before arrival — 50% of the amount paid is kept/);
    // Удержание — от внесённой суммы; через сайт это вся оплата.
    expect(ru.refundLines[0]).toMatch(/через сайт это вся оплаченная сумма \(100 %\)/);
    // Праздники — официальные праздники и 31.12–10.01.
    expect(ru.refundSteps[4].when).toMatch(/официальные праздники Узбекистана и период с 31 декабря по 10 января/);
    expect(uz.refundSteps[4].when).toMatch(/bayram/);
    expect(en.refundSteps[4].when).toMatch(/31 December – 10 January/);
    // Ночь Сб→Вс — общее правило, названа прямо.
    expect(ru.refundLines[1]).toMatch(/с субботы на воскресенье/);
    expect(uz.refundLines[1]).toMatch(/şanbadan yakşanbaga/);
    expect(en.refundLines[1]).toMatch(/Saturday-to-Sunday/);
    // Раннее бронирование: 100 %, только перенос.
    expect(ru.refundSteps[3].when).toMatch(/Раннее бронирование/);
    expect(uz.refundSteps[3].what).toMatch(/100 foizi uşlab qolinadi.*köçiriş mumkin/);
    expect(en.refundSteps[3].what).toMatch(/100% of the amount paid is kept.*moved/);
    // Письменно — те же каналы, что в полном тексте; возврат — лично в офисе.
    for (const t of [ru, uz, en]) {
      expect(t.refundWritten).toMatch(/Telegram/);
      expect(t.refundWritten).toMatch(/WhatsApp/);
      expect(t.refundLines.at(-2)).toMatch(/Telegram @chimgandarbaza/);
    }
    expect(ru.refundLines.at(-1)).toMatch(/лично в офисе в Ташкенте: улица Моштабиб, 7/);
    expect(uz.refundLines.at(-1)).toMatch(/Moştabib köçasi, 7/);
    expect(en.refundLines.at(-1)).toMatch(/7 Moshtabib Street/);
  });

  it("кнопка и нажатие на плашку открывают окно, «Понятно» закрывает", () => {
    const { container, getByRole } = render(<BookingTermsNotice locale="ru" variant="booking" />);
    const dialog = container.querySelector("dialog")!;
    expect(dialog.open).toBe(false);

    const more = getByRole("button", { name: bookingTermsCopy.ru.refundMore });
    expect(more.getAttribute("aria-haspopup")).toBe("dialog");
    expect(more.getAttribute("aria-controls")).toBe(dialog.id);
    act(() => fireEvent.click(more));
    expect(dialog.open).toBe(true);

    act(() => fireEvent.click(getByRole("button", { name: bookingTermsCopy.ru.refundDone, hidden: true })));
    expect(dialog.open).toBe(false);

    act(() => fireEvent.click(container.querySelector("[data-refund-summary] li")!));
    expect(dialog.open).toBe(true);
    act(() => fireEvent.click(getByRole("button", { name: bookingTermsCopy.ru.refundClose, hidden: true })));
    expect(dialog.open).toBe(false);
  });

  it("на странице бронирования не говорит про «заявку»: там оформляют бронь", () => {
    const { container } = render(<BookingTermsNotice locale="ru" variant="booking" />);
    expect(container.textContent).not.toMatch(/заявк/i);
  });

  it("под формой заявки по-прежнему говорит, что заявка — не бронь", () => {
    const { container } = render(<BookingTermsNotice locale="ru" />);
    expect(container.textContent).toContain(bookingTermsCopy.ru.first);
    expect(container.textContent).toContain(bookingTermsCopy.ru.refundTitle);
  });
});

describe("ИИ говорит то же, что блок", () => {
  const ru = bookingTermsCopy.ru;
  const lines = [ru.firstBooking, ru.contactBooking, ...ru.bookingLines, ru.first, ru.contact, ...ru.lines, ...ru.refundLines];
  // Подсказка консьержа (venueCore) — то, что видно на странице без окна «Все
  // условия отмены»: онлайн-бронь, начало заявки и плашка; полный текст — в
  // venueFacts (lookup_facts). Иначе подсказка не влезает в квоту Groq.
  const plate = [
    ru.firstBooking,
    ...ru.bookingLines,
    ru.contactBooking,
    ru.first,
    ru.contact,
    ru.refundIntro,
    ...ru.refundSteps.map((s) => `${s.when} — ${s.what.charAt(0).toLowerCase()}${s.what.slice(1)}.`),
    ru.refundWritten,
  ];

  for (const [name, text, need] of [
    ["venueCore", venueCore(), plate],
    ["venueFacts", venueFacts(), lines],
  ] as const) {
    it(`${name}() содержит каждую строку блока дословно`, () => {
      for (const line of need) expect(text, line).toContain(line);
    });

    it(`${name}() не перечисляет закрытые услуги в правилах возврата`, () => {
      const dayRule = text.split("\n").find((l) => /ДНЕВНЫЕ УСЛУГИ \(сейчас продаётся/.test(l)) ?? "";
      expect(dayRule).not.toBe("");
      const listed = dayRule.match(/\(сейчас продаётся: ([^)]*)\)/)?.[1] ?? "";
      if (poolClosure.closed) expect(listed).not.toMatch(/бассейн/);
      if (topchanClosure.closed) expect(listed).not.toMatch(/топчан/);
      expect(listed).toMatch(/тюбинг/);
    });
  }

  it("консьерж получает ссылку на правила отмены и возврата — с подписью на языке гостя", () => {
    for (const locale of LOCALES) {
      expect(buildSystemPrompt(locale)).toContain(`[${REFUND_LINK_LABEL[locale]}](/${locale}/legal/payment-refund)`);
    }
  });

  it("правила ответа не группируют закрытые услуги с работающими", () => {
    // Из «Цены ДНЕВНОГО отдыха (топчан, тюбинг, бассейн…)» модель собирала
    // «дневные услуги (тюбинг, топчан, бассейн)» в ответе про возврат.
    const prompt = buildSystemPrompt("ru");
    if (poolClosure.closed && topchanClosure.closed) {
      expect(prompt).not.toMatch(/\((топчан|бассейн), (тюбинг|топчан|бассейн)/);
    }
  });

  it("lookup_facts('policy') находит раздел отмены по его настоящему заголовку", () => {
    const policy = venueTopic("policy");
    expect(policy).toContain("ОТМЕНА — ПРОЖИВАНИЕ");
    expect(policy).toContain("ПЕРЕНОС ДАТ");
    expect(policy).toContain("ОТМЕНА — ДНЕВНЫЕ");
  });
});

describe("FAQ не называет предоплату за проживание невозвратной", () => {
  for (const locale of LOCALES) {
    it(locale, () => {
      const all = faqItems().map((i) => i.answer[locale]).join("\n");
      expect(all).not.toMatch(/Предоплата невозвратная|Oldindan (?:to'|tö)lov qaytarilmaydi\.|prepayment is non-refundable/);
      for (const line of bookingTermsCopy[locale].refundLines.slice(0, 6)) expect(all).toContain(line);
    });
  }
});
