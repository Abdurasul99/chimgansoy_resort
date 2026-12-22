/**
 * Новый узбекский латинский алфавит.
 *
 * Закон № O'RQ-1184 от 21.10.2026 (в силе с 22.04.2027): вместо диграфов и
 * букв с апострофом — отдельные буквы:
 *
 *   oʻ → ö    gʻ → ğ    sh → ş    ch → ç      (ng остаётся ng)
 *
 * Знак tutuq остаётся как был: maʼlumot, taʼlim, sanʼat.
 *
 * С 07.12.2026 узбекская версия сайта написана новыми буквами прямо в коде —
 * за этим следит src/lib/__tests__/uz-alphabet-source.test.ts. Эта функция
 * переводит то, что приходит со стороны и пишется по-старому: ответы
 * ИИ-консьержа, меню ресторана из панели. Повторный вызов ничего не меняет.
 *
 * Не трогает то, что новыми буквами сломается или перестанет совпадать с
 * документами: адреса и ссылки (https://…, /uz/bron, tel:…), почту, @ники,
 * домены, бренды «Chimgan Darbaza» и «Sazanchik», зарегистрированное имя
 * «YOSHLAR SPORT VA SOGLOMLASHTIRISH», номер стандарта «O'z MSt 958:2026» и
 * английские слова, которые встречаются в узбекском тексте (Booking, check-in).
 */

/** Чем пишут апостроф в oʻ/gʻ: ASCII, ʻ (U+02BB), ‘ ’, обратный штрих, ʼ. */
const APOS = "'ʻ‘’`ʼ";

const PROTECTED = new RegExp(
  [
    String.raw`\]\([^)\s]*\)`, // адрес Markdown-ссылки: [текст](/uz/bron)
    String.raw`\b(?:https?:\/\/|www\.)[^\s<>"«»)]+`,
    String.raw`[\w.+-]+@[\w-]+(?:\.[\w-]+)+`, // почта
    String.raw`@\w+`, // @chimgandarbaza
    String.raw`(?<![\p{L}\d])\/[\w\-./?=&#%]+`, // путь: /uz/legal/payment-refund
    String.raw`\b[\w-]+\.(?:uz|com|ru|org|net|io)\b`, // chimgandarbaza.uz, Booking.com
    String.raw`\bchimgan[\p{L}\-]*`, // бренд и его формы: Chimgan Darbaza, Chimganga
    String.raw`\bsazanchik\p{L}*`,
    String.raw`\byoshlar sport va soglomlashtirish\b`,
    String.raw`\bO[${APOS}]z\s?(?:MSt|DSt)\b`,
    String.raw`\b(?:booking|check-?in|check-?out|chalet)\b`,
  ].join("|"),
  "giu",
);

const O_APOS = new RegExp(`([oO])[${APOS}](?=\\p{L})`, "gu");
const G_APOS = new RegExp(`([gG])[${APOS}](?=\\p{L})`, "gu");
// tog', bog', yog' — gʻ в конце слова, после гласной. Без гласной перед ней
// апостроф — скорее закрывающая кавычка, его не трогаем.
const G_APOS_FINAL = new RegExp(`(?<=[aeiouöAEIOUÖ])([gG])[${APOS}](?!\\p{L})`, "gu");

function convertPlain(s: string): string {
  return s
    .replace(O_APOS, (_, o: string) => (o === "O" ? "Ö" : "ö"))
    .replace(G_APOS, (_, g: string) => (g === "G" ? "Ğ" : "ğ"))
    .replace(G_APOS_FINAL, (_, g: string) => (g === "G" ? "Ğ" : "ğ"))
    .replace(/[Ss][Hh]/g, (m) => (m[0] === "S" ? "Ş" : "ş"))
    .replace(/[Cc][Hh]/g, (m) => (m[0] === "C" ? "Ç" : "ç"));
}

/** Делит текст на куски: что можно переводить и что нельзя трогать. */
function segments(text: string): Array<{ text: string; keep: boolean }> {
  const out: Array<{ text: string; keep: boolean }> = [];
  let last = 0;
  for (const m of text.matchAll(PROTECTED)) {
    const at = m.index ?? 0;
    if (at > last) out.push({ text: text.slice(last, at), keep: false });
    out.push({ text: m[0], keep: true });
    last = at + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last), keep: false });
  return out;
}

/** Узбекский текст старой латиницей → новыми буквами (ö ğ ş ç). */
export function toNewUzbek(text: string): string {
  if (!text) return text;
  return segments(text)
    .map((s) => (s.keep ? s.text : convertPlain(s.text)))
    .join("");
}

/**
 * Обратно, в старую латиницу. Нужна только для распознавания: узбекские
 * признаки в подсказке ИИ записаны по-старому (kirish, chiqish, oʻ), а гость
 * может писать уже новыми буквами.
 */
export function toOldUzbek(text: string): string {
  return text
    .replace(/ö/g, "o'")
    .replace(/Ö/g, "O'")
    .replace(/ğ/g, "g'")
    .replace(/Ğ/g, "G'")
    .replace(/ş/g, "sh")
    .replace(/Ş/g, "Sh")
    .replace(/ç/g, "ch")
    .replace(/Ç/g, "Ch");
}

/** Слова, ещё записанные по-старому (для проверок). Защищённые куски не считаются. */
export function oldUzbekWords(text: string): string[] {
  const found: string[] = [];
  for (const s of segments(text)) {
    if (s.keep) continue;
    for (const w of s.text.split(new RegExp(`[^\\p{L}${APOS}\\-]+`, "u"))) {
      if (w && convertPlain(w) !== w) found.push(w);
    }
  }
  return found;
}
