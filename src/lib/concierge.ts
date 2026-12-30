import { buildSystemPrompt, DISCLAIMER_ANY, languageDirective, languageDirectiveFor, matchDisclaimerLanguage, replyLanguage, uzWithholdingWording } from "@/lib/ai-context";
import { cleanGuestText, isRussianCyrillic, isUzbekCyrillic, toUzbekCyrillic, uzCyrillicToLatin, uzLatinOnly } from "@/lib/guest-text";
import { extraGuestPricing } from "@/content/pricing";
import { refundHint } from "@/lib/refund-hint";
import { toNewUzbek, toOldUzbek } from "@/lib/uz-alphabet";
import { amenitiesBrief, promoBrief, quickFacts, activityBrief, tubingBrief } from "@/lib/venue-facts";
import { getPricing } from "@/lib/pricing-live";
import { bookingMeta, calendarHint, kidsQuestion, quoteFreeNights, quoteStay, type BookingMeta } from "@/lib/stay-quote";
import { getChimganWeather, weatherInfo } from "@/lib/bot-weather";
import { TOPICS, venueTopic, type Topic } from "@/lib/venue-topics";
import { restaurantAnswer } from "@/lib/restaurant-brief";
import { answerBudget, askAi, clipFacts, dropCutTail, factsRoom, htmlToChat, isHardQuestion, reasoningEffort, spareChars, type AiKind, type AiOutcome, type Effort } from "@/lib/ai-provider";

/**
 * Консьерж сайта — один на два канала.
 *
 * До 07.12.2026 весь разбор вопроса жил прямо в app/api/chat/route.ts. Теперь
 * тем же «мозгом» отвечает и ИИ-помощник в Telegram @ChimganDarbazaChatBot
 * (lib/assistant-bot.ts): правила отмены по оферте, три языка,
 * узбекская новая латиница, расчёт ступени отмены кодом — всё, что годами
 * правилось на сайте, — не должно расходиться между сайтом и Telegram.
 */

/**
 * Live weather for the concierge, shaped for a model rather than a chat card.
 * Same open-meteo source and 10-minute cache the Telegram bot uses, so the two
 * assistants can't quote different temperatures for the same afternoon.
 */
/**
 * Ресторан «Сазанчик» — меню и настройки из базы, как на /restaurant.
 * Модуль базы грузится только при вопросе про ресторан: остальным ответам
 * (и тестам) Postgres не нужен. Сбой базы читатель не роняет — меню пустое,
 * и справка велит не выдумывать цены.
 */
async function restaurantFacts(query: string, lang: ConciergeLocale, opts: { fromMessage?: boolean } = {}): Promise<string> {
  const { getRestaurantMenu, getRestaurantSettings } = await import("@/lib/restaurant/live");
  const [settings, menu] = await Promise.all([getRestaurantSettings(), getRestaurantMenu()]);
  return restaurantAnswer(settings, menu, query, lang, opts);
}

/**
 * Справка, подложенная к вопросу заранее — по его смыслу, без вызова
 * инструмента.
 *
 * Проверка на проде 08.12.2026: на «Какие супы есть в ресторане?» модель меню
 * не открыла и ответила «широкий выбор» с телефоном курорта, на «Можно на Новый
 * год?» — пообещала перенос предоплаты (пакет без возврата И переноса) и не
 * назвала цен. Вызов инструмента — её решение, и она его не принимала. Когда
 * тема видна по словам гостя, справку даёт код: факты точные, а ответ — за
 * один проход вместо двух, то есть вдвое меньше токенов из минутной квоты
 * Groq (два тяжёлых вопроса за минуту и так упираются в неё — тогда 502).
 *
 * Одна справка на вопрос, акции — первыми: «ужин на Новый год» — это пакет.
 */
const PROMO_Q = /(нов(ый|ого|ом|ым)\s+год|новогод|31\s*декабр|31\.12|1\s*января|yangi\s*yil|new\s*year|акци|скидк|aksiya|chegirma|discount|promo|день\s*рожд|birthday|tug'ilgan)/;
// Без «кухн» (кухня в шале — не ресторан) и с границами там, где корень живёт
// в чужих словах: «с супругой», «приеду», «рыбалка», «среда».
const FOOD_Q =
  /(ресторан|сазанчик|меню|блюд|суп(?!р)|шашлык|плов|пицц|салат|десерт|рыб(а|ы|у|ой|ное)(?![а-я])|поесть|покушать|перекус|обед|ужин|завтрак|питани|(?<![а-я])ед[ауы](?![а-я])|напит|пиво|вино|кофе|restoran|sazanchik|menyu|taom|ovqat|tushlik|nonushta|ichimlik|restaurant|menu|food|dish\b|lunch|dinner|breakfast|meal|drink)/;

// Тюбинг: цена — за пакет, итог на компанию не считать, ребёнок — в паре со взрослым.
const TUBING_Q = /(тюбинг|ватрушк|спуск|tubing|tyubing|uchish)/;

// Багги, «Снежок», санки — и общее «чем заняться зимой». «Снежок» без «снежно».
const ACTIVITY_Q =
  /(багги|снежок|снежк[аеиу]|санк[аеиу]|санок|санях|(?<![а-я])сани(?![а-я])|снегоход|квадроцикл|активност|развлечени|чем\s+(можно\s+)?заняться|baggi|snejok|snezhok|(?<![a-z])chana|qor\s+avto|faol\s+dam|nima\s+qilish\s+mumkin|buggy|buggies|sled|snowmobile|activit|things\s+to\s+do)/;

// Удобства в домике: кухня, плита, холодильник, Wi-Fi, ванна — по списку с сайта.
const AMENITY_Q =
  /(кухн|плит[аеуы]|холодильн|микроволн|чайник|посуд|удобств|телевизор|кондиционер|ванн|фен(?![а-я])|wi-?fi|вай-?фай|oshxona|muzlatgich|choynak|idish|kitchen|stove|fridge|kettle|microwave|amenit|bathtub|hair\s*dryer)/;

async function mainFacts(question: string, q: string, lang: ConciergeLocale): Promise<string> {
  if (PROMO_Q.test(q)) return promoBrief();
  if (FOOD_Q.test(q)) return await restaurantFacts(question, lang, { fromMessage: true });
  // «Тюбинг и багги почём?» — обе справки сразу.
  const outdoor = [
    ...(ACTIVITY_Q.test(q) ? [activityBrief(await getPricing(), lang)] : []),
    ...(TUBING_Q.test(q) ? [tubingBrief(await getPricing(), lang)] : []),
  ];
  if (outdoor.length) return outdoor.join("\n");
  if (AMENITY_Q.test(q)) return amenitiesBrief();
  return "";
}

/**
 * Основная справка (акции, ресторан, тюбинг, удобства) плюс короткие ответы
 * на частые вопросы — quickFacts (Роман, сверка консьержа 10.12.2026).
 */
async function factsForQuestion(question: string, lang: ConciergeLocale): Promise<string> {
  const q = toOldUzbek(question.toLowerCase().replace(/ё/g, "е"));
  const parts: string[] = [];
  try {
    parts.push(await mainFacts(question, q, lang));
  } catch (e) {
    console.error("[chat] справка к вопросу не собрана:", e instanceof Error ? e.message : e);
  }
  try {
    parts.push(quickFacts(q, await getPricing()));
  } catch (e) {
    console.error("[chat] короткая справка не собрана:", e instanceof Error ? e.message : e);
  }
  return parts.filter(Boolean).join("\n");
}

async function weatherForConcierge() {
  const res = await getChimganWeather();
  if (!res.ok) return { ok: false, error: "weather_unavailable" };
  const w = res.data;
  const { desc } = weatherInfo(w.code);
  return {
    ok: true,
    place: "Chimgan Darbaza, 1700 м",
    now: { tempC: w.tempC, feelsLikeC: w.feelsC, windKmh: w.windKmh, description: desc },
    today: { minC: w.todayMin, maxC: w.todayMax },
    tomorrow: { minC: w.tomorrowMin, maxC: w.tomorrowMax },
  };
}

export type ChatMsg = { role: "user" | "assistant"; content: string };
export type ConciergeLocale = "ru" | "uz" | "en";
/** booking — что можно забронировать по расчёту этого ответа (заявка в Telegram-боте). */
export type ConciergeResult = { ok: true; reply: string; booking?: BookingMeta } | { ok: false; error: string };

type ToolCall = { id: string; function: { name: string; arguments: string } };
type GroqMsg = {
  role: string;
  content?: string | null;
  tool_calls?: ToolCall[];
  tool_call_id?: string;
};
type GroqUsage = {
  prompt_tokens?: number;
  completion_tokens?: number;
  total_tokens?: number;
  /** Groq кэширует общее начало подсказки; закэшированное не считается в минутный лимит. */
  prompt_tokens_details?: { cached_tokens?: number };
};
type GroqResponse = { choices?: Array<{ message?: GroqMsg; finish_reason?: string }>; usage?: GroqUsage };

/**
 * Prompt and completion tokens, separately, in the log.
 *
 * The quota header gives a total; billing everywhere charges input and output
 * at different rates — often by an order of magnitude — so a total cannot
 * answer "what would this cost elsewhere". This can.
 *
 * cached — сколько входа Groq взял из кэша (10.12.2026): по документации
 * Groq такие токены в минутную квоту не идут. Ноль в каждой строке — кэш не
 * срабатывает, и каждый вопрос стоит ~6 900 из 8 000 токенов минуты.
 */
function logUsage(where: string, model: string, usage?: GroqUsage) {
  if (!usage) return;
  console.log(
    `[chat] usage ${where} ${model}: in=${usage.prompt_tokens ?? "?"} cached=${usage.prompt_tokens_details?.cached_tokens ?? 0} out=${usage.completion_tokens ?? "?"} total=${usage.total_tokens ?? "?"}`,
  );
}

// Инструменты консьержа: шахматка и цены Exely, справка по темам, погода.
const TOOLS = [
  {
    type: "function",
    function: {
      name: "check_availability",
      // The description used to end "...стоимость услуг/бассейна", which sent
      // the model to Exely for the pool — and a tool description outweighs a
      // prose rule, so it went there despite three separate instructions not
      // to. Дневные услуги здесь по-прежнему исключены прямо.
      description:
        "Шахматка и цены ПРОЖИВАНИЯ (глэмпинг, шале, юрта) на конкретные даты из системы бронирования Exely: сколько домиков свободно, цена за все ночи (со скидкой раннего бронирования или на день рождения, если действует), предоплата 50% и условия отмены для этой брони. Вызывай на любой вопрос про свободные домики, цену ночёвки или бронь на дату. НЕ для дневных услуг (тюбинг, въезд) — их прайс в знаниях. Даты — YYYY-MM-DD.",
      parameters: {
        type: "object",
        properties: {
          checkin: { type: "string", description: "Дата заезда YYYY-MM-DD" },
          checkout: { type: "string", description: "Дата выезда YYYY-MM-DD; не указана — одна ночь" },
          adults: { type: "integer", description: "Взрослых (12 лет и старше), по умолчанию 2" },
          children_ages: { type: "array", items: { type: "integer" }, description: "Возраст каждого ребёнка, если гость назвал (12+ код посчитает взрослым)" },
          birthday: {
            type: "string",
            description:
              "День рождения именинника MM-DD (год не нужен; формат служебный — гостю его не пиши) — только если гость сам сказал, что у кого-то из гостей день рождения рядом с датами. Скидку 15% на одну ночь и саму ночь посчитает код.",
          },
        },
        required: ["checkin"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "find_free_dates",
      description:
        "Свободные ночи по шахматке Exely за период до 31 ночи — когда гость спрашивает «когда есть места», «какие даты свободны в январе», «ближайшие свободные выходные». Даты — YYYY-MM-DD.",
      parameters: {
        type: "object",
        properties: {
          from: { type: "string", description: "Первая ночь периода YYYY-MM-DD" },
          to: { type: "string", description: "День после последней ночи YYYY-MM-DD" },
          room: { type: "string", enum: ["any", "glamping", "chalet", "yurt"], description: "Тип домика, по умолчанию any" },
        },
        required: ["from"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "lookup_facts",
      description:
        "Подробности, которых нет в кратком брифинге: бассейн (pool), ресторан «Сазанчик» — меню, цены блюд, часы, что из еды входит в проживание (menu; блюдо или раздел — в query), дорога, карты и расстояния до Чимгана, Амирсоя, Бельдерсая (directions), отмена, перенос и возврат денег (policy), как забронировать и оплатить (booking), правила проживания — курение, закрытая дорога, претензии, группы, форс-мажор, животные (rules), правила тюбинга (tubing), мангал, дрова, парковка (extras), состав домиков (rooms), акции и новогодний пакет (promo). Вызывай ВМЕСТО «уточните у администратора».",
      parameters: {
        type: "object",
        properties: {
          topic: {
            type: "string",
            enum: [...TOPICS],
            description: "Тема, по которой нужны подробности",
          },
          query: { type: "string", description: "Для menu: блюдо или раздел, как сказал гость («плов», «супы»)" },
        },
        required: ["topic"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_weather",
      description:
        "Живая погода в Чимгане на территории курорта (1700 м): сейчас, минимум/максимум сегодня и завтра. Вызывай ВСЕГДА, когда гость спрашивает про погоду, температуру, холодно ли, что надеть, стоит ли ехать. Без вызова температуру не называй.",
      parameters: { type: "object", properties: {} },
    },
  },
];

async function callModel(
  kind: AiKind,
  messages: GroqMsg[],
  withTools: boolean,
  effort: Effort = reasoningEffort(kind),
  avoidModel?: string,
): Promise<AiOutcome> {
  const body: Record<string, unknown> = {
    messages,
    temperature: 0.15,
    max_tokens: answerBudget(kind),
    // Только для gpt-oss у Groq — остальным адресатам askAi его не передаёт.
    reasoning_effort: effort,
  };
  /**
   * Инструменты объявляются ВСЕГДА, даже во втором проходе, где вызывать их
   * уже нельзя.
   *
   * После первого прохода в истории остаются сообщения с tool_calls. Запрос
   * без поля tools совместимый с OpenAI API отвергает с 400 — история ссылается
   * на инструменты, которых в запросе нет. Правильный запрет — не убирать
   * tools, а поставить tool_choice: "none".
   */
  body.tools = TOOLS;
  body.tool_choice = withTools ? "auto" : "none";
  const picked = await askAi(kind, body, 15_000, avoidModel);

  /**
   * The quota, in the log, on every call.
   *
   * Groq reports the remaining per-minute allowance in response headers. Without
   * this the only signal that the site is at its ceiling is a guest getting a
   * 502 — which is how the concierge managed to be down all day unnoticed. One
   * line per call makes "how close are we" answerable before it breaks, and
   * makes the case for a paid tier a measurement rather than an argument.
   */
  if (!picked.ok) return picked; // никто не ответил — квоту читать не с чего
  const { res, target } = picked;
  const remaining = res.headers.get("x-ratelimit-remaining-tokens");
  const limit = res.headers.get("x-ratelimit-limit-tokens");
  if (limit) {
    console.log(
      `[chat] quota ${target.model}: ${remaining ?? "?"}/${limit} tokens left this minute` +
        ` (reset ${res.headers.get("x-ratelimit-reset-tokens") ?? "?"}, http ${res.status})`,
    );
  }

  return picked;
}

/**
 * Перебор провайдеров живёт в ai-provider.askAi: две модели Groq → xAI → шлюз
 * Vercel, с короткой паузой на 429 и переходом дальше по остальным кодам. Здесь остаётся
 * только имя, к которому привык остальной файл.
 */
const callWithFallback = callModel;

/**
 * The "I may be wrong — the administrator will confirm" line belongs on prices
 * and availability, where a human really does decide. On a weather answer it
 * reads as nonsense: the temperature comes from open-meteo, not from the front
 * desk. The prompt says so, but a 20–120B model still tacks it on maybe a third
 * of the time, so this enforces it.
 *
 * 08.12.2026 (проверка на проде): оговорка стояла и под «завтрак включён?»,
 * «какие супы?», «ты бот?» — сухо и лишне, владелец просил бота приветливее.
 * Теперь она остаётся, только если ход трогал шахматку (цены, свободные
 * домики) или гость спрашивал про бронь, оплату, отмену, возврат, перенос.
 */
const BOOKING_WORDS = /(брон|оплат|предоплат|отмен|возврат|верн|перен|цен|стоим|сколько|bron|tölov|to'lov|bekor|qaytar|köçir|ko'chir|narx|qancha|book|pay|cancel|refund|resched|price|cost|how much)/i;
/** «Завтрак включён в стоимость?» — про питание, а не про цену (прод, 08.12.2026). */
const INCLUDED_IN_PRICE = /(включ[а-я]*|вход(ит|ят))\s+в\s+(стоимост|цен)[а-я]*|narx(i)?ga\s+kir[a-z']*|included\s+in\s+the\s+(price|cost|rate)/g;

function stripDisclaimer(reply: string, toolsUsed: Set<string>, question = ""): string {
  if (toolsUsed.has("check_availability") || toolsUsed.has("find_free_dates")) return reply;
  if (BOOKING_WORDS.test(toOldUzbek(question.toLowerCase().replace(/ё/g, "е")).replace(INCLUDED_IN_PRICE, ""))) return reply;
  // Cut from the disclaimer to the end rather than dropping whole lines: the
  // model often puts it in the same paragraph as the forecast, so a line filter
  // would either miss it or take the weather with it. The prompt always places
  // it last, so everything after the opening words is safe to drop.
  const stripped = reply
    .replace(new RegExp(`\\s*[«"]?\\s*(?:${DISCLAIMER_ANY.source})[\\s\\S]*$`, "i"), "")
    .trim();
  /**
   * "Always places it last" is a prompt instruction, not a guarantee. A model
   * that opens with the disclaimer instead has its entire answer cut here, and
   * the caller turns the empty string into a 502 — which is exactly how every
   * weather question started failing the moment a new provider phrased things
   * its own way. An unwanted sentence is a far smaller problem than no answer.
   */
  return stripped || reply;
}

// «дет» без окончания ловило бы «детали», «son» по-узбекски — «число».
const KID_WORDS =
  /(дет(и|ей|ям|ьми|ях|ск|оч)|ребен|ребён|малыш|младен|(?<![а-я])сын|(?<![а-я])доч|bola|farzand|o'g'(i)?l|qiz(im|imiz)\b|child|kid|baby|daughter)/i;
const DISCLAIMER_AT = new RegExp(`[«"]?[ \\t]*(?:${DISCLAIMER_ANY.source})`, "i");

/** Гость уже говорил о детях — есть они или нет («без детей» тоже). */
function guestMentionedKids(history: ChatMsg[]): boolean {
  return history.some((m) => m.role === "user" && KID_WORDS.test(toOldUzbek(m.content.toLowerCase())));
}

/*
 * Гость сам сказал, кто едет. Владелец, 10.12.2026: «если у нас только два
 * взрослых — не спрашивай, есть ли дети». Прод: «2 взрослых и всё» — и под
 * ценой снова «Будут ли с вами дети?», потому что слова «дети» гость не писал.
 */
const PARTY = new RegExp(
  [
    // «2 взрослых», «3 чел», «2-х взрослых», «2 katta», «2 ta kishi», «2 adults»
    String.raw`\d+\s*(-?х\s*)?(взросл|взр\b|чел\b|человек|гост|персон|старш|мужчин|женщин|katta|kishi|nafar|odam|mehmon|adults?\b|people|persons?\b|guests?\b|pax\b|grown)`,
    String.raw`(один|одна|двое|двух|два|две|трое|троих|трех|три|четверо|четыре|пятеро|пять|шестеро|шесть)\s+(взросл|человек|гост|персон|старш)`,
    String.raw`(bir|ikki|uch|to'rt|besh|olti)\s+(ta\s+)?(katta|kishi|nafar|odam|mehmon)`,
    String.raw`(one|two|three|four|five|six)\s+(adults?|people|persons|guests|grown)`,
    String.raw`вдвоем|втроем|вчетвером|впятером|вшестером|нас\s+(двое|трое|четверо|пятеро|шестеро|\d+)|на\s+(двоих|троих|четверых|пятерых|одного)|я\s+(один|одна)\b|только\s+(взрослые|мы\b)`,
    String.raw`ikkimiz|uchimiz|to'rtimiz|beshimiz|faqat\s+kattalar`,
    String.raw`two of us|for (two|2)\b|just us|only us|a couple\b|adults only|only adults|just (me|myself)\b`,
  ].join("|"),
  "i",
);
const NO_KIDS =
  /без\s+(детей|ребен|ребён)|детей\s+(нет|не\s+будет)|нет\s+детей|дети\s+не\s+(едут|будут|поедут)|bolalarsiz|bolasiz|bola(lar)?\s+(yo'q|yoq|bo'lmaydi)|no\s+(kids|children|child)\b|without\s+(kids|children)/i;

function guestText(m: ChatMsg): string {
  return toOldUzbek(m.content.toLowerCase().replace(/ё/g, "е").replace(/[‘’ʻ`]/g, "'"));
}

/**
 * Состав уже известен — про детей не спрашиваем: гость сказал «без детей» или
 * назвал, сколько их едет («2 взрослых и всё», «нас двое», «на двоих»), не
 * упомянув детей. «2 взрослых и 2 детей» без возраста — не известен: нужен
 * возраст.
 */
export function partyKnown(history: ChatMsg[]): boolean {
  const said = history.filter((m) => m.role === "user").map(guestText);
  if (said.some((t) => NO_KIDS.test(t))) return true;
  return said.some((t) => PARTY.test(t)) && !guestMentionedKids(history);
}

/** «С женой», «с мужем» — двое взрослых, если не «с друзьями» / «с семьёй». */
const COMPANION = /(^|\s)(с|со)\s+(женой|мужем|супругой|супругом|девушкой|парнем|подругой|другом)(\s|$)|xotinim\s+bilan|erim\s+bilan|with\s+my\s+(wife|husband|partner|girlfriend|boyfriend)/i;
const GROUP_WORDS = /(друз|компани|семь|родител|коллег|do'st|oila|friends|family|colleagues)/i;
/** Бот или модель спросили, сколько гостей: следующее «3» или «нас трое» — ответ. */
const ASKED_PARTY =
  /(сколько\s+(вас|гостей|человек|взрослых)|на\s+сколько\s+(человек|гостей)|necha\s+(kishi|mehmon|odam|nafar)|nechta|how\s+many\s+(guests|people|of\s+you|adults))/i;
const MONTH_AFTER_NUMBER =
  /\d{1,2}\s*(янв|фев|мар|апр|ма[йя]|июн|июл|авг|сен|окт|ноя|дек|yan|fev|mar|apr|may|iyun|iyul|avg|sen|okt|noy|dek|jan|feb|jun|jul|aug|sep|oct|nov|dec)\p{L}*/giu;

/**
 * Текст для разбора состава: как написан и, если гость пишет по-узбекски
 * кириллицей («2 кишимиз»), латиницей — шаблоны ниже записаны латиницей.
 */
function partyText(m: ChatMsg): string {
  const t = guestText(m);
  return /[а-яёўқғҳ]/i.test(m.content) ? `${t} | ${toOldUzbek(uzCyrillicToLatin(m.content).toLowerCase())}` : t;
}

/** Ответ-количество: «3», «нас будет 4», «трое» — не дата («20-25», «20 января»). */
function countReply(t: string): boolean {
  const rest = t.replace(/\d{1,2}\s*[.\-–/]\s*\d{1,2}([.\-–/]\d{2,4})?/g, " ").replace(MONTH_AFTER_NUMBER, " ");
  return /(^|\D)([1-9]|1\d|20)(\D|$)/.test(rest) || /(один|одна|двое|трое|четверо|пятеро|шестеро|вдвоем|втроем|вчетвером|ikki|uch|to'rt|besh|olti|\bone\b|\btwo\b|three|four|five|six)/.test(rest);
}

/**
 * Гость сам сказал, сколько их, — и возраст детей, если они едут.
 *
 * Роман, 16.12.2026: «у клиента нужно запросить даты и количество персон — это
 * главная информация для перевода на менеджера». Прогон в тот же день: на «Есть
 * места на 20–25 января?» модель посчитала на двоих по умолчанию, спросила
 * «Сколько вас будет?» и тут же получила кнопку заявки — «да» открывало анкету
 * с «2 взр.», которых гость не называл. Без этого заявку не предлагаем.
 *
 * kidsInQuote — сколько детей с возрастом вошло в расчёт: «2 взрослых и двое
 * детей» без возраста ещё не состав.
 */
export function guestsStated(history: ChatMsg[], kidsInQuote: number): boolean {
  const said = history.filter((m) => m.role === "user").map(partyText);
  let adults = said.some((t) => PARTY.test(t) || (COMPANION.test(t) && !GROUP_WORDS.test(t)));
  for (let i = 1; !adults && i < history.length; i++) {
    const q = history[i - 1];
    const a = history[i];
    if (q.role === "assistant" && a.role === "user" && ASKED_PARTY.test(guestText(q)) && countReply(partyText(a))) adults = true;
  }
  if (!adults) return false;
  if (said.some((t) => NO_KIDS.test(t))) return true;
  return !guestMentionedKids(history) || kidsInQuote > 0;
}

const WORD_COUNT: [RegExp, number][] = [
  [/(^|\s)(я\s+(один|одна)|только\s+я|just\s+me|one\s+person)(\s|$)/, 1],
  [/(двое|вдвоем|на\s+двоих|двух\s+взросл|два\s+взросл|ikkimiz|ikki\s+(ta\s+)?(katta|kishi|nafar|odam|mehmon)|two\s+of\s+us|for\s+two|a\s+couple|two\s+(adults|people|guests))/, 2],
  [/(трое|втроем|на\s+троих|трех\s+взросл|три\s+взросл|uchimiz|uch\s+(ta\s+)?(katta|kishi|nafar|odam|mehmon)|three\s+of\s+us|for\s+three|three\s+(adults|people|guests))/, 3],
  [/(четверо|вчетвером|на\s+четверых|четыре\s+взросл|to'rtimiz|to'rt\s+(ta\s+)?(katta|kishi|nafar|odam|mehmon)|four\s+of\s+us|for\s+four|four\s+(adults|people|guests))/, 4],
  [/(пятеро|впятером|на\s+пятерых|beshimiz|besh\s+(ta\s+)?(katta|kishi|nafar|odam|mehmon)|five\s+(adults|people|guests))/, 5],
  [/(шестеро|вшестером|на\s+шестерых|oltimiz|olti\s+(ta\s+)?(katta|kishi|nafar|odam|mehmon)|six\s+(adults|people|guests))/, 6],
];

/** Сколько гостей назвал гость в одном сообщении: взрослых или всего; null — числа нет. */
function countIn(t: string, afterQuestion: boolean): { adults?: number; total?: number } | null {
  const adults = /(\d+)\s*(-?х\s*)?(взросл|взр\b|katta|adults?\b|grown)/.exec(t);
  if (adults) return { adults: Number(adults[1]) };
  const total = /(\d+)\s*(-?х\s*)?(чел\b|человек|гост|персон|kishi|nafar|odam|mehmon|people|persons?\b|guests?\b|pax\b)/.exec(t);
  if (total) return { total: Number(total[1]) };
  const us = /нас\s+(будет\s+)?(\d+)/.exec(t);
  if (us) return { total: Number(us[2]) };
  for (const [re, n] of WORD_COUNT) if (re.test(t)) return /взросл|katta|adults/.test(t) ? { adults: n } : { total: n };
  if (COMPANION.test(t) && !GROUP_WORDS.test(t)) return { adults: 2 };
  if (afterQuestion && countReply(t)) {
    const rest = t.replace(/\d{1,2}\s*[.\-–/]\s*\d{1,2}([.\-–/]\d{2,4})?/g, " ").replace(MONTH_AFTER_NUMBER, " ");
    const n = /(^|\D)([1-9]|1\d|20)(\D|$)/.exec(rest);
    if (n) return { total: Number(n[2]) };
  }
  return null;
}

/**
 * Состав, который назвал гость, совпадает с расчётом. Расчёт «на двоих по
 * умолчанию», потом гость: «2 взрослых и всё» — модель может не пересчитывать
 * (цена та же), и такой расчёт годится для заявки. «Нас 4» — нет: нужен новый
 * расчёт. Берётся последнее сообщение гостя, где есть число.
 */
export function partyMatches(history: ChatMsg[], quote: { adults: number; kids: number[] }): boolean {
  for (let i = history.length - 1; i >= 0; i--) {
    if (history[i].role !== "user") continue;
    const prev = history[i - 1];
    const c = countIn(partyText(history[i]), Boolean(prev && prev.role === "assistant" && ASKED_PARTY.test(guestText(prev))));
    if (!c) continue;
    if (c.adults !== undefined) return c.adults === quote.adults;
    return c.total === quote.adults || c.total === quote.adults + quote.kids.length;
  }
  return false;
}

/** В ответе уже есть вопрос о составе или возрасте детей — свой не дописываем. */
export function asksParty(reply: string): boolean {
  const t = guestText({ role: "assistant", content: reply });
  return ASKED_PARTY.test(t) || /(возраст|yoshi|ages?\b)/.test(t);
}

/**
 * Что из «спроси о детях и назови их цены» модель уже сделала.
 *
 * asked — фраза про детей с «?» или с просьбой («подскажите», «ayting»,
 * «tell me»): «Для уточнения детей (возраст) перейдите на страницу брони»
 * (прод, 08.12.2026) — не вопрос. priced — строка про детей с суммой или
 * «бесплатно».
 */
// «• 5‑11 лет — 2 500 000 сум», «до 4 лет — бесплатно» — детская строка и без
// слова «дети» (новогодний ответ на проде, 08.12.2026).
const { chargedFromAge: KID_FROM, adultFromAge: ADULT_FROM, freeThroughAge: KID_FREE } = extraGuestPricing;
const KID_AGES = new RegExp(
  `(?<!\\d)${KID_FROM}\\s*[–‑-]\\s*${ADULT_FROM - 1}(?!\\d)|до\\s+${KID_FREE}\\s+(лет|года)|${KID_FREE}\\s+yo(ş|sh)ga(ç|ch)a|(up\\s+to|under)\\s+${KID_FREE}\\b`,
  "i",
);

// «Если планируете детей, уточните их возраст…» — тоже вопрос (прод, 08.12.2026:
// иначе строка про детей шла второй раз).
// «please let us know their ages» (проверка 10.12.2026: под ним шёл второй
// вопрос о детях от кода), «yoşini aytsangiz».
const KID_ASK =
  /\?|подскажите|скажите|напишите|сообщите|уточните|укажите|ayting|aytsangiz|aytib\s+bering|yozing|tell\s+(me|us)|let\s+(me|us)\s+know/i;

/** askLine — строка ответа, где модель спросила про детей; -1 — не спросила. */
function kidsCovered(reply: string): { askLine: number; priced: boolean } {
  const kid = (s: string) => KID_WORDS.test(toOldUzbek(s.toLowerCase())) || KID_AGES.test(s);
  const lines = reply.split("\n");
  const askLine = lines.findIndex((l) => l.split(/(?<=[.!?])/).some((s) => kid(s) && KID_ASK.test(s)));
  const priced = lines.some((l) => kid(l) && /\d{1,3}(?:\s\d{3})+|бесплатн|bepul|free/i.test(l));
  return { askLine, priced };
}

const BOOK_SENTENCE = {
  ru: (url: string) => `Забронировать можно на [странице бронирования](${url}).`,
  uz: (url: string) => `Bron qilişingiz mumkin: [onlayn bron qiliş](${url}).`,
  en: (url: string) => `You can book on the [booking page](${url}).`,
};
const BOOK_ONLY_LINE = /^[ \t]*(?:[•*-][ \t]*)?\[[^\]\n]+\]\(((?:https:\/\/chimgandarbaza\.uz)?\/(?:ru|uz|en)\/bron[^)\s]*)\)[ \t]*[.!]?[ \t]*$/gm;

/**
 * Ответ — как пишет человек (прод, 08.12.2026):
 * - строка из одной ссылки на бронь («[Бронирование](/ru/bron)») — фразой
 *   «Забронировать можно на [странице бронирования](…)»;
 * - «• Google Карты: [Google Карты](…)» — без повтора подписи;
 * - по-английски «7 100 000 sum» — «UZS», как в остальных английских строках;
 * - «chalet (shale)», «шале (shale)» — узбекский термин из подсказки в скобках
 *   в русском и английском ответе не нужен.
 */
export function tidyReply(reply: string, lang: string): string {
  let out = reply.replace(/^([ \t]*(?:[•*-][ \t]*)?)([^\n:[\]]{2,40}?):[ \t]*\[\2\]\(/gimu, "$1[$2](");
  if (lang === "ru" || lang === "uz" || lang === "en") {
    out = out.replace(BOOK_ONLY_LINE, (_, url: string) => BOOK_SENTENCE[lang](url));
  }
  if (lang === "ru" || lang === "en") out = out.replace(/ \((?:shale|şale|glemping|yurta|uycha|uyça)\)/giu, "");
  // «[Позвонить](+998 70 176 00 11)» — номер вместо адреса: на сайте ссылка
  // битая, в Telegram от неё оставалось одно «Позвонить» (прод, 09.12.2026).
  out = out.replace(/\[[^\]\n]+\]\((\+?\d[\d\s()-]{7,}\d)\)/g, (_, phone: string) => `[${phone.trim()}](tel:+${phone.replace(/\D/g, "")})`);
  if (lang === "en") out = out.replace(/(\d)(\s+)(?:sum|soum|сум)(?![\p{L}'‘’ʻ])/gu, "$1$2UZS");
  return out;
}

const AMOUNT = /\d{1,3}(?:[   ]\d{3})+|\d{4,}/g;
const AMOUNT_WITH_CURRENCY = /(?<![\d\p{L}])(\d{1,3}(?:([   ])\d{3})+|\d+)(\s*)(сум|söm|so['‘’ʻ]?m|sum|soum|UZS)(?![\p{L}'‘’ʻ])/gu;

/**
 * Цена без тысяч: «Юрта — 1 900 сум, Шале — 3 400 сум» (прод, 08.12.2026, на
 * «и по чём стоит?» после ответа с «1 900 000 сум»). Модель пересказывает
 * суммы из прошлых ответов и роняет нули. Сумма меньше 100 000, которой нигде
 * в разговоре нет, а та же ×1000 есть (ответ движка, прошлый ответ,
 * подсказка), — возвращаем ей тысячи. Тюбинг «50 000», блюда меню, сбор
 * «61 800» не трогаем: их ×1000 в разговоре не бывает.
 */
export function restoreThousands(reply: string, context: string[]): string {
  const known = new Set<number>();
  for (const text of context) {
    for (const m of text.matchAll(AMOUNT)) known.add(Number(m[0].replace(/\D/g, "")));
  }
  return reply.replace(AMOUNT_WITH_CURRENCY, (all, num: string, sep: string | undefined, gap: string, cur: string) => {
    const n = Number(num.replace(/\D/g, ""));
    if (n >= 100_000 || known.has(n) || !known.has(n * 1000)) return all;
    const s = sep ?? " ";
    return `${(n * 1000).toString().replace(/\B(?=(\d{3})+(?!\d))/g, s)}${gap}${cur}`;
  });
}

const PAY_FIRST_LINE =
  /^\s*(бронь\s+(действительна|подтверждается)\s+только\s+после\s+(пред)?оплаты|bron\s+faqat\s+(oldindan\s+)?t(ö|o['‘’ʻ`]?)lov(dan)?\s+keyin|(the\s+|a\s+|your\s+)?booking\s+is\s+(only\s+)?(valid|confirmed|secured)\s+(only\s+)?(after|once|upon))/i;
const PAY_QUESTION = /(оплат|предоплат|отмен|возврат|верн|перен|tölov|to'lov|bekor|qaytar|köçir|ko'chir|pay|cancel|refund|resched|deposit)/i;

/**
 * «Бронь действительна только после оплаты…» — первой строкой только там,
 * где о ней спросили (возврат, отмена, оплата). На «Можно на Новый год? Сколько
 * стоит?» модель начинала с неё (прод, 08.12.2026) — гость читал шаблон
 * вместо ответа. Строку не теряем: она уходит вниз, перед оговоркой.
 */
function answerFirst(reply: string, question: string): string {
  if (PAY_QUESTION.test(toOldUzbek(question.toLowerCase()))) return reply;
  const nl = reply.indexOf("\n");
  if (nl < 0 || !PAY_FIRST_LINE.test(reply.slice(0, nl))) return reply;
  const rest = reply.slice(nl + 1).trim();
  return rest ? beforeDisclaimer(rest, reply.slice(0, nl).trim()) : reply;
}

/**
 * На «вы» и с уважением (владелец, 08.12.2026): на «пиши на русском» модель
 * начала с «Привет! Чем могу помочь?». Приветствие в начале ответа — всегда
 * уважительное: «Здравствуйте», «Assalomu alaykum», «Hello».
 */
export function respectfulGreeting(reply: string): string {
  return reply
    .replace(/^(\s*)(?:привет|здорово|хай)(?=[\s!,.)]|$)/iu, "$1Здравствуйте")
    .replace(/^(\s*)salom(?:\s+a(?:lay|ley)kum)?(?=[\s!,.]|$)/iu, "$1Assalomu alaykum")
    .replace(/^(\s*)(?:hey|hi)(?:\s+there)?(?=[\s!,.]|$)/iu, "$1Hello");
}

/**
 * «Здравствуйте!» второй раз за разговор (живая проверка 09.12.2026: бот уже
 * поздоровался на /start или «привет», а ИИ снова начинал с приветствия). В
 * подсказке — «здоровайся, только если гость поздоровался», но модель на low
 * это забывает. Срезаем приветствие в начале ответа, если в разговоре уже был
 * ответ (или бот поздоровался сам) и гость в этом сообщении не здоровался.
 */
const GUEST_GREETS =
  /(привет|здравств|здрасте|добр(ый|ое|ого)\s+(день|вечер|утр|дня|вечера|времени)|салам|салом|ассалом|ассалам|assalom|salom|hello|\bhi\b|\bhey\b|good\s+(morning|afternoon|evening))/i;
const LEAD_GREETING =
  /^\s*(?:здравствуйте|добрый\s+(?:день|вечер)|доброе\s+утро|доброго\s+(?:дня|вечера|времени\s+суток)|assalomu\s+alaykum|hello|good\s+(?:morning|afternoon|evening))(?:,\s*[^\n!.?]{1,40})?\s*[!.]?[ \t]*(?:[\p{Extended_Pictographic}\u200d\ufe0f]+[ \t]*)*\n*/iu;

export function dropRepeatGreeting(reply: string, lastUser: string): string {
  if (GUEST_GREETS.test(toOldUzbek(lastUser.toLowerCase()))) return reply;
  const m = reply.match(LEAD_GREETING);
  if (!m) return reply;
  const rest = reply.slice(m[0].length).trimStart();
  if (!rest) return reply;
  return rest.charAt(0).toUpperCase() + rest.slice(1);
}

/** Строка перед оговоркой «Я могу ошибаться…», а без неё — в конце. */
function beforeDisclaimer(reply: string, line: string): string {
  const at = reply.search(DISCLAIMER_AT);
  if (at <= 0) return `${reply}\n\n${line}`;
  return `${reply.slice(0, at).trimEnd()}\n\n${line}\n\n${reply.slice(at)}`;
}

/**
 * История разговора — в том виде, в каком её можно отдать модели.
 *
 * Шесть последних, а не десять, и по 700 символов, а не по 2000: за историю
 * платят токенами на КАЖДОМ запросе, а дальше третьей пары реплик гость обычно
 * уже не ссылается. «А на субботу?» после двух вопросов о ценах по-прежнему
 * понятно.
 */
export function normalizeHistory(raw: unknown): ChatMsg[] {
  const list = Array.isArray(raw) ? (raw as ChatMsg[]) : [];
  return list
    .filter(
      (m) =>
        m &&
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string" &&
        m.content.trim().length > 0,
    )
    .slice(-6)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 700) }));
}

export type ConciergeOptions = {
  /** Короткое указание канала (Telegram) — после истории, рядом с расчётом отмены. */
  note?: string;
  /** Бот уже поздоровался — модель второй раз не здоровается. */
  greeted?: boolean;
  /**
   * Язык ответа, если его решил вызывающий: бот помнит язык разговора, и
   * «ха», «2 та», «ok» не перебивают узбекский (владелец, 12.12.2026: «ответ с
   * англ пересекся»). Без него язык — по последнему сообщению гостя.
   */
  lang?: ConciergeLocale;
  /** Узбекский ответ — латиницей или кириллицей. Без него — как написал гость. */
  uzScript?: "latn" | "cyrl";
};

/**
 * Что видит модель: текст гостя без букв-двойников и неверной раскладки,
 * узбекская кириллица — латиницей (ею записаны знания, термины и проверки
 * кода; кириллицей модель пишет хуже). Свои прошлые ответы кириллицей — тоже.
 */
function forModel(history: ChatMsg[]): ChatMsg[] {
  return history.map((m) => {
    const content = m.role === "user" ? cleanGuestText(m.content) : m.content;
    return { role: m.role, content: isUzbekCyrillic(content) ? uzCyrillicToLatin(content) : content };
  });
}

/**
 * Ответ консьержа на последнюю реплику гостя.
 *
 * `raw` — уже нормализованная история (normalizeHistory), кончается репликой
 * гостя. Параметры — ConciergeOptions.
 *
 * Grounded in the resort's facts via buildSystemPrompt(), and able to read
 * live availability/prices from Exely via the check_availability tool.
 */
export async function answerConcierge(
  raw: ChatMsg[],
  locale: ConciergeLocale,
  opts: ConciergeOptions = {},
): Promise<ConciergeResult> {
  // Узбекская кириллица — латиницей до модели, ответ — обратно (forModel).
  const uzCyr = opts.uzScript ? opts.uzScript === "cyrl" : isUzbekCyrillic(cleanGuestText(raw[raw.length - 1].content));
  const history = forModel(raw);
  const lastUser = history[history.length - 1].content;
  const forced: ConciergeLocale | undefined = opts.lang ?? (uzCyr ? "uz" : undefined);
  // Названия блюд — на языке, которым пишет гость (иначе — языком страницы).
  const guestLang = forced ?? replyLanguage(lastUser, locale);
  const menuLang: ConciergeLocale = guestLang === "other" ? locale : guestLang;
  // Простой вопрос — Groq llama-3.1-8b и бюджет 400 токенов; расчёт — сразу
  // Grok с бюджетом 2000. Разбор в ai-provider.isHardQuestion.
  const kind: AiKind = isHardQuestion(lastUser) ? "hard" : "faq";

  const langDirective: GroqMsg = {
    role: "system",
    content: forced ? languageDirectiveFor(forced) : languageDirective(lastUser, locale),
  };
  // Вопрос про отмену проживания — ступень лестницы считает код (refund-hint):
  // на коротком рассуждении модель путала «6 дней ≥ 5 суток» (04.12.2026).
  const refund = refundHint(lastUser);
  // «На выходные», «а на субботу?» — дни недели считает код, не модель (calendarHint).
  const calendar = calendarHint(toOldUzbek(lastUser.toLowerCase()));
  const [pricing, facts] = await Promise.all([getPricing(), factsForQuestion(lastUser, menuLang)]);
  const factsMsg: GroqMsg | null = facts
    ? { role: "system", content: `СПРАВКА К ВОПРОСУ ГОСТЯ (из базы курорта; отвечай по ней, инструмент для этого вызывать не нужно):\n${facts}` }
    : null;
  const messages: GroqMsg[] = [
    { role: "system", content: buildSystemPrompt(locale, pricing) },
    ...history,
    ...(opts.note ? [{ role: "system" as const, content: opts.note }] : []),
    ...(refund ? [{ role: "system" as const, content: refund }] : []),
    ...(calendar ? [{ role: "system" as const, content: calendar }] : []),
    ...(factsMsg ? [factsMsg] : []),
    langDirective,
  ];

  try {
    // First pass — the model may ask to check live availability.
    const first = await callWithFallback(kind, messages, true);
    if (!first.ok) {
      // Управляемая ошибка: гостю — вежливый отказ, в лог — вид беды.
      // bad_request чинит разработчик, unavailable — это «все заняты».
      console.error(`[chat] провайдеры не ответили: ${first.error} ${first.status ?? ""}`);
      return { ok: false, error: first.error };
    }
    let { res, target } = first;
    let data = (await res.json()) as GroqResponse;
    logUsage("pass1", target.model, data.usage);
    let msg = data.choices?.[0]?.message;

    /**
     * Первый проход пуст — рассуждение съело бюджет, а инструмент так и не
     * вызван. Повторяем ЕГО ЖЕ, с инструментами, по расчётной цепочке (120b,
     * бюджет больше). Прежний повтор шёл ниже без инструментов
     * (tool_choice: "none"), и Groq отвечал 400, когда модель всё равно
     * тянулась к lookup_facts — 03.12.2026 так падал «Какие сейчас акции?».
     *
     * Рассуждение и здесь короткое (low): 04.12.2026 повтор на medium потратил
     * все 1 600 на узбекский ответ про отмену и оборвался на первом пункте.
     */
    let passKind: AiKind = kind;
    let passEffort: Effort = reasoningEffort(kind);
    if (!msg?.tool_calls?.length && !msg?.content?.trim() && kind !== "hard") {
      const again = await callWithFallback("hard", messages, true, "low", target.model);
      if (again.ok) {
        ({ res, target } = again);
        passKind = "hard";
        passEffort = "low";
        data = (await res.json()) as GroqResponse;
        logUsage("pass1-retry", target.model, data.usage);
        msg = data.choices?.[0]?.message;
      }
    }

    const toolsUsed = new Set<string>();
    let booking: BookingMeta | undefined;
    let kidsAsk: "stay" | "new_year" | null = null;
    const party = partyKnown(history);
    if (msg?.tool_calls?.length) {
      msg.tool_calls.forEach((tc) => tc.function?.name && toolsUsed.add(tc.function.name));
      messages.push(msg);
      /**
       * Сколько справки влезет во второй проход (знаков). Вход первого прохода
       * Groq сообщает сам; без него — оценка по длине. 03.12.2026 справки
       * rooms/policy/extras (1 600–3 000 токенов) не влезали НИКОГДА: 413, и
       * вопрос «Какие акции?» падал целиком.
       */
      const promptTokens =
        data.usage?.prompt_tokens ?? Math.ceil((JSON.stringify(messages).length + JSON.stringify(TOOLS).length) / 2.9);
      let room = factsRoom(promptTokens, answerBudget(passKind));
      let spare = spareChars(promptTokens, answerBudget(passKind));
      for (const tc of msg.tool_calls) {
        let args: {
          checkin?: string;
          checkout?: string;
          adults?: number;
          children_ages?: unknown;
          from?: string;
          to?: string;
          room?: string;
          topic?: string;
          query?: string;
        } = {};
        try {
          args = JSON.parse(tc.function?.arguments || "{}");
        } catch {
          /* leave empty */
        }
        const name = tc.function?.name;
        const result =
          name === "check_availability"
            ? await quoteStay(args, pricing)
            : name === "find_free_dates"
              ? await quoteFreeNights(args)
              : name === "get_weather"
              ? await weatherForConcierge()
              : name === "lookup_facts" && args.topic === "menu"
              ? { ok: true, topic: "menu", facts: clipFacts(await restaurantFacts(String(args.query ?? ""), menuLang), room - 120) }
              : name === "lookup_facts"
                ? {
                    ok: true,
                    topic: args.topic,
                    facts: clipFacts(
                      venueTopic(TOPICS.includes(args.topic as Topic) ? (args.topic as Topic) : "policy", pricing),
                      room - 120, // обёртка JSON и экранирование переносов
                    ),
                  }
                : { ok: false, error: "unknown_tool" };
        // Шахматка посчитана без детей — гость о них ещё не сказал. Сказал, кто
        // едет («2 взрослых и всё»), — правило «спроси про детей» модели не даём.
        if (name === "check_availability") booking = bookingMeta(result) ?? booking;
        if (name === "check_availability" && "children_rules" in result) {
          if (party) delete (result as Record<string, unknown>).children_rules;
          else kidsAsk = "new_year" in result ? "new_year" : "stay";
        }
        const content = JSON.stringify(result);
        room -= content.length;
        spare -= content.length;
        messages.push({ role: "tool", tool_call_id: tc.id, content });
      }
      /*
       * Справка к вопросу + шахматка не влезают во второй проход — режем
       * справку, а не ответ. «Шале на 19–20 декабря? Завтрак включён? Можно с
       * собакой?» (прод, 08.12.2026): меню ресторана и шахматка вместе дали 413
       * у Groq даже после урезания истории, и гость получил «не могу ответить».
       * Первая строка справки — правило («входит только завтрак»): она остаётся.
       */
      if (factsMsg?.content && spare < 0) {
        const text = factsMsg.content;
        factsMsg.content = clipFacts(text, text.length + spare) || text.split("\n").slice(0, 2).join("\n");
      }
      // Restate the language, because the tool results just displaced the copy
      // added before the first pass — and it is THIS pass that writes the text
      // the guest reads. The tool payload is English-keyed JSON, which on its
      // own nudges the answer towards English.
      messages.push(langDirective);
      // Second pass — model turns the tool result into a natural answer. Stay
      // on whichever model answered the first pass so the voice doesn't switch
      // mid-conversation. Перебор провайдеров внутри askAi, поэтому здесь один вызов.
      const second = await callModel(passKind, messages, false, passEffort);
      if (!second.ok) {
        console.error(`[chat] второй проход не удался: ${second.error} ${second.status ?? ""}`);
        return { ok: false, error: second.error };
      }
      res = second.res;
      target = second.target;
      if (!res.ok) {
        const detail = await res.text().catch(() => "");
        console.error(`[chat] ${target.label}(2) ${res.status}: ${detail.slice(0, 300)}`);
        return { ok: false, error: "ai_failed" };
      }
      data = (await res.json()) as GroqResponse;
      logUsage("pass2", target.model, data.usage);
      msg = data.choices?.[0]?.message;
    }

    let reply = htmlToChat(stripDisclaimer(msg?.content?.trim() ?? "", toolsUsed, lastUser));

    /**
     * Обрезанный на лимите ответ — тот же исчерпанный бюджет, что и пустой:
     * идём на повтор ниже. Обрывок держим про запас — если повтор не удастся,
     * гость получит его без недописанного хвоста, а не «Не получилось ответить».
     */
    let cut = "";
    if (reply && data.choices?.[0]?.finish_reason === "length") {
      cut = dropCutTail(reply);
      reply = "";
    }

    /**
     * Пустой ответ — не отказ, а исчерпанный бюджет: пробуем следующего.
     *
     * gpt-oss-20b тратит часть бюджета на рассуждение. Когда вопрос длинный
     * («почему бассейн не работает, проверь я хочу знать»), рассуждение
     * съедает потолок целиком, и модель возвращает 200 с пустым текстом.
     * Провайдер считает такой ответ успешным — он и правда ответил, — а
     * гость видел «Не получилось ответить».
     *
     * Второй заход идёт с просьбой ответить коротко: тот же вопрос, но без
     * длинных рассуждений, укладывается в бюджет. Если и он пуст — тогда
     * это действительно отказ.
     */
    if (!reply) {
      console.warn(`[chat] ${target.label} ${cut ? "оборвал ответ на лимите" : "вернул пустой ответ"} — уходим на платный запас`);
      /**
       * Повтор идёт как "hard", а это не про сложность вопроса.
       *
       * Цепочка для "hard" начинается мимо Groq: бесплатная модель уже
       * показала, что этот вопрос ей не по бюджету — просить её ещё раз
       * значит потратить квоту и получить ту же пустоту. Платный шлюз
       * отвечает моделью без рассуждения вслух, и бюджет там 2000, а не 900.
       *
       * Платный запас на то и подключён: он должен включаться в тот момент,
       * когда бесплатный не справился, а не оставаться неиспользованным,
       * пока гость читает «Не получилось ответить».
       */
      const retry = await callModel(
        "hard",
        [
          ...messages,
          {
            role: "system",
            content:
              "Предыдущая попытка не уместилась в лимит. Ответь тем же языком, ПО СУЩЕСТВУ и КОРОТКО — не больше четырёх предложений, без рассуждений вслух.",
          },
        ],
        false,
        "low",
        // Промолчала или оборвалась эта модель — повтор идёт к другой.
        target.model,
      );
      if (retry.ok && retry.res.ok) {
        const again = (await retry.res.json()) as GroqResponse;
        logUsage("retry", retry.target.model, again.usage);
        reply = htmlToChat(stripDisclaimer(again.choices?.[0]?.message?.content?.trim() ?? "", toolsUsed, lastUser));
        /*
         * Повтор тоже упёрся в потолок — до последней законченной фразы, как и
         * первый проход. QA 21.12.2026: бот ответил «…до заезда) удерживается» и
         * оборвался — без процента, ради которого гость и спрашивал.
         */
        if (reply && again.choices?.[0]?.finish_reason === "length") {
          console.warn(`[chat] ${retry.target.label} оборвал и повтор — шлём до последней законченной фразы`);
          reply = dropCutTail(reply);
        }
      }
    }

    if (!reply) reply = cut;
    if (!reply) return { ok: false, error: "ai_failed" };

    // Оговорка на чужом языке (узбекский ответ с «I may be wrong…», 04.12.2026).
    const asked = forced ?? replyLanguage(lastUser, locale);
    // Узбекский разговор, а модель ответила целиком по-русски (гость написал «Кашелёг»,
    // прод 15.12.2026) — дальше это русский ответ: в узбекскую латиницу его не переводим,
    // иначе «Вы забыли кошелёк» доходит до гостя как «Ви забили кошелёк».
    const lang = asked === "uz" && isRussianCyrillic(reply) ? "ru" : asked;
    reply = answerFirst(matchDisclaimerLanguage(reply, lang), lastUser);
    if (lang === "uz") reply = uzWithholdingWording(reply);
    // Узбекский сайт с 07.12.2026 пишет новой латиницей (ö ğ ş ç), а модель —
    // старой. Переводим ответ здесь, а не просьбой в подсказке: 20B-модель новых
    // букв не знает. «other» — гость написал «Assalomu alaykum» без признаков из
    // UZBEK_RE, модель ответила по-узбекски: узнаём по oʻ/gʻ в самом ответе.
    if (lang === "uz" || (lang === "other" && /[og]['‘’ʻ]\p{L}/iu.test(reply))) {
      // «1 700 000 sum» — русское «сум» латиницей; по-узбекски «söm» (прод, 08.12.2026).
      // Один алфавит (владелец, 12.12.2026): кириллица в латинском ответе — латиницей.
      reply = toNewUzbek(uzLatinOnly(reply)).replace(/(\d)(\s+)sum(?![\p{L}'‘’ʻ])/gu, "$1$2söm");
    }
    // «şale (shale)» после новой латиницы — «şale (şale)» (прод, 08.12.2026).
    reply = respectfulGreeting(reply.replace(/(?<!\p{L})(\p{L}{3,}) \(\1\)/giu, "$1"))
      // «перейдите на страницу [страница бронирования]» — «на [страницу бронирования]».
      .replace(/на страницу \[страниц[аеуы] бронирования\]/giu, "на [страницу бронирования]");
    if (opts.greeted || history.slice(0, -1).some((m) => m.role === "assistant")) reply = dropRepeatGreeting(reply, lastUser);
    reply = tidyReply(reply, lang);
    reply = restoreThousands(
      reply,
      messages.map((m) => (typeof m.content === "string" ? m.content : "")),
    );
    if (kidsAsk && lang !== "other" && !guestMentionedKids(history)) {
      const { askLine, priced } = kidsCovered(reply);
      const part = askLine >= 0 ? (priced ? null : "prices") : priced ? "ask" : "full";
      const line = part && kidsQuestion(lang, pricing, kidsAsk === "new_year", part);
      if (part === "prices" && line) {
        // Цены — сразу под вопросом модели о детях, одной мыслью, а не отдельным
        // абзацем в конце (прод, 08.12.2026: «уточните их возраст» и цены
        // детей разделяли предоплата и ссылка на бронь).
        const lines = reply.split("\n");
        lines[askLine] = lines[askLine].trimEnd();
        lines.splice(askLine + 1, 0, line);
        reply = lines.join("\n");
      } else if (line) reply = beforeDisclaimer(reply, line);
    }
    // Гость пишет кириллицей — и ответ кириллицей, целиком (владелец, 12.12.2026).
    if (lang === "uz" && uzCyr) reply = toUzbekCyrillic(reply);
    return { ok: true, reply, ...(booking ? { booking } : {}) };
  } catch (err) {
    console.error("[chat] request threw:", err);
    return { ok: false, error: "ai_failed" };
  }
}
