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
    it(`${locale}: плашка — три случая с числами из констант, полный текст — в окне`, () => {
      const t = bookingTermsCopy[locale];
      const { container } = render(<BookingTermsNotice locale={locale} variant="booking" />);
      const plate = container.querySelector("[data-refund-summary]");
      expect(plate).not.toBeNull();
      expect(plate!.closest("dialog")).toBeNull();
      expect(plate!.querySelectorAll("ol > li")).toHaveLength(3);
      const plateText = plate!.textContent ?? "";
      expect(plateText).toContain(String(accommodationCancellation.fullRefundDays));
      expect(plateText).toContain(String(accommodationCancellation.earlyBookingDays));
      expect(plateText).toContain(t.refundExceptions);
      expect(plateText).toContain(t.refundWritten);
      // Длинные пункты на виду больше не стоят — только в окне.
      const dialog = container.querySelector("dialog");
      expect(dialog).not.toBeNull();
      for (const line of t.refundLines) {
        expect(plateText).not.toContain(line);
        expect(dialog!.textContent).toContain(line);
      }
      expect(dialog!.querySelector(`a[href="/${locale}/legal/payment-refund"]`)).not.toBeNull();
    });
  }

  it("сводка на плашке не расходится с полным текстом (оферта ред. № 4)", () => {
    const { ru, uz, en } = bookingTermsCopy;
    // Праздники — вне общих правил при любом сроке.
    expect(ru.refundExceptions).toMatch(/праздни/);
    expect(uz.refundExceptions).toMatch(/bayram/);
    expect(en.refundExceptions).toMatch(/holiday/);
    // Ночь Сб→Вс с ред. № 4 — общее правило: на плашке исключением её нет,
    // а в полном тексте она названа прямо, чтобы гость не гадал.
    expect(ru.refundExceptions).not.toMatch(/суббот/);
    expect(uz.refundExceptions).not.toMatch(/(?:sh|ş)anba/);
    expect(en.refundExceptions).not.toMatch(/Saturday/);
    expect(ru.refundLines[0]).toMatch(/с субботы на воскресенье/);
    expect(uz.refundLines[0]).toMatch(/şanbadan yakşanbaga/);
    expect(en.refundLines[0]).toMatch(/Saturday-to-Sunday/);
    // Ступени «48 часов» и частичного удержания больше нет.
    for (const t of [ru, uz, en]) {
      const all = JSON.stringify(t);
      expect(all).not.toMatch(/48/);
      expect(all).not.toMatch(/не более \d+ %|ko'pi bilan|köpi bilan|Up to \d+%/);
    }
    // Раннее бронирование: без возврата, только перенос.
    expect(ru.refundSteps[1].when).toMatch(/Раннее бронирование/);
    expect(ru.refundSteps[1].what).toMatch(/Не возвращается.*перенести/);
    expect(uz.refundSteps[1].what).toMatch(/Qaytarilmaydi.*köçiriş mumkin/);
    expect(en.refundSteps[1].what).toMatch(/Not refunded.*moved/);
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
  const lines = [ru.firstBooking, ru.contactBooking, ...ru.lines, ...ru.refundLines];

  for (const [name, text] of Object.entries({ venueCore: venueCore(), venueFacts: venueFacts() })) {
    it(`${name}() содержит каждую строку блока дословно`, () => {
      for (const line of lines) expect(text, line).toContain(line);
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
      for (const line of bookingTermsCopy[locale].refundLines.slice(0, 3)) expect(all).toContain(line);
    });
  }
});
