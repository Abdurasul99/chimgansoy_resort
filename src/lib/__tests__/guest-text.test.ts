import { describe, expect, it } from "vitest";
import {
  cleanGuestText,
  fixKeyboardLayout,
  fixMixedScript,
  isRussianCyrillic,
  isRussianTranslit,
  isUzbekCyrillic,
  isUzbekLatin,
  plainUzbekCyrillic,
  toUzbekCyrillic,
  uzCyrillicStyle,
  uzCyrillicToLatin,
  uzLatinOnly,
} from "@/lib/guest-text";
import { languageDirective, replyLanguage } from "@/lib/ai-context";

/**
 * Владелец, 12.12.2026, по проверке бота: узбекский кириллицей, один алфавит в
 * ответе, ломаный текст (раскладка, буквы-двойники, транслит).
 */

describe("ответ по-русски кириллицей — не узбекский (прод 15.12.2026: «Ви забили кошелёк»)", () => {
  it.each([
    "Здравствуйте! Вы потеряли или забыли кошелёк на территории курорта? Пожалуйста, сразу позвоните нашему администратору.",
    "Сообщите цвет, приметы кошелька и где примерно вы могли его оставить.",
  ])("«%s» — русский", (text) => expect(isRussianCyrillic(text)).toBe(true));
  it.each([
    "Ваалайкум ассалом! Chimgan Darbaza дам олиш масканига хуш келибсиз. Сизга кандай ёрдам бера оламан?",
    "Эртага шале бўш, кеча — 3 400 000 сўм.",
    "Ertaga şale böş, keça — 3 400 000 söm.",
    "Потерял",
  ])("«%s» — не русский ответ", (text) => expect(isRussianCyrillic(text)).toBe(false));
});

describe("узбекский кириллицей", () => {
  it.each([
    "узбеча гапир",
    "Ўзбекча гапиринг",
    "Ассалому алайкум",
    "Эртага шале борми?",
    "Қанча туради?",
    "канча туради",
    "2 та катта 1 бола учун уйча керак",
    "Нархлар канака?",
    "бугун бўш жой борми",
  ])("«%s» — узбекский", (text) => {
    expect(isUzbekCyrillic(text)).toBe(true);
    expect(replyLanguage(text, "ru")).toBe("uz");
  });

  it.each([
    "Здравствуйте, есть шале на субботу?",
    "Рахмат, а сколько стоит шале?",
    "Здравствуйте, шале бор?",
    "Сколько стоит глэмпинг на 2 ночи",
    "Домик на 4 человека",
    "ок",
    "Шале",
  ])("«%s» — не узбекский", (text) => {
    expect(isUzbekCyrillic(text)).toBe(false);
  });

  it("в латиницу — старым написанием, как записаны признаки и проверки", () => {
    expect(uzCyrillicToLatin("узбеча гапир")).toBe("uzbecha gapir");
    expect(uzCyrillicToLatin("Эртага шале борми?")).toBe("Ertaga shale bormi?");
    expect(uzCyrillicToLatin("Қанча туради? Йўл қандай?")).toBe("Qancha turadi? Yo'l qanday?");
    expect(uzCyrillicToLatin("Ассалому алайкум! Маълумот керак")).toBe("Assalomu alaykum! Ma'lumot kerak");
    expect(uzCyrillicToLatin("етиб келамиз, ёшли бола")).toBe("yetib kelamiz, yoshli bola");
  });

  it("указание модели — узбекский латиницей", () => {
    expect(languageDirective("канча туради", "ru")).toMatch(/O'ZBEK \(lotin/);
  });
});

describe("ответ кириллицей", () => {
  it("старая и новая латиница — в кириллицу", () => {
    expect(toUzbekCyrillic("Ha, ertaga bo'sh uycha bor. Kecha — 1 700 000 so'm.")).toBe("Ҳа, эртага бўш уйча бор. Кеча — 1 700 000 сўм.");
    expect(toUzbekCyrillic("Töliq ma’lumot uçun qönğiroq qiling")).toBe("Тўлиқ маълумот учун қўнғироқ қилинг");
    expect(toUzbekCyrillic("Yo'l Toshkentdan 45 daqiqa, Chimyon yaqinida")).toBe("Йўл Тошкентдан 45 дақиқа, Чимён яқинида");
    expect(toUzbekCyrillic("Shale, glemping va yurta; tyubing tepaligi")).toBe("Шале, глемпинг ва юрта; тюбинг тепалиги");
    expect(toUzbekCyrillic("Lokatsiya va aksiya 20-dekabr")).toBe("Локация ва акция 20-декабрь");
    expect(toUzbekCyrillic("Dekabr oyida")).toBe("Декабрь ойида");
    expect(toUzbekCyrillic("tog' havosi")).toBe("тоғ ҳавоси");
  });

  it("ссылки, @ник, разметку, капс и английские названия не трогает", () => {
    const html = `Batafsil: <a href="https://chimgandarbaza.uz/uz/bron">bron qiliş</a> &quot;CHIMGAN DARBAZA&quot; — @chimgandarbaza, +998701760011, 1 700 000 UZS, Wi-Fi, Google, A-frame`;
    expect(toUzbekCyrillic(html)).toBe(
      `Батафсил: <a href="https://chimgandarbaza.uz/uz/bron">брон қилиш</a> &quot;CHIMGAN DARBAZA&quot; — @chimgandarbaza, +998701760011, 1 700 000 UZS, Wi-Fi, Google, A-frame`,
    );
    expect(toUzbekCyrillic("[Yandex xaritalar](https://yandex.uz/maps)")).toBe("[Яндекс хариталар](https://yandex.uz/maps)");
  });

  it("повторный вызов ничего не меняет", () => {
    const once = toUzbekCyrillic("Assalomu alaykum! Ertaga şale bor.");
    expect(toUzbekCyrillic(once)).toBe(once);
  });

  it("узбекский латинский ответ — без кириллицы", () => {
    expect(uzLatinOnly("Batafsil маълумот uchun")).toBe("Batafsil ma'lumot uchun");
  });
});

describe("узбекская латиница — шире", () => {
  it.each(["Narxlar qanaqa", "2 kattalar 1 bola", "salom shale bormi", "Bugun joylar bormi"])("«%s» — узбекский", (text) => {
    expect(isUzbekLatin(text)).toBe(true);
    expect(replyLanguage(text, "en")).toBe("uz");
  });

  it.each(["similar dollar", "What is the price?", "Haben Sie Zimmer frei?", "bush and joy"])("«%s» — не узбекский", (text) => {
    expect(isUzbekLatin(text)).toBe(false);
  });
});

describe("ломаный текст", () => {
  it("русский транслитом — по-русски", () => {
    expect(isRussianTranslit("skolko stoit shale na subbotu?")).toBe(true);
    expect(replyLanguage("u vas est svobodnye nomera?", "en")).toBe("ru");
    expect(isRussianTranslit("Shale narxi qancha?")).toBe(false);
  });

  it("не та раскладка — переводится", () => {
    expect(fixKeyboardLayout("ghbdtn")).toBe("привет");
    expect(fixKeyboardLayout("crjkmrj cnjbn ifkt yf ,elysq ltym?")).toBe("сколько стоит шале на будный день?");
    expect(fixKeyboardLayout("Lf")).toBe("Да");
    expect(fixKeyboardLayout("ыфдщь")).toBe("salom");
  });

  it("обычный текст раскладкой не трогается", () => {
    for (const t of ["ok", "Shale narxi qancha?", "How much is the chalet?", "Haben Sie Zimmer frei?", "Шале", "Юрта на субботу", "c u", "A-frame", "2 kattalar 1 bola"]) {
      expect(fixKeyboardLayout(t), t).toBeNull();
    }
  });

  it("буквы-двойники в слове — к одному алфавиту", () => {
    expect(fixMixedScript("Ckолько стоит шалe?")).toBe("Сколько стоит шале?");
    expect(fixMixedScript("shalе narxi")).toBe("shale narxi");
    expect(fixMixedScript("Wi-Fi есть?")).toBe("Wi-Fi есть?");
  });

  it("cleanGuestText — всё вместе", () => {
    expect(cleanGuestText("ghbdtn")).toBe("привет");
    expect(cleanGuestText("Шалe на субботу")).toBe("Шале на субботу");
    expect(cleanGuestText("Есть шале на 20 декабря?")).toBe("Есть шале на 20 декабря?");
  });
});

describe("узбекская кириллица русской раскладкой — как менеджер (11–12.12.2026)", () => {
  it("узнаёт манеру гостя: с ў қ ғ ҳ, без них, коротко — не понять", () => {
    expect(uzCyrillicStyle("Бугун бўш жой борми?")).toBe("full");
    expect(uzCyrillicStyle("икки кишилик хона борми")).toBe("plain");
    expect(uzCyrillicStyle("хоп")).toBeUndefined();
    expect(uzCyrillicStyle("ok")).toBeUndefined();
  });

  it("убирает ў қ ғ ҳ, остальное не трогает", () => {
    expect(plainUzbekCyrillic("Ҳа, тўғри. Қачон келасиз? Ўзбекча ёзаман.")).toBe("Ха, тугри. Качон келасиз? Узбекча ёзаман.");
    expect(plainUzbekCyrillic("Шале — 3 400 000 сўм, @chimgandarbaza")).toBe("Шале — 3 400 000 сум, @chimgandarbaza");
  });
});
