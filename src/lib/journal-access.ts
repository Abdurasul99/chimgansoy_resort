import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Доступ к журналу переписок бота с отдельного сайта (владелец, 14.12.2026).
 *
 * Журнал сначала жил в панели (/admin/chaty на chimgansoy.com). Владелец
 * попросил его оттуда убрать и открыть отдельно, например на Netlify. Там
 * лежит только страница (journal-site/): HTML и скрипт без данных. Переписки
 * она берёт отсюда, с /api/journal на нашем сервере, где стоит база. Чужому
 * хостингу гостевые телефоны не достаются, и базу в интернет открывать не нужно.
 *
 * ПОЧЕМУ НЕ COOKIE
 * ----------------
 * Страница и API на разных доменах, а cookie с чужого домена браузеры режут.
 * Поэтому после входа страница получает токен и шлёт его в заголовке
 * Authorization. Чужой сайт этот токен прочитать не может, поэтому
 * CORS «*» здесь ничего не открывает; JOURNAL_ORIGIN сужает его до адреса
 * страницы, если он известен.
 *
 * Токен подписан AUTH_SECRET, как вход в панель, но у него свой формат (j1.…).
 * Токен журнала не открывает панель, и вход в панель не открывает журнал.
 * В токене есть отпечаток пароля: сменили ASSISTANT_JOURNAL_PASSWORD — все
 * старые входы сразу перестают действовать.
 */

export const JOURNAL_TOKEN_TTL_MS = 12 * 3600_000; // рабочий день, как у панели

function secret(): string {
  const s = process.env.AUTH_SECRET?.trim();
  if (!s) throw new Error("AUTH_SECRET is not set");
  return s;
}

function hmac(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("hex");
}

function password(): string {
  return process.env.ASSISTANT_JOURNAL_PASSWORD?.trim() ?? "";
}

/** Пароль журнала и AUTH_SECRET заданы — иначе журнал закрыт целиком. */
export function journalAccessConfigured(): boolean {
  return Boolean(password() && process.env.AUTH_SECRET?.trim());
}

/** Сравнение за постоянное время: по времени ответа пароль не подобрать. */
export function journalPasswordMatches(input: string): boolean {
  const want = password();
  if (!want) return false;
  const a = Buffer.from(input);
  const b = Buffer.from(want);
  return a.length === b.length && timingSafeEqual(a, b);
}

function passwordPrint(): string | null {
  const pw = password();
  return pw ? hmac(`pw:journal:${pw}`).slice(0, 16) : null;
}

export function journalToken(name = "", ttlMs = JOURNAL_TOKEN_TTL_MS, now = Date.now()): string {
  const who = Buffer.from(name.trim().slice(0, 60), "utf8").toString("base64url");
  const payload = `j1.${now + ttlMs}.${who}.${passwordPrint() ?? "none"}`;
  return `${payload}.${hmac(payload)}`;
}

function sameHex(got: string, want: string): boolean {
  if (!/^[0-9a-f]+$/i.test(got)) return false;
  const a = Buffer.from(got, "hex");
  const b = Buffer.from(want, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

export type JournalVisitor = { name: string; expiresAt: number };

export function journalSession(token: string | undefined, now = Date.now()): JournalVisitor | null {
  if (!token || token.length > 400) return null;
  const parts = token.split(".");
  if (parts.length !== 5 || parts[0] !== "j1") return null;
  const [, expRaw, who, print, mac] = parts;
  const exp = Number(expRaw);
  if (!exp || Number.isNaN(exp) || now > exp) return null;
  try {
    if (!sameHex(mac, hmac(`j1.${expRaw}.${who}.${print}`))) return null;
    const current = passwordPrint();
    if (!current || print !== current) return null;
    return { name: Buffer.from(who, "base64url").toString("utf8"), expiresAt: exp };
  } catch {
    return null; // AUTH_SECRET не задан — закрыто, а не ошибка 500
  }
}

/** «Bearer abc» → «abc». */
export function bearer(header: string | null): string | undefined {
  const m = /^Bearer\s+(\S+)$/i.exec(header?.trim() ?? "");
  return m?.[1];
}

/**
 * Неверные пароли: не больше 10 за 15 минут с одного адреса и 100 со всех
 * вместе. Счётчик в памяти и обнуляется при деплое — от перебора этого
 * хватает: каждая попытка ещё и ждёт секунду.
 */
const WINDOW_MS = 15 * 60_000;
const PER_IP = 10;
const TOTAL = 100;
const failures = new Map<string, number[]>();

function recent(list: number[] | undefined, now: number): number[] {
  return (list ?? []).filter((t) => now - t < WINDOW_MS);
}

export function loginBlocked(ip: string, now = Date.now()): boolean {
  const mine = recent(failures.get(ip), now);
  if (mine.length >= PER_IP) return true;
  let total = 0;
  for (const list of failures.values()) total += recent(list, now).length;
  return total >= TOTAL;
}

export function noteLoginFailure(ip: string, now = Date.now()): void {
  const mine = recent(failures.get(ip), now);
  mine.push(now);
  failures.set(ip, mine);
  // Старые адреса не копятся в памяти.
  if (failures.size > 2000) {
    for (const [k, v] of failures) if (recent(v, now).length === 0) failures.delete(k);
  }
}

/** Для тестов. */
export function resetLoginFailures(): void {
  failures.clear();
}

/** X-Real-IP ставит nginx, подделать его снаружи нельзя. */
export function clientIp(req: Request): string {
  return req.headers.get("x-real-ip")?.trim() || "unknown";
}

/**
 * Заголовки каждого ответа /api/journal. Без JOURNAL_ORIGIN — «*»: доступ
 * держится на токене, а не на CORS. С ним — только адрес(а) страницы журнала.
 */
export function journalHeaders(origin: string | null): Record<string, string> {
  const allowed = (process.env.JOURNAL_ORIGIN ?? "")
    .split(",")
    .map((s) => s.trim().replace(/\/+$/, ""))
    .filter(Boolean);
  const allow = allowed.length === 0 ? "*" : origin && allowed.includes(origin) ? origin : allowed[0];
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
    "Access-Control-Max-Age": "600",
    Vary: "Origin",
    // Телефоны гостей: ни браузер, ни nginx, ни Next не должны это кешировать.
    "Cache-Control": "no-store",
    "X-Robots-Tag": "noindex",
  };
}

export function journalJson(body: unknown, status: number, req: Request): Response {
  return Response.json(body, { status, headers: journalHeaders(req.headers.get("origin")) });
}

export function journalPreflight(req: Request): Response {
  return new Response(null, { status: 204, headers: journalHeaders(req.headers.get("origin")) });
}

/** Токен из запроса, или ответ 401/503, который надо вернуть как есть. */
export function journalAuth(req: Request): { visitor: JournalVisitor } | { refuse: Response } {
  if (!journalAccessConfigured()) return { refuse: journalJson({ error: "not-configured" }, 503, req) };
  const visitor = journalSession(bearer(req.headers.get("authorization")));
  return visitor ? { visitor } : { refuse: journalJson({ error: "unauthorized" }, 401, req) };
}
