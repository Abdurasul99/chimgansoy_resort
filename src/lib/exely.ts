/**
 * Live availability + prices from the Exely booking engine (hotel 514200).
 *
 * Exely does not expose an official API — it only ships an embeddable widget.
 * This calls the same public JSON endpoint the widget itself uses
 * (uz-ibe.hopenapi.com), server-side, to read live rooms + rates for given
 * dates. It's an unofficial integration: if Exely changes their widget's
 * backend, the shape here may need updating.
 */

const AVAIL_URL =
  "https://uz-ibe.hopenapi.com/ApiWebDistribution/BookingForm/hotel_availability";
const HOTEL_CODE = "514200";

// Exely room-type code -> human name (matches the site's rooms).
const ROOM_NAMES: Record<string, string> = {
  "5075760": "Глэмпинг A-frame",
  "5075761": "Шале",
  "5085311": "Юрта",
  "5075762": "Топчан (дневной отдых)",
  "5076232": "Бассейн",
};

// Exely extra-service code -> catalog meta (from hotel_info.services; the
// availability call doesn't always echo charge_type, so pin it here).
const SERVICE_META: Record<string, { name: string; perPerson: boolean }> = {
  "5075692": { name: "Бассейн", perPerson: true },
};

/**
 * One bookable room type on the requested dates.
 *
 * Deliberately carries NO cancellation terms. Exely's rate plan exposes
 * `cancel_penalty_group.free_cancellation`, and it was passed through to the
 * AI concierge until 2026-08-05, when a guest asking about 20 August was told
 * in writing: "Both options include free cancellation up to 48 hours before
 * check-in." Neither half of that is ours to promise — the prepayment is
 * non-refundable with a date transfer only (Публичная оферта, разделы 3–4), and
 * the "48 hours" was invented outright, since the flag is a boolean with no
 * deadline attached.
 *
 * The refund policy lives in src/content/policies-legal.ts and is briefed to the
 * AI from src/lib/venue-facts.ts. The booking engine is the source of truth for
 * PRICES and AVAILABILITY, and for nothing else.
 */
export type AvailOption = { name: string; price: number };
export type AvailService = { name: string; price: number; perPerson: boolean };
export type AvailResult =
  | {
      ok: true;
      checkin: string;
      checkout: string;
      adults: number;
      currency: "UZS";
      options: AvailOption[];
      services: AvailService[];
    }
  | { ok: false; error: "bad_dates" | "exely_failed" };

const ISO = /^\d{4}-\d{2}-\d{2}$/;

function addOneDay(iso: string): string {
  return addDays(iso, 1);
}

function addDays(iso: string, n: number): string {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/**
 * Один запрос к движку и короткая память на него.
 *
 * Пять минут — столько ответ движка считается свежим. Консьерж в Telegram за
 * один вопрос может спросить те же даты дважды (проверка, потом подбор
 * соседних), а поиск свободных ночей за месяц — это тридцать запросов; без
 * памяти каждый вопрос гостя снова бил бы по чужому серверу.
 */
const RAW_TTL_MS = 5 * 60_000;
const rawCache = new Map<string, { at: number; data: Record<string, unknown> | null }>();

async function fetchRaw(
  checkin: string,
  checkout: string,
  adults: number,
  childAges: number[] = [],
): Promise<Record<string, unknown> | null> {
  const p = new URLSearchParams();
  p.set("currency", "UZS");
  p.set("include_all_placements", "false");
  p.set("include_promo_restricted", "true");
  p.set("include_rates", "true");
  p.set("include_transfers", "false");
  p.set("include_services", "true");
  p.set("language", "ru-ru");
  p.set("criterions[0].adults", String(adults));
  // Возрасты детей — через «;» (6;8): запятую и пробел движок отвергает ошибкой 450.
  if (childAges.length) p.set("criterions[0].children", childAges.join(";"));
  p.set("criterions[0].dates", `${checkin};${checkout}`);
  p.set("criterions[0].hotels[0].code", HOTEL_CODE);
  const key = p.toString();

  const hit = rawCache.get(key);
  if (hit && Date.now() - hit.at < RAW_TTL_MS) return hit.data;

  try {
    const res = await fetch(`${AVAIL_URL}?${key}`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(12_000),
    });
    // Сбой не запоминаем: следующий вопрос гостя пусть спросит движок заново.
    if (!res.ok) return null;
    const data = (await res.json()) as Record<string, unknown>;
    rawCache.set(key, { at: Date.now(), data });
    if (rawCache.size > 400) {
      for (const [k, v] of rawCache) if (Date.now() - v.at >= RAW_TTL_MS) rawCache.delete(k);
      if (rawCache.size > 400) rawCache.clear();
    }
    return data;
  } catch {
    return null;
  }
}

/** Для тестов: забыть ответы движка. */
export function resetExelyCache(): void {
  rawCache.clear();
}

// ── проживание: свободные домики и тарифы на даты ────────────────────────────

/** Типы проживания в движке → slug сайта. Топчан и бассейн сюда не входят. */
export const STAY_TYPES: Record<string, "glamping" | "cottage" | "yurt"> = {
  "5075760": "glamping",
  "5075761": "cottage",
  "5085311": "yurt",
};

/**
 * Тарифы раннего бронирования (hotel_info, 08.12.2026): «Раннее бронирование
 * за 15 дней − 10%» и «за 30 дней − 15%», по паре на глэмпинг/юрту и шале.
 * Остальные тарифы — стандартные. Скидку не берём из названия, а сверяем с
 * ценой стандартного: у юрты тарифы раннего бронирования заведены без скидки,
 * и «−15%» по той же цене гостю называть нельзя.
 */
const EARLY_PLANS = new Set(["10181189", "10181190", "10181196", "10181197"]);

export type StayOffer = {
  slug: "glamping" | "cottage" | "yurt";
  name: string;
  /** Сколько домиков этого типа свободно на ВСЕ ночи дат — по шахматке движка. */
  free: number | null;
  /** Стандартный тариф за все ночи, для взрослых из запроса. */
  standard: number;
  /** Стандартный тариф по ночам — чтобы объяснить, почему выходная ночь дороже. */
  nights: { date: string; price: number }[];
  /** Раннее бронирование, если движок его даёт на эти даты и оно дешевле. */
  early?: { percent: number; total: number };
};

export type StayResult =
  | { ok: true; checkin: string; checkout: string; adults: number; offers: StayOffer[]; quotas: boolean }
  | { ok: false; error: "bad_dates" | "exely_failed" };

type RawStay = {
  room_types?: Array<{ code?: string; room_type_quota_rph?: string; placements?: Array<{ price_after_tax?: number }> }>;
  rate_plans?: Array<{ code?: string }>;
  placement_rates?: Array<{ room_type_code?: string; rate_plan_code?: string; rates?: Array<{ date?: string; price_after_tax?: number }> }>;
};

/**
 * Проживание на даты: какие типы домиков свободны, сколько их по шахматке и
 * почём — стандартный тариф и раннее бронирование отдельно.
 *
 * Число свободных — room_type_quotas движка: остаток по шахматке на все ночи
 * запроса (08.12.2026 сверено: 19.12 свободно одно шале, 26.12 шале и юрты
 * распроданы). Пустой ответ без квот — даты закрыты для продажи онлайн
 * (новогодние 31.12–02.01 продаются только пакетом).
 *
 * Дети здесь не передаются: движок считает их не по правилам курорта (шале на
 * 2 взрослых + ребёнок 6 лет у него дороже, чем на 3 взрослых, а ребёнок до 4
 * лет в глэмпинге — как взрослый). Доплату за детей считает консьерж по
 * прайсу, а движок спрашиваем по взрослым.
 */
export async function checkStay(input: { checkin?: string; checkout?: string; adults?: number }): Promise<StayResult> {
  const checkin = (input.checkin ?? "").trim();
  if (!ISO.test(checkin)) return { ok: false, error: "bad_dates" };
  const checkout = ISO.test(input.checkout ?? "") && (input.checkout as string) > checkin ? (input.checkout as string) : addOneDay(checkin);
  const adults = Math.min(Math.max(Math.round(input.adults ?? 2) || 2, 1), 8);

  const data = await fetchRaw(checkin, checkout, adults);
  if (!data) return { ok: false, error: "exely_failed" };

  const quotaList = Array.isArray(data.room_type_quotas) ? (data.room_type_quotas as Array<{ rph?: string; quantity?: number }>) : [];
  const quota = new Map(quotaList.map((q) => [String(q.rph), typeof q.quantity === "number" ? q.quantity : null]));
  const stays = (Array.isArray(data.room_stays) ? data.room_stays : []) as RawStay[];

  const byType = new Map<string, { offer: StayOffer; base: number; earlyBest?: number }>();
  for (const rs of stays) {
    const rt = rs.room_types?.[0];
    const code = rt?.code;
    const slug = code ? STAY_TYPES[code] : undefined;
    if (!code || !slug) continue;
    const price = (rt?.placements ?? []).reduce((s, pl) => s + (pl.price_after_tax || 0), 0);
    if (price <= 0) continue;
    const plan = rs.rate_plans?.[0]?.code ?? "";
    const early = EARLY_PLANS.has(plan);

    let entry = byType.get(code);
    if (!entry) {
      entry = {
        offer: {
          slug,
          name: ROOM_NAMES[code] ?? slug,
          free: rt?.room_type_quota_rph ? quota.get(String(rt.room_type_quota_rph)) ?? null : null,
          standard: 0,
          nights: [],
        },
        base: 0,
      };
      byType.set(code, entry);
    }
    if (early) {
      if (entry.earlyBest === undefined || price < entry.earlyBest) entry.earlyBest = price;
      continue;
    }
    // Стандартный — самый дорогой из не-ранних: «Лучшая цена дня» и прочие
    // спецтарифы, если оператор их включит, условиями раннего не являются,
    // но и базой для «−15%» быть не должны.
    if (price > entry.base) {
      entry.base = price;
      entry.offer.standard = price;
      const perDate = new Map<string, number>();
      for (const pr of rs.placement_rates ?? []) {
        if (pr.room_type_code !== code || pr.rate_plan_code !== plan) continue;
        for (const r of pr.rates ?? []) {
          if (r.date) perDate.set(r.date, (perDate.get(r.date) ?? 0) + (r.price_after_tax || 0));
        }
      }
      entry.offer.nights = [...perDate.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, p]) => ({ date, price: p }));
    }
  }

  const offers: StayOffer[] = [];
  for (const { offer, base, earlyBest } of byType.values()) {
    if (base <= 0) {
      // Только ранний тариф без стандартного — показываем его как есть, без «скидки».
      if (earlyBest === undefined) continue;
      offers.push({ ...offer, standard: earlyBest });
      continue;
    }
    if (earlyBest !== undefined && earlyBest < base) {
      offers.push({ ...offer, early: { percent: Math.round((1 - earlyBest / base) * 100), total: earlyBest } });
    } else {
      offers.push(offer);
    }
  }
  const order = ["glamping", "yurt", "cottage"];
  offers.sort((a, b) => order.indexOf(a.slug) - order.indexOf(b.slug));
  return { ok: true, checkin, checkout, adults, offers, quotas: quotaList.length > 0 };
}

export type FreeNight = { date: string; free: number | null; price: number };
export type FreeNightsResult =
  | { ok: true; from: string; to: string; byType: Record<"glamping" | "cottage" | "yurt", FreeNight[]>; closed: string[]; failed: string[] }
  | { ok: false; error: "bad_dates" | "exely_failed" };

/**
 * Шахматка на период: по каждой ночи — сколько домиков каждого типа свободно
 * и почём ночь (стандартный тариф, 2 гостя).
 *
 * Движок отвечает на диапазон, а не на месяц, поэтому — по ночи за запрос,
 * пачками по шесть, не больше 31 ночи. Ночь, на которую движок не ответил,
 * попадает в failed и свободной не считается.
 */
export async function freeNights(input: { from?: string; to?: string }): Promise<FreeNightsResult> {
  const from = (input.from ?? "").trim();
  if (!ISO.test(from)) return { ok: false, error: "bad_dates" };
  let to = ISO.test(input.to ?? "") && (input.to as string) > from ? (input.to as string) : addDays(from, 7);
  if (to > addDays(from, 31)) to = addDays(from, 31);

  const dates: string[] = [];
  for (let d = from; d < to; d = addOneDay(d)) dates.push(d);

  const byType: Record<"glamping" | "cottage" | "yurt", FreeNight[]> = { glamping: [], cottage: [], yurt: [] };
  const closed: string[] = [];
  const failed: string[] = [];
  for (let i = 0; i < dates.length; i += 6) {
    const chunk = dates.slice(i, i + 6);
    const results = await Promise.all(chunk.map((d) => checkStay({ checkin: d, checkout: addOneDay(d), adults: 2 })));
    chunk.forEach((d, k) => {
      const r = results[k];
      if (!r.ok) {
        failed.push(d);
        return;
      }
      if (!r.quotas && r.offers.length === 0) closed.push(d);
      for (const o of r.offers) byType[o.slug].push({ date: d, free: o.free, price: o.standard });
    });
  }
  if (failed.length === dates.length) return { ok: false, error: "exely_failed" };
  return { ok: true, from, to, byType, closed, failed };
}

export async function checkAvailability(input: {
  checkin?: string;
  checkout?: string;
  adults?: number;
}): Promise<AvailResult> {
  const checkin = (input.checkin ?? "").trim();
  if (!ISO.test(checkin)) return { ok: false, error: "bad_dates" };
  const checkout = ISO.test(input.checkout ?? "") ? (input.checkout as string) : addOneDay(checkin);
  const adults = Math.min(Math.max(Math.round(input.adults ?? 2) || 2, 1), 8);

  try {
    const data = (await fetchRaw(checkin, checkout, adults)) as { room_stays?: unknown; services?: unknown } | null;
    if (!data) return { ok: false, error: "exely_failed" };
    const stays = Array.isArray(data.room_stays) ? data.room_stays : [];

    // Collapse to one entry per room type, keeping the cheapest rate.
    const byName = new Map<string, AvailOption>();
    for (const rs of stays as Array<Record<string, unknown>>) {
      const roomTypes = (rs.room_types as Array<Record<string, unknown>> | undefined) ?? [];
      const code = roomTypes[0]?.code as string | undefined;
      if (!code) continue;
      const name = ROOM_NAMES[code] ?? "Номер";
      const placements = (roomTypes[0]?.placements as Array<{ price_after_tax?: number }> | undefined) ?? [];
      const price = placements.reduce((s, pl) => s + (pl.price_after_tax || 0), 0);
      if (price <= 0) continue;
      // rs.rate_plans[].cancel_penalty_group is deliberately NOT read — see
      // the note on AvailOption. Whatever Exely's rate plan says about free
      // cancellation, it is not what the guest signed.
      const prev = byName.get(name);
      if (!prev || price < prev.price) byName.set(name, { name, price });
    }

    // Extra services (e.g. the pool) with live per-date prices.
    const rawServices = Array.isArray(data.services) ? data.services : [];
    const services: AvailService[] = [];
    for (const s of rawServices as Array<Record<string, unknown>>) {
      const code = s.code as string | undefined;
      const price = (s.price as { price_after_tax?: number } | undefined)?.price_after_tax ?? 0;
      if (!code || price <= 0) continue;
      const meta = SERVICE_META[code];
      services.push({
        name: meta?.name ?? "Услуга",
        price,
        perPerson: meta?.perPerson ?? s.charge_type === "per_person",
      });
    }

    return { ok: true, checkin, checkout, adults, currency: "UZS", options: [...byName.values()], services };
  } catch {
    return { ok: false, error: "exely_failed" };
  }
}
