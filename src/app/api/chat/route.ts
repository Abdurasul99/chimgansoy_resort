import type { NextRequest } from "next/server";
import { buildSystemPrompt, languageDirective, matchDisclaimerLanguage, replyLanguage, uzWithholdingWording } from "@/lib/ai-context";
import { refundHint } from "@/lib/refund-hint";
import { toNewUzbek } from "@/lib/uz-alphabet";
import { getPricing } from "@/lib/pricing-live";
import { checkAvailability } from "@/lib/exely";
import { getChimganWeather, weatherInfo } from "@/lib/bot-weather";
import { TOPICS, venueTopic, type Topic } from "@/lib/venue-topics";
import { aiTargets, answerBudget, askAi, clipFacts, dropCutTail, factsRoom, htmlToChat, isHardQuestion, reasoningEffort, type AiKind, type AiOutcome, type AiTarget, type Effort } from "@/lib/ai-provider";

/**
 * Live weather for the concierge, shaped for a model rather than a chat card.
 * Same open-meteo source and 10-minute cache the Telegram bot uses, so the two
 * assistants can't quote different temperatures for the same afternoon.
 */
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

export const runtime = "nodejs";
export const dynamic = "force-dynamic";


type ChatMsg = { role: "user" | "assistant"; content: string };
type ToolCall = { id: string; function: { name: string; arguments: string } };
type GroqMsg = {
  role: string;
  content?: string | null;
  tool_calls?: ToolCall[];
  tool_call_id?: string;
};
type GroqUsage = { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
type GroqResponse = { choices?: Array<{ message?: GroqMsg; finish_reason?: string }>; usage?: GroqUsage };

/**
 * Prompt and completion tokens, separately, in the log.
 *
 * The quota header gives a total; billing everywhere charges input and output
 * at different rates — often by an order of magnitude — so a total cannot
 * answer "what would this cost elsewhere". This can.
 */
function logUsage(where: string, model: string, usage?: GroqUsage) {
  if (!usage) return;
  console.log(
    `[chat] usage ${where} ${model}: in=${usage.prompt_tokens ?? "?"} out=${usage.completion_tokens ?? "?"} total=${usage.total_tokens ?? "?"}`,
  );
}

// The one tool the concierge can call: live availability + prices from Exely.
const TOOLS = [
  {
    type: "function",
    function: {
      name: "check_availability",
      // The description used to end "...стоимость услуг/бассейна", which sent
      // the model to Exely for the pool — and a tool description outweighs a
      // prose rule, so it went there despite three separate instructions not
      // to. Exely returns one per-person figure the operator does not maintain
      // for day passes, quietly replacing the four-band tariff.
      description:
        "Проверить РЕАЛЬНУЮ доступность и цены ПРОЖИВАНИЯ (Шале / Глэмпинг) на конкретные даты в системе бронирования (Exely). Вызывай, когда гость спрашивает про свободные номера, цену ночёвки или бронь на конкретную дату/период. НЕ вызывай для дневных услуг — бассейн, топчан, тюбинг, въезд и аренда имеют фиксированный прайс, он есть в знаниях выше. Даты — в формате YYYY-MM-DD.",
      parameters: {
        type: "object",
        properties: {
          checkin: { type: "string", description: "Дата заезда, формат YYYY-MM-DD" },
          checkout: { type: "string", description: "Дата выезда YYYY-MM-DD; если не указана — одна ночь" },
          adults: { type: "integer", description: "Число гостей (взрослых), по умолчанию 2" },
        },
        required: ["checkin"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "lookup_facts",
      description:
        "Подробности о курорте, которых нет в кратком брифинге: полный тариф бассейна с бунгало и полотенцами (pool), меню ресторана и правила своей еды (menu), дорога, координаты и ссылки на карты (directions), условия отмены, переноса, предоплаты, возврата и животных (policy), аренда мангала/казана, дрова, уголь, парковка (extras), подробный состав шале и глэмпинга (rooms), действующие акции — цены, сроки, условия (promo). Вызывай ВМЕСТО того, чтобы отвечать «уточните у администратора».",
      parameters: {
        type: "object",
        properties: {
          topic: {
            type: "string",
            enum: [...TOPICS],
            description: "Тема, по которой нужны подробности",
          },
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

/**
 * Бюджет токенов на ответ — 2000, а не 700.
 *
 * У gpt-oss рассуждение тратит ТОТ ЖЕ бюджет, что и текст ответа: в замере на
 * 400 токенов 103 ушли в рассуждение и лишь 19 в ответ. Гость, спросивший
 * «сколько стоят бассейн, тюбинг, глэмпинг, шале, топчан и парковка, и
 * посчитайте на 15 человек», получал обрыв на первой же услуге — 700 токенов
 * кончались на бассейне. В телеграм-боте тот же бюджет заканчивался ещё до
 * первой строки ответа, и бот отвечал «Помощник сейчас недоступен».
 *
 * 2000 хватает на разбор шести услуг со сметой и всё ещё далеко от контекста
 * модели (131 072). Платим за это только на шлюзе и только по факту.
 */
const ANSWER_BUDGET = 2000;

async function callModel(
  kind: AiKind,
  messages: GroqMsg[],
  withTools: boolean,
  effort: Effort = reasoningEffort(kind),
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
  const picked = await askAi(kind, body, 15_000);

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
 * Only fires when the turn used the weather tool and did NOT touch availability
 * — a mixed answer ("it's 22° and the chalet costs …") keeps the line.
 */
function stripDisclaimer(reply: string, toolsUsed: Set<string>): string {
  if (!toolsUsed.has("get_weather") || toolsUsed.has("check_availability")) return reply;
  // Cut from the disclaimer to the end rather than dropping whole lines: the
  // model often puts it in the same paragraph as the forecast, so a line filter
  // would either miss it or take the weather with it. The prompt always places
  // it last, so everything after the opening words is safe to drop.
  const stripped = reply
    .replace(/\s*[«"]?\s*(я\s+могу\s+ошибаться|i\s+may\s+be\s+wrong|men\s+xato\s+qilishim)[\s\S]*$/i, "")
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


/**
 * AI concierge endpoint (Groq, OpenAI-compatible). Grounded in the resort's
 * facts via buildSystemPrompt(), and able to read live availability/prices
 * from Exely via the check_availability tool. Best-effort: returns a clear
 * error the client turns into a "message us" fallback if the key/network fail.
 */
export async function POST(req: NextRequest) {
  // Кого именно спрашивать, решает вид вопроса — это ниже, после разбора тела.
  // Здесь только проверка, что отвечать вообще есть кому.
  if (aiTargets().length === 0) {
    return Response.json({ error: "ai_not_configured" }, { status: 503 });
  }

  let body: { messages?: unknown; locale?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "bad_request" }, { status: 400 });
  }

  const locale = body.locale === "uz" || body.locale === "en" ? body.locale : "ru";

  const raw = Array.isArray(body.messages) ? (body.messages as ChatMsg[]) : [];
  const history = raw
    .filter(
      (m) =>
        m &&
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string" &&
        m.content.trim().length > 0,
    )
    // Шесть последних, а не десять, и по 700 символов, а не по 2000: за
    // историю платят токенами на КАЖДОМ запросе, а дальше третьей пары реплик
    // гость обычно уже не ссылается. «А на субботу?» после двух вопросов о
    // ценах по-прежнему понятно.
    .slice(-6)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 700) }));

  if (history.length === 0 || history[history.length - 1].role !== "user") {
    return Response.json({ error: "empty" }, { status: 400 });
  }

  const lastUser = history[history.length - 1].content;
  // Простой вопрос — Groq llama-3.1-8b и бюджет 400 токенов; расчёт — сразу
  // Grok с бюджетом 2000. Разбор в ai-provider.isHardQuestion.
  const kind: AiKind = isHardQuestion(lastUser) ? "hard" : "faq";

  const langDirective: GroqMsg = {
    role: "system",
    content: languageDirective(lastUser, locale),
  };
  // Вопрос про отмену проживания — ступень лестницы считает код (refund-hint):
  // на коротком рассуждении модель путала «6 дней ≥ 5 суток» (04.12.2026).
  const refund = refundHint(lastUser);
  const messages: GroqMsg[] = [
    { role: "system", content: buildSystemPrompt(locale, await getPricing()) },
    ...history,
    ...(refund ? [{ role: "system" as const, content: refund }] : []),
    langDirective,
  ];

  try {
    // First pass — the model may ask to check live availability.
    const first = await callWithFallback(kind, messages, true);
    if (!first.ok) {
      // Управляемая ошибка: гостю — вежливый отказ, в лог — вид беды.
      // bad_request чинит разработчик, unavailable — это «все заняты».
      console.error(`[chat] провайдеры не ответили: ${first.error} ${first.status ?? ""}`);
      return Response.json({ error: first.error }, { status: 502 });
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
      const again = await callWithFallback("hard", messages, true, "low");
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
    if (msg?.tool_calls?.length) {
      msg.tool_calls.forEach((tc) => tc.function?.name && toolsUsed.add(tc.function.name));
      messages.push(msg);
      /**
       * Сколько справки влезет во второй проход (знаков). Вход первого прохода
       * Groq сообщает сам; без него — оценка по длине. 03.12.2026 справки
       * rooms/policy/extras (1 600–3 000 токенов) не влезали НИКОГДА: 413, и
       * вопрос «Какие акции?» падал целиком.
       */
      let room = factsRoom(
        data.usage?.prompt_tokens ?? Math.ceil((JSON.stringify(messages).length + JSON.stringify(TOOLS).length) / 2.9),
        answerBudget(passKind),
      );
      for (const tc of msg.tool_calls) {
        let args: { checkin?: string; checkout?: string; adults?: number; topic?: string } = {};
        try {
          args = JSON.parse(tc.function?.arguments || "{}");
        } catch {
          /* leave empty */
        }
        const name = tc.function?.name;
        const result =
          name === "check_availability"
            ? await checkAvailability(args)
            : name === "get_weather"
              ? await weatherForConcierge()
              : name === "lookup_facts"
                ? {
                    ok: true,
                    topic: args.topic,
                    facts: clipFacts(
                      venueTopic(TOPICS.includes(args.topic as Topic) ? (args.topic as Topic) : "policy"),
                      room - 120, // обёртка JSON и экранирование переносов
                    ),
                  }
                : { ok: false, error: "unknown_tool" };
        const content = JSON.stringify(result);
        room -= content.length;
        messages.push({ role: "tool", tool_call_id: tc.id, content });
      }
      // Restate the language, because the tool results just displaced the copy
      // added before the first pass — and it is THIS pass that writes the text
      // the guest reads. The tool payload is English-keyed JSON, which on its
      // own nudges the answer towards English.
      messages.push(langDirective);
      // Second pass — model turns the tool result into a natural answer. Stay
      // on whichever model answered the first pass so the voice doesn't switch
      // mid-conversation.
      // null здесь — таймаут; тогда сразу идём дальше по цепочке, как и при
      // 429: ответ, которого гость уже ждёт, дороже верности одному аккаунту.
      // Второй проход — превратить результат инструмента в текст. Перебор
      // провайдеров внутри askAi, поэтому здесь один вызов.
      const second = await callModel(passKind, messages, false, passEffort);
      if (!second.ok) {
        console.error(`[chat] второй проход не удался: ${second.error} ${second.status ?? ""}`);
        return Response.json({ error: second.error }, { status: 502 });
      }
      res = second.res;
      target = second.target;
      if (!res.ok) {
        const detail = await res.text().catch(() => "");
        console.error(`[chat] ${target.label}(2) ${res.status}: ${detail.slice(0, 300)}`);
        return Response.json({ error: "ai_failed" }, { status: 502 });
      }
      data = (await res.json()) as GroqResponse;
      logUsage("pass2", target.model, data.usage);
      msg = data.choices?.[0]?.message;
    }

    let reply = htmlToChat(stripDisclaimer(msg?.content?.trim() ?? "", toolsUsed));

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
      );
      if (retry.ok && retry.res.ok) {
        const again = (await retry.res.json()) as GroqResponse;
        logUsage("retry", retry.target.model, again.usage);
        reply = htmlToChat(stripDisclaimer(again.choices?.[0]?.message?.content?.trim() ?? "", toolsUsed));
      }
    }

    if (!reply) reply = cut;
    if (!reply) return Response.json({ error: "ai_failed" }, { status: 502 });

    // Оговорка на чужом языке (узбекский ответ с «I may be wrong…», 04.12.2026),
    // по-узбекски — «ko'pi bilan 50 %», как на сайте.
    const lang = replyLanguage(lastUser, locale);
    reply = matchDisclaimerLanguage(reply, lang);
    if (lang === "uz") reply = uzWithholdingWording(reply);
    // Узбекский сайт с 07.12.2026 пишет новой латиницей (ö ğ ş ç), а модель —
    // старой. Переводим ответ здесь, а не просьбой в подсказке: 20B-модель новых
    // букв не знает. «other» — гость написал «Assalomu alaykum» без признаков из
    // UZBEK_RE, модель ответила по-узбекски: узнаём по oʻ/gʻ в самом ответе.
    if (lang === "uz" || (lang === "other" && /[og]['‘’ʻ]\p{L}/iu.test(reply))) reply = toNewUzbek(reply);
    return Response.json({ reply });
  } catch (err) {
    console.error("[chat] request threw:", err);
    return Response.json({ error: "ai_failed" }, { status: 502 });
  }
}
