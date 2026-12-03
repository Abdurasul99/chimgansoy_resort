import { accommodationCancellation } from "@/content/pricing";

/**
 * Ступень лестницы отмены — считает код, а не модель.
 *
 * Живая проверка 04.12.2026 (gpt-oss-20b, reasoning_effort: low): на
 * «Kirishdan 6 kun oldin bekor qilsam pul qaytadimi?» один прогон ответил верно
 * («to'liq qaytariladi»), следующий — «50 % ushlab qolinadi». Сравнить «6 ≥ 5»
 * короткому рассуждению удаётся не всегда, а ошибка здесь — письменное
 * обещание гостю не по договору. Поэтому срок из вопроса разбирается здесь, и
 * модель получает готовый вывод отдельной строкой перед указанием языка
 * (это последнее, что она читает).
 *
 * Только проживание: у дневных услуг правило другое (не переносятся, при отмене
 * удерживаются фактические расходы) — вопросы про них не трогаем.
 */

const { fullRefundDays: FULL_DAYS, halfRefundHours: HALF_HOURS, halfRefundShare } = accommodationCancellation;
const PCT = Math.round(halfRefundShare * 100);

const REFUND_RE = /отмен|отказ|возвра|вернут|верн[её]т|bekor|qaytar|qaytad|qaytib|qaytish|cancel|refund|money back/i;
const DAY_SERVICE_RE = /тюбинг|топчан|бассейн|tyubing|tubing|basseyn|topchan|(?<![a-z])pool(?![a-z])/i;
/** Гость сам назвал невозвратную ночь — тогда срок не важен. */
const NON_REFUNDABLE_RE =
  /суббот[а-я]*.{0,25}воскресень|shanba[a-z]*.{0,25}yakshanba|saturday.{0,25}sunday|праздни|новогод|нов(ый|ого) год|bayram|yangi yil|holiday|new year/i;

const WORD_NUM: Record<string, number> = {
  // ru: «за две недели», «за трое суток»
  одни: 1, одну: 1, один: 1, два: 2, две: 2, двое: 2, три: 3, трое: 3, четыре: 4, четверо: 4, пять: 5,
  шесть: 6, семь: 7, восемь: 8, девять: 9, десять: 10,
  // uz
  bir: 1, ikki: 2, uch: 3, "to'rt": 4, "to‘rt": 4, besh: 5, olti: 6, yetti: 7, sakkiz: 8, "to'qqiz": 9,
  "to‘qqiz": 9, "o'n": 10, "o‘n": 10,
  // en
  a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
};

const UNIT = "(недел[а-я]*|сут[а-я]*|дн[а-я]*|день|kun[a-z]*|hafta[a-z]*|days?|weeks?|час[а-я]*|soat[a-z]*|hours?)";
const WORDS = Object.keys(WORD_NUM)
  .sort((a, b) => b.length - a.length)
  .join("|");
/**
 * Перед единицей обязательно число («6 kun», «3–4 дня» — берём меньшее),
 * число словом («две недели», «three days») или предлог «за» («за сутки»).
 * Голое «день» не считается: «день рождения» — не срок отмены.
 */
const TERM_RE = new RegExp(
  `(?<![\\p{L}\\d])(?:(\\d+)(?:\\s*[-–]\\s*\\d+)?|(${WORDS})|(за))\\s+${UNIT}(?![\\p{L}])`,
  "giu",
);

function unitHours(unit: string): number {
  if (/^(недел|hafta|week)/i.test(unit)) return 168;
  if (/^(час|soat|hour)/i.test(unit)) return 1;
  return 24;
}

/** Сколько часов до заезда назвал гость; null — срока в вопросе нет. */
export function hoursBefore(text: string): number | null {
  const t = text.toLowerCase().replace(/ё/g, "е");
  if (/в день заезда|в тот же день|kirish kuni|same day|on the day of/.test(t)) return 0;
  if (/накануне|the day before/.test(t)) return 24;
  for (const m of t.matchAll(TERM_RE)) {
    const n = m[1] ? Number(m[1]) : m[2] ? WORD_NUM[m[2]] : 1;
    return n * unitHours(m[4]);
  }
  return null;
}

export type RefundStep = "full" | "partial" | "none";

export function refundStep(hours: number): RefundStep {
  if (hours >= FULL_DAYS * 24) return "full";
  if (hours >= HALF_HOURS) return "partial";
  return "none";
}

function spell(hours: number): string {
  return hours > 0 && hours % 24 === 0 ? `${hours / 24} сут. (${hours} ч)` : `${hours} ч`;
}

/**
 * Строка для модели (по-русски — это указание, а не текст гостю) или null,
 * если последнее сообщение не про отмену проживания.
 */
export function refundHint(lastUserMessage: string): string | null {
  if (!REFUND_RE.test(lastUserMessage) || DAY_SERVICE_RE.test(lastUserMessage)) return null;

  if (NON_REFUNDABLE_RE.test(lastUserMessage)) {
    return (
      "ВОПРОС ПРО ОТМЕНУ: гость назвал ночь с субботы на воскресенье, праздничную ночь или праздничное предложение — " +
      "эта предоплата НЕ возвращается при ЛЮБОМ сроке отмены. Скажи это прямо второй строкой; полный и частичный возврат НЕ обещай. " +
      "Посчитано по правилам — назови именно этот итог."
    );
  }

  const exception =
    "Если речь о ночи с субботы на воскресенье или празднике — предоплата не возвращается при любом сроке.";
  const h = hoursBefore(lastUserMessage);
  if (h === null) {
    return (
      "ВОПРОС ПРО ОТМЕНУ ПРОЖИВАНИЯ, срок не назван. Назови ВСЕ три ступени, ни одну не пропускай: " +
      `за ${FULL_DAYS} суток и больше — предоплата возвращается полностью; меньше ${FULL_DAYS} суток, но не меньше ${HALF_HOURS} часов — ` +
      `удерживается не более ${PCT} % стоимости первой ночи, остальное возвращается; меньше ${HALF_HOURS} часов или неявка — не возвращается. ` +
      `Затем: отмена только письменно — Telegram, WhatsApp или форма на сайте. ${exception}`
    );
  }

  const step = refundStep(h);
  const verdict =
    step === "full"
      ? `это ${FULL_DAYS} суток и больше: предоплата возвращается ПОЛНОСТЬЮ. Удержание ${PCT} % здесь НЕ применяется — не называй его итогом.`
      : step === "partial"
        ? `это меньше ${FULL_DAYS} суток, но не меньше ${HALF_HOURS} часов: удерживается не более ${PCT} % стоимости ПЕРВОЙ ночи, остальная предоплата возвращается. Полный возврат НЕ положен.`
        : `это меньше ${HALF_HOURS} часов: предоплата НЕ возвращается — ни полностью, ни частично.`;
  const border =
    h === HALF_HOURS
      ? ` Это ровно граница: срок считается от 15:00 дня заезда — если остаётся меньше ${HALF_HOURS} часов, предоплата не возвращается.`
      : "";
  return `СРОК ОТМЕНЫ В ВОПРОСЕ ГОСТЯ — ${spell(h)} до заезда; ${verdict}${border} Посчитано по правилам — назови именно этот итог. ${exception}`;
}
