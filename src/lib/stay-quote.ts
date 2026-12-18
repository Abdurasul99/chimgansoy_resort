import { accommodationCancellation, birthdayDiscount, cabinOccupancy, earlyBookingDiscount, extraGuestPricing, isHolidayNight, stayRules } from "@/content/pricing";
import { contacts } from "@/content/contacts";
import { NEW_YEAR_EXTRA_GUEST, NEW_YEAR_YURT_PACKAGE, promotions } from "@/content/promotions";
import { checkStay, freeNights, type FreeNight, type StayOffer } from "@/lib/exely";
import { nightsBetween, todayTashkent } from "@/lib/promo-nights";
import type { LivePricing } from "@/lib/pricing-resolve";

/**
 * Ответ движка бронирования — в готовый расчёт для консьержа.
 *
 * Модель (gpt-oss-20b) путает разряды и проценты: «50 % от 5 100 000» и
 * «400 000 × 2 ночи» она считает через раз. Поэтому всё, что гость получит
 * цифрой, считает код: итог за все ночи, предоплату, доплату за детей, остаток
 * домиков по шахматке и условия отмены для его срока. Модель только
 * пересказывает.
 *
 * Условия отмены — по оферте (ред. № 6 от 18.12.2026, п. 6.4, и Политике
 * возврата ред. № 2, п. 2.1), а не по тарифу Exely: за 5 суток — полный
 * возврат, до 48 часов — удерживается 50 % внесённого, позже и при неявке —
 * 100 %; раннее бронирование и праздники — 100 % при любом сроке. Удержание —
 * от внесённой суммы (через сайт — вся оплата). Скидку раннего бронирования тоже считает код — см.
 * earlyBookingDiscount в pricing.ts.
 */

type Slug = "glamping" | "cottage" | "yurt";

const NAME: Record<Slug, string> = { glamping: "Глэмпинг A-frame", cottage: "Шале", yurt: "Юрта" };
const OCC: Record<Slug, { base: number; max: number }> = cabinOccupancy;

/** 3000000 → «3 000 000». */
export function sum(n: number): string {
  return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

const WD = ["вс", "пн", "вт", "ср", "чт", "пт", "сб"];

function ddmm(iso: string): string {
  const [, m, d] = iso.split("-");
  return `${d}.${m}`;
}

function weekday(iso: string): string {
  return WD[new Date(`${iso}T12:00:00Z`).getUTCDay()];
}

function addDays(iso: string, n: number): string {
  return new Date(Date.parse(`${iso}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
}

/** «2027-02-14» — да; «20 декабря», «2027-02-30» (JS молча делает 02.03) — нет. */
function realDate(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const t = Date.parse(`${iso}T12:00:00Z`);
  return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === iso;
}

/** Та же дата через год: «2026-01-20» → «2027-01-20» (29.02 — на 28.02). */
function nextYear(iso: string): string {
  const d = `${Number(iso.slice(0, 4)) + 1}${iso.slice(4)}`;
  return realDate(d) ? d : `${d.slice(0, 8)}28`;
}

// «завтра», «на выходные», «а на субботу?», «this weekend», «ertaga», «shanbaga» —
// гость назвал день словом, а не числом. Узбекский — старой латиницей (toOldUzbek).
const DAY_WORDS =
  /(завтра|сегодня|выходн|суббот|воскресен|пятниц|понедельник|вторник|сред[уыа](?![а-я])|четверг|недел|tomorrow|today|tonight|weekend|saturday|sunday|friday|monday|tuesday|wednesday|thursday|week\b|ertaga|indinga|bugun|shanba|juma\b|jumaga|dushanba|seshanba|chorshanba|payshanba|dam\s+olish|hafta)/i;

/**
 * Календарь к вопросу, где день назван словом.
 *
 * Прод 08.12.2026 (вторник): в подсказке была только дата, и дни недели модель
 * считала сама — «this weekend» стало «Saturday 10 Dec – Monday 12 Dec» (10.12 —
 * четверг), «а на субботу?» — 16 декабря (среда), и цены пришли не за те ночи.
 * Дни недели и ближайшие выходные теперь считает код.
 */
export function calendarHint(question: string, today = todayTashkent()): string | null {
  if (!DAY_WORDS.test(question)) return null;
  const day = (iso: string) => `${weekday(iso)} ${ddmm(iso)}`;
  const next = Array.from({ length: 21 }, (_, i) => day(addDays(today, i + 1))).join(", ");
  const sat = addDays(today, (6 - new Date(`${today}T12:00:00Z`).getUTCDay() + 7) % 7);
  return (
    `КАЛЕНДАРЬ (дни недели бери только отсюда, сам не вычисляй): сегодня ${day(today)}.${today.slice(0, 4)}; дальше ${next}. ` +
    `Ближайшие выходные — заезд ${day(sat)}, выезд ${day(addDays(sat, 1))} (с пятницы — заезд ${day(addDays(sat, -1))}). ` +
    "«Суббота», «пятница» без числа — ближайшая, если из разговора не следует другая неделя."
  );
}

/** 3 → «3 года», 6 → «6 лет»: модель повторяет подпись как есть. */
function age(n: number): string {
  const d = n % 10;
  const word = n % 100 >= 11 && n % 100 <= 14 ? "лет" : d === 1 ? "год" : d >= 2 && d <= 4 ? "года" : "лет";
  return `${n} ${word}`;
}

/** 1 → «1 ночь», 2 → «2 ночи», 5 → «5 ночей». */
function nightsRu(n: number): string {
  const d = n % 10;
  const teen = n % 100 >= 11 && n % 100 <= 14;
  return `${n} ${!teen && d === 1 ? "ночь" : !teen && d >= 2 && d <= 4 ? "ночи" : "ночей"}`;
}

function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86_400_000);
}

/** Ночь заезда d входит в бронь checkin…checkout (выезд не ночь). */
function hasNight(checkin: string, checkout: string, night: string): boolean {
  return checkin <= night && night < checkout;
}

/** Новогодние ночи 31.12 и 01.01 продаются только пакетом — онлайн движок их не даёт. */
function newYearNights(checkin: string, checkout: string): boolean {
  const y = Number(checkin.slice(0, 4));
  return [`${y}-12-31`, `${y}-01-01`, `${y - 1}-12-31`].some((n) => hasNight(checkin, checkout, n));
}

export function newYearPackageLine(): string {
  const ny = promotions.find((p) => p.slug === "new-year-package");
  if (!ny?.packagePrices) return "";
  // Юрта — третья строка packagePrices (с 10.12.2026, когда вышла её страница).
  const rows = ny.packagePrices.map((r) => `${r.label.ru.toLowerCase()} на ${r.guests} — ${sum(r.amount)} сум`);
  const kids = `Доп. гость сверх пакета, за весь пакет: дети ${extraGuestPricing.chargedFromAge}–${extraGuestPricing.adultFromAge - 1} лет — ${sum(NEW_YEAR_EXTRA_GUEST.child)} сум, с ${extraGuestPricing.adultFromAge} лет — ${sum(NEW_YEAR_EXTRA_GUEST.adult)} сум, до ${NEW_YEAR_EXTRA_GUEST.freeThroughAge} лет — бесплатно.`;
  return `Ночи 31.12 и 01.01 продаются только новогодним пакетом: 2 ночи 31.12–02.01, цена за весь пакет — ${rows.join(", ")}. ${kids} Без возврата и переноса. Онлайн пакет не бронируется — свободные домики и бронь через администратора: Telegram @chimgandarbaza или ${contacts.phone}.`;
}

/**
 * Доплата за детей по правилам курорта, за одну ночь.
 *
 * Сначала дети занимают свободные места стандарта (старшие — первыми: так
 * гостю выгоднее и так считает администратор), сверх стандарта ребёнок 5–11
 * лет — детская ставка, 0–4 — бесплатно и места не занимает. 12+ сюда не
 * попадают: они уже посчитаны взрослыми в запросе к движку.
 */
export function childExtraPerNight(
  slug: Slug,
  adults: number,
  childAges: number[],
  live: Pick<LivePricing, "extraGuest">,
): { perNight: number; fits: boolean; charged: number[] } {
  const occ = OCC[slug];
  const kids = childAges.filter((a) => a < extraGuestPricing.adultFromAge).sort((a, b) => b - a);
  const placed = kids.filter((a) => a >= extraGuestPricing.chargedFromAge);
  let freeBase = Math.max(0, occ.base - adults);
  const charged: number[] = [];
  for (const age of placed) {
    if (freeBase > 0) {
      freeBase--;
      continue;
    }
    charged.push(age);
  }
  const fits = adults + placed.length <= occ.max;
  return { perNight: charged.length * live.extraGuest.child, fits, charged };
}

/**
 * Что стоит каждый ребёнок в этом домике — словами, для пересказа гостю.
 *
 * Владелец, 08.12.2026: стоимость для детей консьерж называет всегда, в том
 * числе «бесплатно» — иначе гость с ребёнком не понимает, вошёл ли тот в цену.
 */
export function childrenNote(
  slug: Slug,
  adults: number,
  childAges: number[],
  live: Pick<LivePricing, "extraGuest">,
  nights: number,
): string {
  const occ = OCC[slug];
  const { charged, perNight } = childExtraPerNight(slug, adults, childAges, live);
  const left = [...charged];
  const parts = childAges.map((a) => {
    if (a < extraGuestPricing.chargedFromAge) return `${age(a)} — бесплатно, отдельное место не нужно`;
    const i = left.indexOf(a);
    if (i !== -1) {
      left.splice(i, 1);
      return `${age(a)} — ${sum(live.extraGuest.child)} сум за ночь (сверх стандарта ${occ.base} места)`;
    }
    return `${age(a)} — без доплаты (в пределах стандарта ${occ.base} места)`;
  });
  const total = perNight ? `Доплата за детей уже в цене: ${sum(perNight * nights)} сум за ${nightsRu(nights)}.` : "Доплаты за детей нет.";
  return `${parts.join("; ")}. ${total}`;
}

/** Детские цены для гостя, который про детей ещё не сказал. */
export function childrenRules(live: Pick<LivePricing, "extraGuest">): string {
  return `Если гость ещё не сказал, будут ли дети, — спроси, сколько им лет, и сразу назови детские цены: до ${extraGuestPricing.freeThroughAge} лет — бесплатно, без отдельного места; ${extraGuestPricing.chargedFromAge}–${extraGuestPricing.adultFromAge - 1} лет — бесплатно в пределах стандарта домика (глэмпинг и юрта — ${OCC.glamping.base} места, шале — ${OCC.cottage.base}), сверх стандарта — ${sum(live.extraGuest.child)} сум за ночь; с ${extraGuestPricing.adultFromAge} лет — как взрослый, сверх стандарта ${sum(live.extraGuest.adult)} сум за ночь.`;
}

/**
 * Вопрос о детях с их ценами — гостю, на его языке.
 *
 * Владелец (08.12.2026): бот ВСЕГДА спрашивает, будут ли дети, и называет
 * детские цены. children_rules просит об этом модель, но на «Хотим шале на 20
 * декабря» она назвала цену и не спросила — concierge дописывает эту строку
 * сам, если в ответе вопроса о детях нет.
 */
export function kidsQuestion(
  lang: "ru" | "uz" | "en",
  live: Pick<LivePricing, "extraGuest">,
  newYear = false,
  // ask — модель цены детей уже назвала, prices — уже спросила о детях.
  part: "full" | "ask" | "prices" = "full",
): string {
  const free = newYear ? NEW_YEAR_EXTRA_GUEST.freeThroughAge : extraGuestPricing.freeThroughAge;
  const from = extraGuestPricing.chargedFromAge;
  const adult = extraGuestPricing.adultFromAge;
  const ny = { child: sum(NEW_YEAR_EXTRA_GUEST.child), adult: sum(NEW_YEAR_EXTRA_GUEST.adult) };
  const night = sum(live.extraGuest.child);
  const chalet = OCC.cottage.base;
  const small = OCC.glamping.base;
  // Живыми словами, как написал бы администратор (владелец: «ответ должен быть
  // человекоподобный», 08.12.2026).
  const text = {
    uz: {
      ask: "Siz bilan bolalar ham böladimi? Yoşini ayting — aniq hisoblab beraman.",
      head: "Bolalar uçun",
      prices: newYear
        ? `yangi yil paketi narxi glemping va yurtada ${small} kişi, şaleda ${chalet} kişi uçun; undan ortiq har bir mehmon uçun butun paketga: ${free} yoşgaça kiçkintoylar — bepul, ${from}–${adult - 1} yoşli bolalar — ${ny.child} söm, ${adult} yoşdan — ${ny.adult} söm.`
        : `${free} yoşgaça kiçkintoylar — bepul, ${from}–${adult - 1} yoşli bolalar ham bepul, agar uyça standartiga sığsangiz (şaleda ${chalet} örin, glemping va yurtada — ${small}), undan ortiq — bir keça uçun ${night} söm; ${adult} yoşdan — kattalar kabi.`,
    },
    en: {
      ask: "Will any children be joining you? Tell me their ages and I'll work out the exact price.",
      head: "For children",
      prices: newYear
        ? `the New Year package price covers ${small} guests in glamping or a yurt and ${chalet} in a chalet; each guest beyond that, for the whole package: little ones up to ${free} — free, children ${from}–${adult - 1} — ${ny.child} UZS, from ${adult} — ${ny.adult} UZS.`
        : `little ones up to ${free} stay free, children ${from}–${adult - 1} are free too if you stay within the cabin's standard places (${chalet} in a chalet, ${small} in glamping or a yurt), beyond that — ${night} UZS per night; from ${adult} — as an adult.`,
    },
    ru: {
      ask: "С вами будут дети? Подскажите, сколько им лет, — посчитаю точно.",
      head: "Для детей",
      prices: newYear
        ? `новогодний пакет рассчитан на ${small} гостей в глэмпинге и юрте и на ${chalet} в шале; за каждого гостя сверх этого, за весь пакет: малыши до ${free} лет — бесплатно, дети ${from}–${adult - 1} лет — ${ny.child} сум, с ${adult} лет — ${ny.adult} сум.`
        : `малышам до ${free} лет — бесплатно, детям ${from}–${adult - 1} лет — тоже бесплатно, если вы укладываетесь в стандарт домика (в шале ${chalet} места, в глэмпинге и юрте — ${small}), а сверх него — ${night} сум за ночь; с ${adult} лет — как взрослый.`,
    },
  }[lang];
  if (part === "ask") return `👶 ${text.ask}`;
  if (part === "prices") return `👶 ${text.head}: ${text.prices}`;
  return `👶 ${text.ask} ${text.prices.charAt(0).toUpperCase()}${text.prices.slice(1)}`;
}

/** В брони есть ночь праздничного периода 31.12–10.01 (выезд — не ночь). */
export function holidayStay(checkin: string, checkout: string): boolean {
  for (let d = checkin; d < checkout; d = addDays(d, 1)) if (isHolidayNight(d)) return true;
  return false;
}

/**
 * Скидка раннего бронирования для брони, оформленной сегодня, в процентах; 0 —
 * не положена. −10 % за 15–30 дней до заезда, −15 % — больше чем за 30, для
 * заездов по earlyBookingDiscount.lastCheckin.
 */
export function earlyPercent(checkin: string, today: string): number {
  if (checkin > earlyBookingDiscount.lastCheckin) return 0;
  const ahead = daysBetween(today, checkin);
  if (ahead >= earlyBookingDiscount.topFromDays) return earlyBookingDiscount.topPercent;
  if (ahead >= accommodationCancellation.earlyBookingDays) return earlyBookingDiscount.percent;
  return 0;
}

/** Ночь без скидки раннего бронирования: Сб→Вс и праздничные ночи. */
function noEarlyNight(iso: string): boolean {
  return weekday(iso) === "сб" || isHolidayNight(iso);
}

/**
 * Проживание со скидкой раннего бронирования — по ночам, по стандартному
 * тарифу движка. Роман, 10.12.2026 (рабочий контекст, раздел 12): 15–17.01, бронь
 * за 26 дней — «скидка 10 % только на ночь пт → сб: проживание 4 570 000».
 *
 * Цен по ночам нет (движок отдал только итог) — тогда скидка движка, если она
 * есть, иначе стандарт: делить итог поровну и снимать процент значило бы
 * считать вслепую, а у тарифа «только ранний» итог уже со скидкой.
 */
export function earlyStayTotal(o: StayOffer, checkin: string, nights: number, pct: number): number {
  if (pct <= 0) return o.standard;
  const perDate = new Map(o.nights.map((n) => [n.date, n.price]));
  const dates = Array.from({ length: nights }, (_, i) => addDays(checkin, i));
  const fallback = o.early ? Math.min(o.early.total, o.standard) : o.standard;
  if (!dates.length || !dates.every((d) => perDate.has(d))) return fallback;
  // Ночи должны сложиться в итог движка — иначе это не те цены, и скидку от них не считаем.
  const base = dates.reduce((s, d) => s + (perDate.get(d) as number), 0);
  if (Math.abs(base - o.standard) > Math.max(1_000, o.standard * 0.01)) return fallback;
  const total = dates.reduce((s, d) => {
    const price = perDate.get(d) as number;
    return s + (noEarlyNight(d) ? price : Math.round((price * (100 - pct)) / 100));
  }, 0);
  return Math.min(total, o.standard);
}

/** Скидка на день рождения: на какую ночь брони и сколько процентов. */
export type BdayCtx = { night: string; birthday: string; percent: number };

/** «12-15», «2001-12-15», «15.12» → «12-15» (месяц-день); не дата — null. */
function monthDay(raw: unknown): string | null {
  const t = String(raw ?? "").trim();
  const iso = /^(?:\d{4}-)?(\d{1,2})-(\d{1,2})$/.exec(t);
  const dot = /^(\d{1,2})\.(\d{1,2})(?:\.\d{2,4})?$/.exec(t);
  const [m, d] = iso ? [iso[1], iso[2]] : dot ? [dot[2], dot[1]] : [];
  if (!m || !d) return null;
  const md = `${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  return realDate(`2028-${md}`) ? md : null; // 2028 — високосный: 29.02 тоже дата
}

/**
 * На какую ночь брони идёт скидка на день рождения (birthdayDiscount): ночь
 * самого дня рождения, если она в брони, иначе первая ночь в окне ±3 дня.
 * Ночи новогоднего пакета (31.12, 01.01) не в счёт. null — нет ночи в окне,
 * {birthday} без night — день рождения понятен, но ночи брони мимо окна.
 */
export function birthdayNight(raw: unknown, checkin: string, checkout: string): { birthday: string; night?: string } | null {
  const md = monthDay(raw);
  if (!md || checkin > birthdayDiscount.lastCheckin) return null;
  const y = Number(checkin.slice(0, 4));
  const day = (year: number) => (realDate(`${year}-${md}`) ? `${year}-${md}` : `${year}-02-28`);
  for (const year of [y, y - 1, y + 1]) {
    const bd = day(year);
    const from = addDays(bd, -birthdayDiscount.windowDays);
    const to = addDays(bd, birthdayDiscount.windowDays);
    const nights: string[] = [];
    for (let d = checkin; d < checkout; d = addDays(d, 1)) {
      if (d >= from && d <= to && !newYearNights(d, addDays(d, 1))) nights.push(d);
    }
    if (nights.length) return { birthday: bd, night: nights.includes(bd) ? bd : nights[0] };
  }
  return { birthday: day(y) };
}

/**
 * Проживание со скидкой на день рождения: −15 % на одну ночь по стандартному
 * тарифу движка. null — цен по ночам нет или они не сходятся с итогом: тогда
 * скидку считает администратор (вслепую не делим).
 */
export function birthdayStayTotal(o: StayOffer, checkin: string, nights: number, b: BdayCtx): number | null {
  const perDate = new Map(o.nights.map((n) => [n.date, n.price]));
  const dates = Array.from({ length: nights }, (_, i) => addDays(checkin, i));
  if (!dates.length || !dates.every((d) => perDate.has(d)) || !perDate.has(b.night)) return null;
  const base = dates.reduce((s, d) => s + (perDate.get(d) as number), 0);
  if (Math.abs(base - o.standard) > Math.max(1_000, o.standard * 0.01)) return null;
  return o.standard - Math.round(((perDate.get(b.night) as number) * b.percent) / 100);
}

/** Условия отмены и переноса для брони, оформленной сегодня на эти даты. */
export function termsFor(checkin: string, today: string, checkout = addDays(checkin, 1)): string {
  const ahead = daysBetween(today, checkin);
  const { fullRefundDays: full, partialRefundHours: hours, partialHoldShare, earlyBookingDays } = accommodationCancellation;
  const hold = Math.round(partialHoldShare * 100);
  /*
   * Крайние сроки — готовой датой и временем (отсчёт от 15:00 дня заезда).
   * 09.12.2026 на «Бронь менее чем за 15 дней до заезда: отмена не позднее чем
   * за 5 суток — возвращается» модель склеила числа и ответила «при отмене
   * менее 5 суток до заезда предоплата возвращается полностью» — наоборот.
   */
  const deadline = `${ddmm(addDays(checkin, -full))} 15:00`;
  const deadline48 = `${ddmm(addDays(checkin, -hours / 24))} 15:00`;
  const paid = "внесённой суммы (предоплаты через администратора или всей оплаты при брони на сайте)";
  // Праздники главнее раннего бронирования и общих правил (Роман, 10.12.2026,
  // п. 4): 2–10 января консьерж считал обычными датами.
  if (holidayStay(checkin, checkout)) {
    return `Даты попадают на праздничный период 31.12–10.01: при любом сроке отмены и при неявке удерживается 100% ${paid}, перенос не производится; на праздничные ночи скидки не действуют.`;
  }
  if (ahead >= earlyBookingDays) {
    return `Это раннее бронирование (бронь за ${earlyBookingDays}+ дней до заезда): бесплатной отмены нет — и при отмене, и при неявке удерживается 100% ${paid}. Даты можно один раз перенести (в пределах 3 месяцев), если написать до ${deadline}.`;
  }
  // До заезда меньше 5 суток — «отмена за 5 суток» уже невозможна. Раньше
  // модель на «номера на завтра» пересказывала общее правило, да ещё и
  // приплетала раннее бронирование (прод, 08.12.2026).
  if (ahead * 24 < hours) {
    return `До заезда меньше ${hours} часов: если бронь отменить или не приехать, удерживается 100% ${paid}. Раннего бронирования здесь нет.`;
  }
  if (ahead < full) {
    return `До заезда меньше ${full} суток: отмена до ${deadline48} (за ${hours} часов до заезда) — удерживается ${hold}% ${paid}, остальное возвращается; позже или при неявке — удерживается 100%. Раннего бронирования здесь нет.`;
  }
  return `Отмена до ${deadline} (за ${full} суток до заезда) — ${paid.replace(/^внесённой суммы/, "внесённая сумма")} возвращается полностью или переносится на другие даты. С ${deadline} до ${deadline48} — удерживается ${hold}%, остальное возвращается. Позже ${deadline48} или неявка — удерживается 100%.`;
}

/**
 * Условия отмены для блока оплаты в анкете бота — на языке гостя, тем же
 * расчётом по сроку брони, что termsFor (Роман, 10.12.2026, п. 2: «эта же
 * формулировка — в ответе с ценой и в блоке оплаты анкеты»). Узбекский — новой
 * латиницей и словами плашки сайта (booking-terms.ts).
 */
export function cancelTermsLine(checkin: string, checkout: string, today: string, lang: "ru" | "uz" | "en"): string {
  const { fullRefundDays: days, partialRefundHours: hours, partialHoldShare, earlyBookingDays } = accommodationCancellation;
  const hold = Math.round(partialHoldShare * 100);
  const ahead = daysBetween(today, checkin);
  const deadline = `${ddmm(addDays(checkin, -days))} 15:00`;
  const deadline48 = `${ddmm(addDays(checkin, -hours / 24))} 15:00`;
  const kind = holidayStay(checkin, checkout)
    ? "holiday"
    : ahead >= earlyBookingDays
      ? "early"
      : ahead * 24 < hours
        ? "late"
        : ahead < days
          ? "partial"
          : "normal";
  const text = {
    ru: {
      holiday: "↩️ Отмена: даты попадают на праздничный период 31.12–10.01 — удерживается 100 % внесённой суммы, даты не переносятся.",
      early: `↩️ Отмена: это раннее бронирование — бесплатной отмены нет, при отмене и неявке удерживается 100 % внесённой суммы; даты можно перенести, если написать до ${deadline}.`,
      late: `↩️ Отмена: до заезда меньше ${hours} часов — если отменить бронь или не приехать, удерживается 100 % внесённой суммы.`,
      partial: `↩️ Отмена до ${deadline48} — удерживается ${hold} % внесённой суммы, остальное возвращается; позже или при неявке — удерживается 100 %.`,
      normal: `↩️ Отмена до ${deadline} — внесённая сумма возвращается полностью; до ${deadline48} — удерживается ${hold} %; позже или при неявке — 100 %.`,
    },
    uz: {
      holiday: "↩️ Bekor qiliş: sanalar 31.12–10.01 bayram davriga töğri keladi — kiritilgan summaning 100 foizi uşlab qolinadi, sanalar köçirilmaydi.",
      early: `↩️ Bekor qiliş: bu erta bron — bepul bekor qiliş yöq, bekor qilinganda ham, kelinmaganda ham kiritilgan summaning 100 foizi uşlab qolinadi; ${deadline} gaça yozsangiz, sanani köçiriş mumkin.`,
      late: `↩️ Bekor qiliş: kirişga ${hours} soatdan kam qoldi — bron bekor qilinsa yoki kelinmasa, kiritilgan summaning 100 foizi uşlab qolinadi.`,
      partial: `↩️ Bekor qiliş: ${deadline48} gaça — kiritilgan summaning ${hold} foizi uşlab qolinadi, qolgani qaytariladi; undan keyin yoki kelinmasa — 100 foizi uşlab qolinadi.`,
      normal: `↩️ Bekor qiliş: ${deadline} gaça — kiritilgan summa töliq qaytariladi; ${deadline48} gaça — ${hold} foizi uşlab qolinadi; undan keyin yoki kelinmasa — 100 foizi.`,
    },
    en: {
      holiday: "↩️ Cancellation: these dates fall in the holiday period 31.12–10.01 — 100% of the amount paid is kept and the dates can't be moved.",
      early: `↩️ Cancellation: this is an early booking — no free cancellation, 100% of the amount paid is kept if you cancel or don't arrive; you can move the dates if you write by ${deadline}.`,
      late: `↩️ Cancellation: it is less than ${hours} hours before arrival — if you cancel or don't arrive, 100% of the amount paid is kept.`,
      partial: `↩️ Cancellation by ${deadline48} — ${hold}% of the amount paid is kept and the rest refunded; later or no-show — 100% is kept.`,
      normal: `↩️ Cancellation by ${deadline} — the amount paid is refunded in full; by ${deadline48} — ${hold}% is kept; later or no-show — 100%.`,
    },
  } as const;
  return text[lang][kind];
}

const ASK_ADMIN = "на такую компанию онлайн не продаётся, свободно ли — подтвердит администратор";

/** Свободные ночи подряд — «27.12–30.12 (от 3 800 000)»; counts — с числом домиков. */
function freeRanges(list: FreeNight[], counts = true): string {
  const free = list.filter((n) => (n.free ?? 1) > 0);
  if (!free.length) return "свободных ночей нет";
  const parts: string[] = [];
  let start = free[0];
  let prev = free[0];
  // Число неизвестно (движок не отдал квоту) — не печатаем: Infinity.
  let lo = free[0].free ?? Infinity;
  let min = free[0].price;
  const flush = () => {
    const span = start.date === prev.date ? ddmm(start.date) : `${ddmm(start.date)}–${ddmm(prev.date)}`;
    // Сколько свободно — только когда мало (до 3): «свободно 10 домиков» администратор
    // гостю не пишет (прод 08.12, прогон 16.12.2026 — модель так и сказала).
    // В промежутке — меньшее число: столько домиков есть на все его ночи.
    parts.push(counts && lo <= 3 ? `${span} (осталось ${lo} шт., от ${sum(min)})` : `${span} (от ${sum(min)})`);
  };
  for (const n of free.slice(1)) {
    if (daysBetween(prev.date, n.date) === 1) {
      prev = n;
      lo = Math.min(lo, n.free ?? Infinity);
      min = Math.min(min, n.price);
      continue;
    }
    flush();
    start = prev = n;
    lo = n.free ?? Infinity;
    min = n.price;
  }
  flush();
  return parts.join("; ");
}

/**
 * На даты гостя подходящего домика нет — свободные ночи рядом (за 4 дня до
 * и неделю после), чтобы предложить их сразу. 09.12.2026: на «26–27 декабря,
 * нас 4 и ребёнок» консьерж ответил «свободных нет» и дал контакты, а шале с
 * 27.12 свободны.
 */
async function nearbyFree(checkin: string, slugs: Slug[], today: string): Promise<string | null> {
  const back = addDays(checkin, -4);
  const res = await freeNights({ from: back < today ? today : back, to: addDays(checkin, 8) });
  if (!res.ok) return null;
  const lines = slugs
    .map((s) => ({ s, text: freeRanges(res.byType[s], false) }))
    .filter(({ text }) => text !== "свободных ночей нет")
    .map(({ s, text }) => `${NAME[s]} — ${text}`);
  if (!lines.length) return null;
  return `Рядом свободно (ночи заезда, цена за ночь на 2 гостей) — предложи гостю: ${lines.join("; ")}`;
}

/** «шале», «chalet», «şale», «глэмпинг», «юрта» — к типу движка. */
function roomSlug(room: string): Slug | "any" {
  const r = room.toLowerCase();
  if (/шале|chalet|cottage|[sş]h?ale/.test(r)) return "cottage";
  if (/гл[эе]мп|glamp|glemp|a-?frame/.test(r)) return "glamping";
  if (/юрт|yurt/.test(r)) return "yurt";
  return "any";
}

export type QuoteInput = {
  checkin?: string;
  checkout?: string;
  adults?: number;
  children_ages?: unknown;
  /** День рождения именинника («12-15»): скидка 15 % на одну ночь в окне ±3 дня. */
  birthday?: unknown;
};

function ages(raw: unknown): number[] {
  const list = Array.isArray(raw) ? raw : typeof raw === "string" ? raw.split(/[^\d]+/) : [];
  return list
    .map((x) => Math.round(Number(x)))
    .filter((n) => Number.isFinite(n) && n >= 0 && n <= 17)
    .slice(0, 8);
}

/** Ранняя бронь: заезд и процент скидки (0 — не положена). */
type EarlyCtx = { checkin: string; percent: number };

function offerLine(
  o: StayOffer,
  nights: number,
  kidsAges: number[],
  adults: number,
  live: Pick<LivePricing, "extraGuest">,
  early: EarlyCtx,
  bday: BdayCtx | null = null,
): { line: Record<string, string | number>; total: number; full: number; online: number; kind: "early" | "bday" | null; bdayLost: boolean } {
  const kids = childExtraPerNight(o.slug, adults, kidsAges, live);
  const extra = kids.perNight * nights;
  // Скидка раннего бронирования — по правилам курорта, кодом (не из Exely);
  // доплата за детей идёт сверх и под скидку не попадает.
  const earlyStay = earlyStayTotal(o, early.checkin, nights, early.percent);
  // Скидки не суммируются — к брони одна (владелец, 12.12.2026): какая выгоднее.
  const bdayStay = bday ? birthdayStayTotal(o, early.checkin, nights, bday) : null;
  const useBday = bdayStay !== null && bdayStay < earlyStay;
  const stay = useBday ? bdayStay : earlyStay;
  const kind = stay >= o.standard ? null : useBday ? "bday" : "early";
  const now = stay + extra;
  const line: Record<string, string | number> = {
    room: o.name,
    // Сколько свободно — только когда мало: «осталось всего 2». «Свободно 8» и
    // «free units: 6» администратор гостю не пишет (прод, 08.12.2026).
    ...(o.free !== null && o.free <= 3 ? { free_units: o.free } : {}),
    // Итог со скидкой — без разбивки и без цены до скидки (Роман, 05.12 и 10.12.2026).
    price_total: `${sum(now)} сум за ${nightsRu(nights)}${kind === "bday" ? " — уже со скидкой на день рождения" : kind === "early" ? " — уже со скидкой раннего бронирования" : ""}`,
  };
  // Цен по ночам модели не даём (Роман, 16.12.2026: «короткий ответ, не перечислять
  // каждое число»): с ними она писала «6 000 000 (26.12 — 2 200 000, 27.12 — …)».
  // Итог — одной строкой; цена одной ночи — отдельным расчётом, если гость спросит.
  if (kidsAges.length) line.children = childrenNote(o.slug, adults, kidsAges, live, nights);
  line.prepay_50 = `${sum(now * stayRules.prepayShare)} сум`;
  // Сколько возьмёт онлайн-модуль: его ранний тариф, если он есть и действует.
  const online = (o.early && early.percent > 0 ? o.early.total : o.standard) + extra;
  return { line, total: now, full: o.standard + extra, online, kind, bdayLost: Boolean(bday) && bdayStay === null };
}

/**
 * Что гость может забронировать по этому расчёту — для заявки в Telegram-боте
 * (владелец, 09.12.2026: «бот берёт заявку и передаёт в основной аккаунт на
 * такую-то сумму»). Сумма — та же, что видел гость, посчитанная кодом.
 *
 * Свойство неперечисляемое: JSON.stringify его не видит, модели оно не уходит
 * и места в минутной квоте Groq не занимает.
 */
export type BookingOption = { slug: Slug; houses: number; amount: number; approx: boolean; package: boolean };
export type BookingMeta = {
  checkin: string;
  checkout: string;
  nights: number;
  adults: number;
  kids: number[];
  /** «2 взр., дети: 6 лет» — как в расчёте, для заявки администратору. */
  guestsRu: string;
  options: BookingOption[];
  /** Ночи вокруг новогоднего пакета — обычным тарифом, текстом расчёта. */
  note?: string;
};

function attachBooking(out: Record<string, unknown>, meta: BookingMeta): void {
  if (meta.options.length) Object.defineProperty(out, "booking", { value: meta, enumerable: false });
}

/** Данные для заявки из результата check_availability, если там есть что бронировать. */
export function bookingMeta(result: unknown): BookingMeta | undefined {
  return result && typeof result === "object" ? (result as { booking?: BookingMeta }).booking : undefined;
}

type House = { adults: number; kids: number[] };

/**
 * Как группа делится по шале: взрослые — поровну, каждый ребёнок (старшие
 * первыми) — в шале, где сейчас меньше занятых мест. Так дети чаще попадают в
 * стандарт без доплаты — как рассадил бы администратор.
 */
function splitGroup(adults: number, kids: number[], houses: number): House[] {
  const list: House[] = Array.from({ length: houses }, (_, i) => ({
    adults: Math.floor(adults / houses) + (i < adults % houses ? 1 : 0),
    kids: [],
  }));
  const taken = (h: House) => h.adults + h.kids.filter((a) => a >= extraGuestPricing.chargedFromAge).length;
  for (const a of [...kids].sort((x, y) => y - x)) {
    list.reduce((best, h) => (taken(h) < taken(best) ? h : best)).kids.push(a);
  }
  return list;
}

function houseWho(h: House): string {
  return `${h.adults} взр.${h.kids.length ? ` + дети ${h.kids.map(age).join(", ")}` : ""}`;
}

/**
 * Проверка проживания на даты — то, что увидит модель.
 *
 * Компактно и по-русски: результат инструмента занимает место из минутной
 * квоты Groq, а второй проход пишет ответ на языке гостя сам.
 */
export async function quoteStay(input: QuoteInput, live: Pick<LivePricing, "extraGuest">, today = todayTashkent()) {
  const kidsAll = ages(input.children_ages);
  const teens = kidsAll.filter((a) => a >= extraGuestPricing.adultFromAge).length;
  const kids = kidsAll.filter((a) => a < extraGuestPricing.adultFromAge);
  const adultsAsked = Math.min(Math.max(Math.round(Number(input.adults) || 2), 1), 30);
  const adults = adultsAsked + teens;
  const guests = adults + kids.filter((a) => a >= extraGuestPricing.chargedFromAge).length;

  let checkin = String(input.checkin ?? "").trim();
  let checkoutIn = typeof input.checkout === "string" ? input.checkout.trim() : undefined;
  /*
   * Проверка 09.12.2026: «20 декабря» вместо 2026-12-20 строкой меньше
   * сегодняшней даты — и гость получал бы «дата уже прошла». Не дата — так и
   * говорим модели, с форматом и сегодняшним днём.
   */
  if (!realDate(checkin)) return { ok: false, error: "bad_dates", hint: `Даты — строго ГГГГ-ММ-ДД, настоящие. Сегодня ${today}.` };
  /*
   * «20 января» в декабре — это январь следующего года, а модель иногда ставит
   * текущий. Прошлого больше чем на неделю гость бронировать не может — берём
   * тот же день через год и говорим об этом. Ближе недели — вероятно, ошибка в
   * дне недели: честно «дата прошла».
   */
  let yearNote: string | undefined;
  if (checkin < today && daysBetween(checkin, today) > 7) {
    checkin = nextYear(checkin);
    if (checkoutIn && realDate(checkoutIn)) checkoutIn = nextYear(checkoutIn);
    yearNote = `Дата без года понята как ${ddmm(checkin)}.${checkin.slice(0, 4)} — ближайшая будущая.`;
  }
  if (checkin < today) return { ok: false, error: "date_in_past", today };
  if (checkin > addDays(today, 400)) return { ok: false, error: "too_far", hint: "Бронь открыта примерно на год вперёд — уточни у гостя год." };
  input = { ...input, checkin, checkout: checkoutIn };

  // Больше, чем помещается в самый большой домик, — считаем несколько шале.
  const maxOne = OCC.cottage.max;
  const houses = guests > maxOne ? Math.ceil(guests / maxOne) : 1;
  const perHouseAdults = Math.ceil(adults / houses);

  const res = await checkStay({ checkin, checkout: input.checkout, adults: Math.min(perHouseAdults, 8) });
  if (!res.ok) return { ok: false, error: res.error };
  /*
   * Пустой ответ без квот — это «онлайн закрыто» ИЛИ «на такую компанию
   * свободного нет». 09.12.2026: на 26.12 для 4 взрослых движок ответил пусто,
   * модель сказала «продажа закрыта», а на деле заняты только шале — глэмпинг
   * на двоих свободен. Сверяем по двум взрослым.
   */
  let onlyFor2: Set<Slug> | null = null;
  if (!res.quotas && !res.offers.length && perHouseAdults > 2) {
    const two = await checkStay({ checkin, checkout: input.checkout, adults: 2 });
    if (two.ok && (two.quotas || two.offers.length)) onlyFor2 = new Set(two.offers.map((o) => o.slug));
  }

  const nights = nightsBetween(res.checkin, res.checkout);
  const out: Record<string, unknown> = {
    ok: true,
    dates: `${ddmm(res.checkin)} ${weekday(res.checkin)} → ${ddmm(res.checkout)} ${weekday(res.checkout)} ${res.checkout.slice(0, 4)}, ${nightsRu(nights)}`,
    guests: `${adults} взр.${teens ? ` (в т.ч. ${kidsAll.filter((a) => a >= extraGuestPricing.adultFromAge).map(age).join(", ")} — с ${extraGuestPricing.adultFromAge} лет по взрослой цене)` : ""}${kids.length ? `, дети: ${kids.map(age).join(", ")}` : ""}`,
    days_before_checkin: daysBetween(today, res.checkin),
    ...(yearNote ? { year: yearNote } : {}),
  };
  const booking: BookingMeta = {
    checkin: res.checkin,
    checkout: res.checkout,
    nights,
    adults,
    kids,
    guestsRu: String(out.guests),
    options: [],
  };

  if (!kidsAll.length) {
    out.children_rules = newYearNights(res.checkin, res.checkout) && res.offers.length === 0
      ? "Если гость ещё не сказал, будут ли дети, — спроси, сколько им лет; цены за детей в пакете — в new_year."
      : childrenRules(live);
  }

  if (newYearNights(res.checkin, res.checkout) && res.offers.length === 0) {
    out.new_year = newYearPackageLine();
    /*
     * «30 декабря – 2 января»: ночь 30.12 продаётся обычным тарифом, и
     * администратор назвал бы её цену рядом с пакетом. Проверка 09.12.2026:
     * консьерж отвечал одним пакетом, а про 30.12 молчал.
     */
    const y = Number(res.checkin.slice(0, 4));
    const eve = hasNight(res.checkin, res.checkout, `${y}-12-31`) ? `${y}-12-31` : `${y - 1}-12-31`;
    const after = addDays(eve, 2);
    const outside: string[] = [];
    for (const [from, to] of [[res.checkin, eve], [after, res.checkout]]) {
      if (from >= to) continue;
      const sub = (await quoteStay({ ...input, checkin: from, checkout: to }, live, today)) as Record<string, unknown>;
      const rooms = (sub.rooms as Record<string, string | number>[] | undefined) ?? [];
      const priced = rooms.map((r) => `${r.room} — ${r.all_houses ?? r.price_total}`);
      const none = (sub.not_available as string[] | undefined) ?? [];
      if (priced.length || none.length) outside.push(`${sub.dates}: ${[...priced, ...none].join("; ")}`);
      else if (sub.no_free) outside.push(`${ddmm(from)}–${ddmm(to)}: свободных домиков нет`);
    }
    if (outside.length) {
      out.nights_outside_package = `Остальные ночи — по обычному тарифу, отдельно от пакета (всё вместе оформит администратор): ${outside.join(" | ")}`;
    }
    // Заявка на пакет: цена пакета на базовое число гостей; доп. гостей и ночи
    // вокруг пакета досчитает администратор — они в заявке текстом.
    const ny = promotions.find((p) => p.slug === "new-year-package");
    const pkg: [Slug, number][] = [
      ["glamping", ny?.packagePrices?.[0]?.amount ?? 0],
      ["cottage", ny?.packagePrices?.[1]?.amount ?? 0],
      ["yurt", NEW_YEAR_YURT_PACKAGE.amount],
    ];
    booking.options = pkg
      .filter(([slug, amount]) => amount > 0 && guests <= OCC[slug].max)
      .map(([slug, amount]) => ({ slug, houses: 1, amount, approx: false, package: true }));
    booking.note = [
      `Новогодний пакет 31.12–02.01; доплата за гостей сверх пакета — по условиям пакета.`,
      typeof out.nights_outside_package === "string" ? out.nights_outside_package : "",
    ]
      .filter(Boolean)
      .join(" ");
    attachBooking(out, booking);
    return out;
  }
  /*
   * Движок не вернул ничего — свободных домиков нет. Владелец, 12.12.2026: не
   * «онлайн-продажа закрыта, наличие уточняйте напрямую» (гость это читал как
   * «звоните»), а прямо «свободных домиков на сегодня нет» — и, как сделал бы
   * администратор, ближайшие свободные ночи.
   */
  if (!res.quotas && res.offers.length === 0 && !onlyFor2) {
    out.no_free = res.checkin === today ? "На сегодня свободных домиков нет." : `На ${ddmm(res.checkin)}–${ddmm(res.checkout)} свободных домиков нет.`;
    const fitting = (["glamping", "yurt", "cottage"] as Slug[]).filter(
      (slug) => childExtraPerNight(slug, adults, kids, live).fits && adults <= OCC[slug].max,
    );
    const near = await nearbyFree(res.checkin, fitting.length ? fitting : ["cottage"], today);
    if (near) out.nearby_free = near;
    return out;
  }

  // Праздничные ночи и ночь Сб→Вс скидку не получают — это решает earlyStayTotal по ночам.
  const early: EarlyCtx = { checkin: res.checkin, percent: earlyPercent(res.checkin, today) };
  // Онлайн-модуль возьмёт больше, чем насчитал код (скидку на брони с ночью
  // Сб→Вс и на юрту он не даёт) — гостю сказать, что скидку оформляет администратор.
  let onlineDiffers = false;
  // Гость назвал день рождения — скидка 15 % на одну ночь, если она в окне ±3 дня.
  const bdayAt = input.birthday ? birthdayNight(input.birthday, res.checkin, res.checkout) : null;
  const bday: BdayCtx | null = bdayAt?.night
    ? { night: bdayAt.night, birthday: bdayAt.birthday, percent: birthdayDiscount.percent }
    : null;
  let bdayUsed = false;
  let bdayLost = false;

  /*
   * Цена компании, разложенной по домикам: каждый домик — по своему составу.
   * Скидки не суммируются: ранняя на все домики или 15 % на одну ночь домика
   * именинника (первого) — что выгоднее.
   */
  const sumOf = (ls: { total: number }[]) => ls.reduce((s, l) => s + l.total, 0);
  const priceSplit = (list: { h: House; o: StayOffer; adults: number }[]) => {
    const run = (e: EarlyCtx, b: BdayCtx | null) =>
      list.map(({ h, o, adults: a }, i) => ({ h, ...offerLine(o, nights, h.kids, a, live, e, i === 0 ? b : null) }));
    let lines = run(early, null);
    if (bday) {
      const withBday = run({ ...early, percent: 0 }, bday);
      if (withBday[0].bdayLost) bdayLost = true;
      else if (withBday[0].kind === "bday" && sumOf(withBday) < sumOf(lines)) lines = withBday;
    }
    return lines;
  };

  if (houses > 1) {
    const chalet = res.offers.find((o) => o.slug === "cottage");
    const split = splitGroup(adults, kids, houses);
    out.group = `Группа ${guests} чел. в один домик не помещается: нужно ${houses} шале (${split.map(houseWho).join("; ")}).${guests > 10 ? " Группа больше 10 человек бронируется как обычные брони по домикам — без отдельного договора и писем." : ""}`;
    if (chalet) {
      /*
       * Итог — по каждому шале отдельно, тоже кодом: умножение модель делает
       * через раз. 09.12.2026: 9 взрослых считались как 2 шале по 5 —
       * «около 8 000 000» вместо 4 000 000 + 3 400 000 = 7 400 000, а из детей
       * группы одни попадали в итог дважды, другие — ни разу.
       */
      const offers = new Map<number, StayOffer | undefined>([[perHouseAdults, chalet]]);
      let approx = false;
      for (const h of split) {
        if (offers.has(h.adults)) continue;
        const r = await checkStay({ checkin, checkout: input.checkout, adults: h.adults });
        const o = r.ok ? r.offers.find((x) => x.slug === "cottage") : undefined;
        if (!o) approx = true;
        offers.set(h.adults, o);
      }
      const lines = priceSplit(
        split.map((h) => {
          // Движок не ответил на этот состав — берём цену большего шале: итог
          // тогда «около» и не меньше настоящего.
          const o = offers.get(h.adults) ?? chalet;
          return { h, o, adults: o === chalet ? perHouseAdults : h.adults };
        }),
      );
      bdayUsed = lines.some((l) => l.kind === "bday");
      const total = sumOf(lines);
      const full = lines.reduce((s, l) => s + l.full, 0);
      if (lines.some((l) => l.kind === "early" && l.online > l.total)) onlineDiffers = true;
      const about = approx ? "около " : "";
      booking.options = [{ slug: "cottage", houses, amount: total, approx, package: false }];
      out.rooms = [
        {
          room: `${houses} шале`,
          houses: lines.map((l) => `${houseWho(l.h)} — ${l.line.price_total}`).join("; "),
          all_houses: `${about}${sum(total)} сум за ${houses} шале${total < full ? (bdayUsed ? " (уже со скидкой на день рождения)" : " (уже со скидкой раннего бронирования)") : ""}, при брони через администратора предоплата 50% — ${about}${sum(total * stayRules.prepayShare)} сум`,
          enough_free: chalet.free === null ? "?" : chalet.free >= houses ? "да" : `нет — свободно только ${chalet.free}`,
        },
      ];
    } else {
      out.rooms = [];
      out.not_available = [onlyFor2?.has("cottage") ? `Шале — ${ASK_ADMIN}` : "Шале — на эти даты свободных нет"];
      const near = await nearbyFree(res.checkin, ["cottage"], today);
      if (near) out.nearby_free = near;
    }
  } else {
    const shown: Record<string, string | number>[] = [];
    const missing: string[] = [];
    const fitting: Slug[] = [];
    for (const slug of ["glamping", "yurt", "cottage"] as Slug[]) {
      const o = res.offers.find((x) => x.slug === slug);
      const fits = childExtraPerNight(slug, adults, kids, live).fits && adults <= OCC[slug].max;
      if (!fits) {
        missing.push(`${NAME[slug]} — не помещается (максимум ${OCC[slug].max})`);
        continue;
      }
      fitting.push(slug);
      if (!o) {
        missing.push(`${NAME[slug]} — ${onlyFor2?.has(slug) ? ASK_ADMIN : "на эти даты свободных нет"}`);
        continue;
      }
      const priced = offerLine(o, nights, kids, adults, live, early, bday);
      if (priced.kind === "early" && priced.online > priced.total) onlineDiffers = true;
      if (priced.kind === "bday") bdayUsed = true;
      if (priced.bdayLost) bdayLost = true;
      shown.push(priced.line);
      booking.options.push({ slug, houses: 1, amount: priced.total, approx: false, package: false });
    }
    // Предоплата — одной фразой на весь ответ, а не строкой под каждым
    // домиком: с prepay_50 в каждой строке модель так и писала «…, предоплата
    // 850 000 сум» трижды подряд (владелец: «отвечай как человек», 08.12.2026).
    if (shown.length) {
      // Онлайн на /bron модуль Exely списывает всю сумму — так задумано
      // (владелец, 09.12.2026); 50 % по оферте — бронь через администратора.
      // Роман, 10.12.2026, пп. 7–8: доплата за гостей — в общей сумме, 50 % от
      // неё. С 18.12.2026 (Политика возврата ред. № 2, п. 1.2) при брони на сайте
      // вся оплата считается предоплатой — «удерживается только 50 %» больше нет.
      out.prepay = `Через администратора домик закрепляет предоплата ${Math.round(stayRules.prepayShare * 100)}% от общей суммы (вносится в течение ${stayRules.prepayWithin.ru} после брони): ${shown.map((r) => `${r.room} — ${r.prepay_50}`).join(", ")}. Онлайн на странице бронирования сразу оплачивается вся сумма, и вся она считается предоплатой: удержания при отмене считаются от неё.`;
      for (const r of shown) delete r.prepay_50;
    }
    /*
     * Компания больше глэмпинга, а шале на даты нет — «можно в двух домиках»,
     * как сказал бы администратор. Проверка по шахматке 14.12.2026: в субботы
     * 19 и 26.12 шале раскуплены, глэмпинг свободен, а гости на четверых
     * слышали только «шале нет, есть 22–25.12».
     */
    const small: Slug[] = ["glamping", "yurt"];
    if (guests >= 3 && !fitting.some((slug) => small.includes(slug)) && !shown.some((r) => r.room === NAME.cottage)) {
      const split = splitGroup(adults, kids, 2);
      const offersFor = new Map<number, StayOffer[]>();
      // В каждом домике — хотя бы один взрослый: дети одни не живут.
      for (const h of split.every((x) => x.adults >= 1) ? split : []) {
        if (offersFor.has(h.adults)) continue;
        const r = await checkStay({ checkin, checkout: input.checkout, adults: h.adults });
        offersFor.set(h.adults, r.ok ? r.offers : []);
      }
      const pairs: string[] = [];
      for (const slug of small) {
        if (!split.every((h) => h.adults <= OCC[slug].max && childExtraPerNight(slug, h.adults, h.kids, live).fits)) continue;
        const list = split.map((h) => ({ h, o: offersFor.get(h.adults)?.find((x) => x.slug === slug), adults: h.adults }));
        // Нужно два свободных домика этого типа; free === null — движок числа не дал.
        if (list.some((x) => !x.o || (x.o.free !== null && x.o.free < 2))) continue;
        const lines = priceSplit(list as { h: House; o: StayOffer; adults: number }[]);
        if (lines.some((l) => l.kind === "early" && l.online > l.total)) onlineDiffers = true;
        if (lines.some((l) => l.kind === "bday")) bdayUsed = true;
        const total = sumOf(lines);
        const full = lines.reduce((s, l) => s + l.full, 0);
        const discount = total < full ? (lines.some((l) => l.kind === "bday") ? " (уже со скидкой на день рождения)" : " (уже со скидкой раннего бронирования)") : "";
        pairs.push(
          `2 × ${NAME[slug]} (${split.map(houseWho).join("; ")}) — ${sum(total)} сум за ${nightsRu(nights)}${discount}, предоплата 50% — ${sum(total * stayRules.prepayShare)} сум`,
        );
        booking.options.push({ slug, houses: 2, amount: total, approx: false, package: false });
        // «Не помещается» про этот тип рядом с «два таких домика» звучит как отказ.
        const i = missing.findIndex((m) => m.startsWith(`${NAME[slug]} — не помещается`));
        if (i >= 0) missing.splice(i, 1);
      }
      if (pairs.length) {
        out.two_houses = `В один домик компания не помещается, шале на эти даты нет — предложи разместиться в двух домиках: ${pairs.join(" | ")}`;
      }
    }
    out.rooms = shown;
    if (missing.length) out.not_available = missing;
    // Ничего подходящего — ближайшие свободные даты, как предложил бы администратор.
    if (!shown.length && fitting.length) {
      const near = await nearbyFree(res.checkin, fitting, today);
      if (near) out.nearby_free = near;
    }
  }
  if (onlineDiffers) {
    out.early_booking = "Цена со скидкой раннего бронирования — при брони через администратора: онлайн-модуль сайта на эти даты её не считает.";
  }
  if (bdayAt && input.birthday) {
    const bd = ddmm(bdayAt.birthday);
    out.birthday = !bday
      ? `День рождения ${bd}: ни одна ночь брони не попадает в окно за ${birthdayDiscount.windowDays} дня до и ${birthdayDiscount.windowDays} дня после — скидки на день рождения к этой брони нет.`
      : bdayUsed
        ? `Скидка ${birthdayDiscount.percent}% на день рождения (${bd}) уже в цене — на одну ночь в домике именинника; остальные ночи по тарифу. Называй гостю итог, без разбивки. Действует при брони через администратора (онлайн-модуль её не считает), паспорт или ID именинника — при заселении. С ранним бронированием не суммируется.`
        : bdayLost
          ? `Скидку на день рождения (${birthdayDiscount.percent}% на одну ночь) к этой цене добавит администратор: цен по ночам движок не отдал. Паспорт или ID именинника — при заселении.`
          : `Скидка на день рождения (${bd}) здесь меньше, чем раннее бронирование, — в цене раннее. Скидки не суммируются: к брони одна.`;
    if (bday && bdayUsed) {
      booking.note = `Скидка ${birthdayDiscount.percent}% на день рождения ${bd} — на ночь ${ddmm(bday.night)}, в домике именинника; паспорт или ID при заселении.`;
    }
  }
  out.terms = termsFor(res.checkin, today, res.checkout);
  attachBooking(out, booking);
  return out;
}

/**
 * Свободные ночи за период — для «когда есть свободное шале в январе».
 *
 * Подряд идущие свободные ночи склеиваются в промежутки: «12–14.01 (2–8 шт.,
 * от 3 000 000)». Распроданные ночи не перечисляются — их видно по разрыву.
 */
export async function quoteFreeNights(input: { from?: string; to?: string; room?: string }, today = todayTashkent()) {
  let from = String(input.from ?? "").trim() || today;
  let to = typeof input.to === "string" ? input.to.trim() : undefined;
  if (!realDate(from)) return { ok: false, error: "bad_dates", hint: `Даты — строго ГГГГ-ММ-ДД, настоящие. Сегодня ${today}.` };
  // «Свободно ли в январе?» в декабре — январь следующего года (как в quoteStay);
  // «что свободно в декабре?» 09.12 — с сегодняшнего дня, а не декабрь через год.
  if (from < today) {
    const end = to && realDate(to) ? to : addDays(from, 31);
    if (end <= today) {
      from = nextYear(from);
      if (to && realDate(to)) to = nextYear(to);
    } else from = today;
  }
  const res = await freeNights({ from, to });
  if (!res.ok) return { ok: false, error: res.error };

  // «шале» по-русски раньше не узнавался — и ответ приходил без единого домика (09.12.2026).
  const one = roomSlug(String(input.room ?? "any"));
  const want = (["glamping", "yurt", "cottage"] as Slug[]).filter((s) => one === "any" || one === s);

  const out: Record<string, unknown> = {
    ok: true,
    period: `ночи с ${ddmm(res.from)} по ${ddmm(new Date(Date.parse(`${res.to}T12:00:00Z`) - 86_400_000).toISOString().slice(0, 10))}`,
    note: "Даты — ночи заезда; промежуток подряд свободных ночей называй одним промежутком, по одной дате не перечисляй; «осталось N шт.» — домиков мало, иначе число домиков не называй; цена за ночь на 2 гостей, стандартный тариф. Цену с детьми и доп. гостями даст check_availability — спроси, сколько взрослых и есть ли дети (возраст).",
  };
  for (const s of want) out[NAME[s]] = freeRanges(res.byType[s]);
  // Ночи, на которые движок не вернул ничего, — «свободных нет»; новогодние — пакет через администратора.
  if (res.closed.length) out.no_free = `${res.closed.map(ddmm).join(", ")} — свободных домиков нет${res.closed.some((d) => d.endsWith("-12-31") || d.endsWith("-01-01")) ? " (31.12 и 01.01 — новогодний пакет, через администратора)" : ""}`;
  if (res.failed.length) out.unknown = `${res.failed.map(ddmm).join(", ")} — движок не ответил`;
  return out;
}