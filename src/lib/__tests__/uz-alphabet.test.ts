import { describe, expect, it } from "vitest";
import { oldUzbekWords, toNewUzbek, toOldUzbek } from "@/lib/uz-alphabet";

/** Новый узбекский алфавит (закон O'RQ-1184 от 21.10.2026): ö ğ ş ç. */
describe("toNewUzbek", () => {
  it.each([
    ["O'zbekiston", "Özbekiston"],
    ["Toshkent shahri", "Toşkent şahri"],
    ["Chimyon tog'lari", "Çimyon toğlari"],
    ["qo'ng'iroq qiling", "qönğiroq qiling"],
    ["kecha", "keça"],
    ["Chiqish 12:00 gacha", "Çiqiş 12:00 gaça"],
    // заглавные целиком
    ["O'ZBEKISTON", "ÖZBEKISTON"],
    ["SHALE", "ŞALE"],
    ["MChJ", "MÇJ"],
    // апостроф пишут по-разному
    ["oʻzbek", "özbek"],
    ["o‘zbek", "özbek"],
    ["o’zbek", "özbek"],
    ["gʻisht", "ğişt"],
    ["o`n", "ön"],
    // gʻ в конце слова
    ["Chimyon tog'.", "Çimyon toğ."],
    ["bog', tog' va", "boğ, toğ va"],
  ])("%s → %s", (from, to) => {
    expect(toNewUzbek(from)).toBe(to);
  });

  it("ng остаётся ng, знак tutuq — на месте", () => {
    expect(toNewUzbek("tong, keng, ming")).toBe("tong, keng, ming");
    expect(toNewUzbek("ma'lumot, ta'lim, san'at, sun'iy")).toBe("ma'lumot, ta'lim, san'at, sun'iy");
    expect(toNewUzbek("maʼlumot")).toBe("maʼlumot");
  });

  it("s и h через апостроф — не ş (Is'hoq)", () => {
    expect(toNewUzbek("Is'hoq")).toBe("Is'hoq");
  });

  it("апостроф-кавычку после o не принимает за букву", () => {
    expect(toNewUzbek("'Kakao' kafesi")).toBe("'Kakao' kafesi");
  });

  it("не трогает ссылки, почту, @ники, домены", () => {
    expect(toNewUzbek("[bron qilish](/uz/bron)")).toBe("[bron qiliş](/uz/bron)");
    expect(toNewUzbek("Batafsil: https://chimgandarbaza.uz/uz/legal/payment-refund — shu yerda")).toBe(
      "Batafsil: https://chimgandarbaza.uz/uz/legal/payment-refund — şu yerda",
    );
    expect(toNewUzbek("Telegram @chimgandarbaza orqali yozing")).toBe("Telegram @chimgandarbaza orqali yozing");
    expect(toNewUzbek("pochta: reservations@chimgandarbaza.uz")).toBe("poçta: reservations@chimgandarbaza.uz");
    expect(toNewUzbek("chimgandarbaza.uz saytida")).toBe("chimgandarbaza.uz saytida");
    expect(toNewUzbek("[aloqa](/uz/contact) yoki [+998 70 176 00 11](tel:+998701760011)")).toBe(
      "[aloqa](/uz/contact) yoki [+998 70 176 00 11](tel:+998701760011)",
    );
  });

  it("не трогает бренды, зарегистрированное имя и номер стандарта", () => {
    expect(toNewUzbek("CHIMGAN DARBAZA — Chimyon tog'larida")).toBe("CHIMGAN DARBAZA — Çimyon toğlarida");
    expect(toNewUzbek("Chimgan Darbazaga kelish")).toBe("Chimgan Darbazaga keliş");
    expect(toNewUzbek("«Sazanchik» restorani")).toBe("«Sazanchik» restorani");
    expect(toNewUzbek("«YOSHLAR SPORT VA SOGLOMLASHTIRISH» MChJ")).toBe("«YOSHLAR SPORT VA SOGLOMLASHTIRISH» MÇJ");
    expect(toNewUzbek("O'z MSt 958:2026 standarti")).toBe("O'z MSt 958:2026 standarti");
    expect(toNewUzbek("Booking'da ham bor, check-in 15:00")).toBe("Booking'da ham bor, check-in 15:00");
  });

  it("повторный вызов ничего не меняет", () => {
    const once = toNewUzbek("Oldindan to'lov to'liq qaytariladi — shanbadan yakshanbaga o'tar kecha ham.");
    expect(toNewUzbek(once)).toBe(once);
    expect(once).toBe("Oldindan tölov töliq qaytariladi — şanbadan yakşanbaga ötar keça ham.");
  });

  it("русский и английский текст не меняет", () => {
    const ru = "Шале и глэмпинг — бронирование онлайн";
    expect(toNewUzbek(ru)).toBe(ru);
  });
});

describe("toOldUzbek и oldUzbekWords", () => {
  it("обратный перевод точен для текста со старым апострофом", () => {
    const s = "Toshkentdan Chimyonga yo'l — shu yerda. Bog' va tog'lar.";
    expect(toOldUzbek(toNewUzbek(s))).toBe(s);
  });

  it("находит только слова, записанные по-старому", () => {
    expect(oldUzbekWords("Özbekiston, Toşkent — shahar va tog'")).toEqual(["shahar", "tog'"]);
    expect(oldUzbekWords("CHIMGAN DARBAZA, @chimgandarbaza, /uz/nomera/chalet")).toEqual([]);
  });
});
