import { contacts } from "@/content/contacts";
import { stayRules } from "@/content/pricing";
import {
  SAZANCHIK_DELIVERY_PHONE,
  SAZANCHIK_EXTENSION,
  SAZANCHIK_INSTAGRAM_HANDLE,
  SAZANCHIK_SERVICE_PERCENT,
} from "@/content/restaurant-media";
import type { Category, Dish, RestaurantSettings } from "@/lib/restaurant/model";
import { localizePortion } from "@/lib/restaurant/portion";
import { pickText } from "@/lib/restaurant/rules";
import { toOldUzbek } from "@/lib/uz-alphabet";

/**
 * Ресторан «Сазанчик» для консьержа — из той же базы, что страница /restaurant.
 *
 * Владелец, 08.12.2026: «обучи по ресторану и меню», «если спросят, завтрак
 * включён или обед, ужин — должен правильный ответ». Меню, цены и наличие
 * меняет ресторан в админке, поэтому консьерж не держит их в брифинге, а
 * читает при вопросе: правка в админке доходит до ответа через минуту (кэш
 * меню), без выкладки.
 *
 * Всё меню (≈135 строк) в минутную квоту Groq не влезает, поэтому без запроса
 * отдаются разделы с вилкой цен, а с запросом — найденные блюда.
 */

type Lang = "ru" | "uz" | "en";
type Menu = { categories: Category[]; dishes: Dish[] };

const SITE = "https://chimgandarbaza.uz";

/** 85000 → «85 000». */
function sum(n: number): string {
  return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

/**
 * Что входит в проживание из еды — короткой строкой, её же повторяет брифинг.
 * Владелец, 08.12.2026: на «обед/ужин включён?» — только правильный ответ.
 */
export function mealsLine(): string {
  return `В проживание входит ТОЛЬКО завтрак — шведский стол, ежедневно ${stayRules.breakfast}, без доплаты и заказа. Обед и ужин НЕ включены (ни полупансиона, ни «всё включено»): в ресторане «Сазанчик» по меню, за отдельную плату. Исключение — новогодний пакет: в него входят гала-ужин 31.12, поздний завтрак и плов 1.01, завтраки 1 и 2 января.`;
}

/** Сведения о ресторане: где, когда, как связаться, обслуживание. */
export function restaurantInfo(settings: RestaurantSettings, lang: Lang): string {
  const hours = settings.hoursOpen && settings.hoursClose ? `Часы работы: ${settings.hoursOpen}–${settings.hoursClose}.` : "Часы работы на сайте не указаны — подскажет ресторан по телефону.";
  const phones = settings.phones.length ? settings.phones.join(", ") : contacts.phone;
  return [
    `Ресторан «${settings.name[lang]?.trim() || pickText(settings.name, "ru")}» — на территории курорта, открыт для всех, в том числе для гостей дневного отдыха и тех, кто не живёт у нас. Кухня, бар, завтраки; зал с окнами на горы и терраса.`,
    hours,
    `Цены в сумах; обслуживание — +${SAZANCHIK_SERVICE_PERCENT}% к счёту.`,
    `Телефон ресторана: ${phones}. Из домика — внутренний номер ${SAZANCHIK_EXTENSION}. Доставка и еда с собой — ${SAZANCHIK_DELIVERY_PHONE} (готовят, упаковывают, выдают через окно выдачи).`,
    `Блюда «на заказ» (праздничный плов, казан-кабоб и др.) — только по предварительному заказу по телефону.`,
    `Онлайн-заказа и брони столов на сайте нет — не предлагай их. Бар и напитки в меню сайта не опубликованы — про напитки (в т.ч. алкоголь) уточнять в ресторане; блюд и цен, которых нет в справке, не выдумывай.`,
    settings.state === "hidden"
      ? `Instagram ${SAZANCHIK_INSTAGRAM_HANDLE}.`
      : `Меню с фото: ${SITE}/${lang}/restaurant. Instagram ${SAZANCHIK_INSTAGRAM_HANDLE}.`,
  ].join("\n");
}

/** Для поиска: нижний регистр, ё → е, узбекская латиница — к одному написанию. */
function norm(text: string): string {
  return toOldUzbek(text.toLowerCase().replace(/ё/g, "е").replace(/[‘’ʻ`]/g, "'"));
}

const STOP = new Set(
  [
    "есть", "ли", "у", "вас", "какие", "какой", "какая", "какое", "сколько", "стоит", "стоят", "цена", "цены", "меню", "что",
    "блюда", "блюдо", "ресторан", "ресторане", "можно", "заказать", "покушать", "поесть", "еда", "еды", "кухня", "почем",
    "почём", "сум", "the", "do", "you", "have", "menu", "price", "prices", "how", "much", "is", "there", "what", "food",
    "restaurant", "dish", "dishes", "narxi", "narx", "qancha", "bormi", "bor", "menyu", "taom", "taomlar", "restoran",
  ].map(norm),
);

/**
 * Грубая основа, чтобы ловить падежи: «шашлыки» → «шашлы», «супов» → «суп»,
 * «плов» → «пло». Короче трёх букв основа не бывает.
 */
function stems(query: string): string[] {
  return norm(query)
    .split(/[^a-zа-я0-9'ʼ-]+/i)
    .filter((w) => w.length >= 3 && !STOP.has(w))
    .map((w) => (w.length >= 5 ? w.slice(0, Math.max(3, w.length - 2)) : w.length === 4 ? w.slice(0, 3) : w));
}

/** Вопрос не о блюде, а о том, входит ли еда в проживание. */
const MEAL_RE = /(завтрак|обед|ужин|питани|пансион|включ|breakfast|lunch|dinner|meal|board|included|nonushta|tushlik|kechki ovqat|ovqatlanish)/;

function titles(v: { ru: string; uz: string; en: string }): string {
  return norm(`${v.ru} ${v.uz} ${v.en}`);
}

function dishLine(d: Dish, lang: Lang): string {
  const name = pickText(d.title, lang);
  const ru = lang !== "ru" && d.title.ru && d.title.ru !== name ? ` (${d.title.ru})` : "";
  const portion = d.portion ? `, ${localizePortion(d.portion, lang)}` : "";
  const mark = d.availability === "unavailable" ? " — сейчас нет" : d.availability === "preorder" ? " — под заказ, звонить заранее" : "";
  return `${name}${ru} — ${sum(d.price)}${portion}${mark}`;
}

/** Цены 0 сайт не публикует — консьерж тоже. */
function priced(menu: Menu): Menu {
  return { categories: menu.categories, dishes: menu.dishes.filter((d) => d.price > 0) };
}

/** Разделы меню с вилкой цен: «Салаты (12): 45 000–100 000». */
export function menuSections(menu: Menu, lang: Lang): string {
  const m = priced(menu);
  return m.categories
    .map((c) => {
      const list = m.dishes.filter((d) => d.categoryId === c.id);
      if (!list.length) return "";
      const prices = list.map((d) => d.price);
      const lo = Math.min(...prices);
      const hi = Math.max(...prices);
      return `${pickText(c.title, lang)} (${list.length}): ${lo === hi ? sum(lo) : `${sum(lo)}–${sum(hi)}`}`;
    })
    .filter(Boolean)
    .join("; ");
}

/**
 * Блюда по запросу гостя: совпадение с разделом — весь раздел, с блюдом —
 * блюдо. Названия — на языке гостя и, если он не русский, ещё по-русски: так
 * их понимает официант.
 */
export function findDishes(menu: Menu, query: string, lang: Lang): { lines: string[]; total: number } {
  const keys = stems(query);
  if (!keys.length) return { lines: [], total: 0 };
  const m = priced(menu);
  const hit = (text: string) => keys.some((k) => text.includes(k));
  const lines: string[] = [];
  let total = 0;
  for (const c of m.categories) {
    const list = m.dishes.filter((d) => d.categoryId === c.id);
    const whole = hit(titles(c.title));
    const found = whole ? list : list.filter((d) => hit(titles(d.title)));
    if (!found.length) continue;
    total += found.length;
    lines.push(`${pickText(c.title, lang)}: ${found.map((d) => dishLine(d, lang)).join("; ")}`);
  }
  const loose = m.dishes.filter((d) => d.categoryId === null && hit(titles(d.title)));
  if (loose.length) {
    total += loose.length;
    lines.push(loose.map((d) => dishLine(d, lang)).join("; "));
  }
  return { lines, total };
}

/**
 * Ответ lookup_facts('menu') — одной строкой справки, которую
 * concierge режет под остаток квоты (clipFacts).
 */
export function restaurantAnswer(
  settings: RestaurantSettings,
  menu: Menu,
  query: string,
  lang: Lang,
  opts: { fromMessage?: boolean } = {},
): string {
  const q = query.trim();
  const aboutMeals = MEAL_RE.test(norm(q));
  // Ответ на вопрос — первым: concierge режет справку с конца под квоту.
  const head: string[] = aboutMeals ? [mealsLine()] : [];
  const parts = [restaurantInfo(settings, lang), ...(aboutMeals ? [] : [mealsLine()])];
  const m = priced(menu);
  // Раздел скрыт владельцем — меню на сайте не готово или устарело.
  if (settings.state === "hidden") {
    parts.push("Меню ресторана на сайте сейчас скрыто — блюда и цены не называй, их подскажет ресторан по телефону.");
    return [...head, ...parts].join("\n");
  }
  if (!m.dishes.length) {
    parts.push("Меню на сайте сейчас пустое — блюда и цены подскажет ресторан по телефону. Цен не выдумывай.");
    return [...head, ...parts].join("\n");
  }
  if (q && !aboutMeals) {
    const { lines } = findDishes(m, q, lang);
    if (lines.length) {
      head.push(`НАЙДЕНО В МЕНЮ по «${q}» (цена в сумах, без ${SAZANCHIK_SERVICE_PERCENT}% обслуживания):\n${lines.join("\n")}`);
      // Справка к сообщению гостя едет в первом же запросе, а он у Groq и так
      // почти упирается в 8 000 токенов (узбекская подсказка ~6 400). Блюда
      // нашлись — разделы (~800 знаков) и правило питания (оно есть в
      // брифинге) не нужны (08.12.2026).
      if (opts.fromMessage) return [...head, restaurantInfo(settings, lang)].join("\n");
    } else if (!opts.fromMessage) {
      // Меню сайта — не всё, что есть: бар и напитки в нём не опубликованы.
      // По всему сообщению гостя («шале на 20-е и есть ли ресторан?») блюдо
      // может просто не называться — тогда «не нашлось» только путает.
      head.push(
        `«${q}» в опубликованном меню не нашлось. Цену не выдумывай и не утверждай, что этого нет в ресторане: бар, напитки и сезонные блюда могут быть не в меню сайта — предложи уточнить по телефону ресторана и назови похожее из разделов.`,
      );
    }
  }
  parts.push(`РАЗДЕЛЫ МЕНЮ (число блюд: цены от–до, сум): ${menuSections(m, lang)}. Про конкретное блюдо или раздел — lookup_facts('menu') с query.`);
  return [...head, ...parts].join("\n");
}
