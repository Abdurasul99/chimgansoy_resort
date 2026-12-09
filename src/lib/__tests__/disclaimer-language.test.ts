import { describe, expect, it } from "vitest";
import { DISCLAIMER, languageDirective, matchDisclaimerLanguage, replyLanguage, uzWithholdingWording } from "@/lib/ai-context";

/**
 * Оговорка «Я могу ошибаться…» — на языке ответа.
 *
 * Живая проверка 04.12.2026: узбекский ответ про отмену закончился английской
 * «I may be wrong — the administrator will confirm…». В подсказке оговорка дана
 * на трёх языках, и модель взяла не ту.
 */
describe("оговорка — на языке ответа", () => {
  it("английская оговорка в узбекском ответе заменяется узбекской", () => {
    const reply = `Ha, oldindan to'lov to'liq qaytariladi.\n${DISCLAIMER.en}`;
    expect(matchDisclaimerLanguage(reply, "uz")).toBe(`Ha, oldindan to'lov to'liq qaytariladi.\n${DISCLAIMER.uz}`);
  });

  it("русская в английском, в кавычках и без ссылки — тоже", () => {
    const reply = "Check-in is at 15:00.\n«Я могу ошибаться — точную информацию подтвердит администратор»";
    expect(matchDisclaimerLanguage(reply, "en")).toBe(`Check-in is at 15:00.\n${DISCLAIMER.en}`);
  });

  it("верная оговорка и ответ без оговорки не меняются", () => {
    const ru = `Заезд с 15:00.\n${DISCLAIMER.ru}`;
    expect(matchDisclaimerLanguage(ru, "ru")).toBe(ru);
    expect(matchDisclaimerLanguage("Заезд с 15:00.", "ru")).toBe("Заезд с 15:00.");
  });

  it("«Для уточнения можно позвонить: [номер]» своими словами — точная строка владельца (прод, 09.12.2026)", () => {
    const reply = "Шале — 3 400 000 сум за ночь.\nДля уточнения можно позвонить: [+998 70 176 00 11](tel:+998701760011)";
    expect(matchDisclaimerLanguage(reply, "ru")).toBe(`Шале — 3 400 000 сум за ночь.\n${DISCLAIMER.ru}`);
  });

  it("на немецком и прочих не трогаем — перевода у нас нет", () => {
    const de = `Check-in ab 15 Uhr.\n${DISCLAIMER.en}`;
    expect(matchDisclaimerLanguage(de, "other")).toBe(de);
  });

  it("язык ответа определяется так же, как в указании модели", () => {
    const cases: Array<[string, "ru" | "uz" | "en", string]> = [
      ["Kirishdan 6 kun oldin bekor qilsam pul qaytadimi?", "ru", "uz"],
      ["Отменяю за сутки до заезда, что вернут?", "uz", "ru"],
      ["Is the pool open?", "ru", "en"],
      ["Hallo, gibt es Zimmer frei?", "ru", "other"],
      ["20.12", "uz", "uz"],
      // Узбекские вопросы без o‘/g‘ — по словам и окончанию -mi.
      ["Basseyn ishlayaptimi?", "ru", "uz"],
      ["Shale kerakmi yoki glemping?", "en", "uz"],
      ["Bronni qanday bekor qilaman?", "ru", "uz"],
      // Английский не должен стать узбекским из-за похожих окончаний.
      ["We are flying from Miami, do you have a room?", "uz", "en"],
      ["Do you serve ham at breakfast?", "uz", "en"],
      ["Coming from Jordan by sedan, is parking free?", "uz", "en"],
    ];
    for (const [text, locale, lang] of cases) {
      expect(replyLanguage(text, locale)).toBe(lang);
    }
    // Согласованность с указанием модели: узбекский — узбекское указание и т. д.
    expect(languageDirective(cases[0][0], "ru")).toMatch(/O'ZBEK/);
    expect(languageDirective(cases[2][0], "ru")).toMatch(/ENGLISH/);
  });

  // 07.12.2026: сайт перешёл на новую латиницу, гость может писать ö ğ ş ç.
  // У турецкого тоже есть ş и ğ, у немецкого — ö, у французского — ç.
  it("узбекский новыми буквами — узбекский; турецкий, немецкий, французский — нет", () => {
    const cases: Array<[string, "ru" | "uz" | "en", string]> = [
      ["Kirişdan 6 kun oldin bekor qilsam pul qaytadimi?", "ru", "uz"],
      ["Çiqiş vaqti qaçon?", "en", "uz"],
      ["Şalening narxi qança?", "ru", "uz"],
      ["Tömorqa bormi?", "en", "uz"],
      // 09.12.2026: не узнавались — служебные ответы бота шли по-английски.
      ["bronni köçirmoqçiman", "ru", "uz"],
      ["rasm yuboring", "ru", "uz"],
      ["administratorni chaqiring", "ru", "uz"],
      ["qayerdasizlar", "ru", "uz"],
      ["manzil", "ru", "uz"],
      ["Oda fiyatı ne kadar? Çok güzel görünüyor", "uz", "other"],
      ["Ist das Zimmer schön?", "uz", "other"],
      ["Ça coûte combien?", "uz", "other"],
    ];
    for (const [text, locale, lang] of cases) {
      expect(replyLanguage(text, locale), text).toBe(lang);
    }
    expect(languageDirective("Çiqiş vaqti qaçon?", "en")).toMatch(/O'ZBEK/);
  });

  // 08.12.2026 владелец заменил «Я могу ошибаться…» на «Для полного уточнения
  // можете позвонить на номер …». Старая фраза ещё в истории чатов и в
  // привычках модели — она тоже заменяется новой.
  it("новая строка с телефоном: старая фраза и чужой язык — заменяются новой", () => {
    expect(DISCLAIMER.ru).toBe("Для полного уточнения можете позвонить на номер [+998 70 176 00 11](tel:+998701760011)");
    expect(matchDisclaimerLanguage("Шале — 3 400 000 сум.\nЯ могу ошибаться — уточните у администратора.", "ru")).toBe(
      `Шале — 3 400 000 сум.\n${DISCLAIMER.ru}`,
    );
    expect(matchDisclaimerLanguage(`Shale — 3 400 000 söm.\n${DISCLAIMER.ru}`, "uz")).toBe(`Shale — 3 400 000 söm.\n${DISCLAIMER.uz}`);
    expect(matchDisclaimerLanguage("Chalet — 3,400,000 UZS.\nTo'liq ma'lumot uchun +998 70 176 00 11 raqamiga qo'ng'iroq qiling", "en")).toBe(
      `Chalet — 3,400,000 UZS.\n${DISCLAIMER.en}`,
    );
    // «Для полного уточнения меню» без звонка — обычная фраза, не трогаем.
    const menu = "Для полного уточнения меню загляните на страницу ресторана.";
    expect(matchDisclaimerLanguage(menu, "ru")).toBe(menu);
  });

  it("узбекскую оговорку в чужом ответе находит и в новом написании", () => {
    const reply = `The pool is closed.\nMen xato qilişim mumkin — aniq ma'lumotni administrator tasdiqlaydi`;
    expect(matchDisclaimerLanguage(reply, "en")).toBe(`The pool is closed.\n${DISCLAIMER.en}`);
  });
});

describe("по-узбекски — без «ko'pi bilan» (оферта ред. № 4: предоплата не возвращается целиком)", () => {
  it("«ko'pi bilan 50 % ushlab qolinadi» — «не более» убрано (аудит 09.12.2026)", () => {
    expect(uzWithholdingWording("ko'pi bilan 50 foizi ushlab qolinadi")).toBe("50 foizi ushlab qolinadi");
    expect(uzWithholdingWording("ko‘pi bilan 50 % ushlab qolinadi")).toBe("50 % ushlab qolinadi");
    expect(uzWithholdingWording("Kelinmasa, köpi bilan 50 % uşlab qolinadi.")).toBe("Kelinmasa, 50 % uşlab qolinadi.");
  });

  it("сам ничего не дописывает; «ko'pi bilan» не про удержание — не трогает", () => {
    const plain = "birinchi kechaning tarifidan 50 % ushlab qolinadi";
    expect(uzWithholdingWording(plain)).toBe(plain);
    const other = "Uyçada ko'pi bilan 3 mehmon. Erta bron: 15 % chegirma.";
    expect(uzWithholdingWording(other)).toBe(other);
  });
});
