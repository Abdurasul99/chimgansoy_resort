import { sqlClient, type SqlClient } from "@/lib/sql-client";

/**
 * Журнал переписок Telegram-бота (владелец, 14.12.2026: «где хранится история
 * запросов и ответов» → «хранение 30 дней, и потом чтобы удалялось»).
 *
 * До этого переписка жила только в памяти процесса (6 сообщений, 3 часа) и
 * обрывками в журнале сервера — прочитать, что бот ответил гостю, было негде.
 * Теперь каждое сообщение гостя, ответ бота и событие (фото, видео, заявка,
 * передача администратору) — строка в Postgres на том же сервере. Читают их на
 * отдельном сайте (journal-site/, API /api/journal, пароль
 * ASSISTANT_JOURNAL_PASSWORD) — не в панели, см. src/lib/journal-access.ts.
 *
 * ПРАВИЛА
 *  • Журнал никогда не мешает боту: запись идёт в фоне, ошибка базы — строка
 *    в логе сервера, а гость получает ответ как обычно.
 *  • Хранится JOURNAL_DAYS дней: старое удаляется само (при записи — не чаще
 *    раза в PURGE_EVERY_MS, и при открытии журнала), а показывается только
 *    свежее — даже если удаление ещё не дошло.
 *  • Не файловое хранилище (/blob/): его отдаёт nginx всем по ссылке, а здесь
 *    имена и телефоны гостей. Только база и только через вход в панель.
 *  • Без DATABASE_URL (тесты, локальная сборка) — молча ничего не пишет.
 */

export const JOURNAL_DAYS = 30;
const PURGE_EVERY_MS = 6 * 3600_000;
/** Длиннее ответа бот не шлёт (toTelegramHtml режет на 3500), запас — на всякий случай. */
const MAX_TEXT = 4000;
const ERROR_LOG_EVERY_MS = 10 * 60_000;

export type JournalWho = "guest" | "bot" | "event";
/** booking — заявка ушла менеджеру; handover — гостя отправили к администратору. */
export type JournalKind = "booking" | "handover" | "media" | "failed";

export type JournalEntry = {
  chatId: number;
  who: JournalWho;
  text: string;
  kind?: JournalKind;
  name?: string;
  username?: string;
  lang?: string;
};

const DDL = [
  `CREATE TABLE IF NOT EXISTS assistant_journal (
     id        bigserial PRIMARY KEY,
     chat_id   bigint NOT NULL,
     at        timestamptz NOT NULL,
     who       text NOT NULL CHECK (who IN ('guest', 'bot', 'event')),
     kind      text,
     text      text NOT NULL,
     name      text,
     username  text,
     lang      text
   )`,
  `CREATE INDEX IF NOT EXISTS assistant_journal_chat_at ON assistant_journal (chat_id, at)`,
  `CREATE INDEX IF NOT EXISTS assistant_journal_at ON assistant_journal (at)`,
  // Настройки бота, которые должны пережить выкладку (чат заявок @chimgandarbaza).
  // Журнал их не чистит: purge() трогает только assistant_journal.
  `CREATE TABLE IF NOT EXISTS assistant_settings (
     key    text PRIMARY KEY,
     value  text NOT NULL,
     at     timestamptz NOT NULL DEFAULT now()
   )`,
];

/** Ключ замка, под которым создаётся схема (ресторан — 7 243 019, партнёры — 7 243 021). */
const SCHEMA_LOCK = 7_243_023;
const ready = new Map<string, Promise<void>>();

function ensureSchema(sql: SqlClient, url: string): Promise<void> {
  const existing = ready.get(url);
  if (existing) return existing;
  const p = sql.query([`SELECT pg_advisory_xact_lock(${SCHEMA_LOCK})`, ...DDL].join(";\n")).then(() => undefined);
  ready.set(url, p);
  p.catch(() => ready.delete(url));
  return p;
}

function dbUrl(): string | null {
  return process.env.DATABASE_URL?.trim() || null;
}

async function q<T = Record<string, unknown>>(url: string, text: string, params: unknown[] = []): Promise<T[]> {
  const sql = sqlClient(url);
  await ensureSchema(sql, url);
  try {
    return (await sql.query(text, params)) as T[];
  } catch (e) {
    // Таблицы нет — базу пересоздали, пока процесс работал: схема ещё раз.
    if ((e as { code?: string }).code !== "42P01") throw e;
    ready.delete(url);
    await ensureSchema(sql, url);
    return (await sql.query(text, params)) as T[];
  }
}

const KEEP = `now() - interval '${JOURNAL_DAYS} days'`;

let purgedAt = 0;
async function purge(url: string): Promise<void> {
  purgedAt = Date.now();
  await q(url, `DELETE FROM assistant_journal WHERE at < ${KEEP}`);
}

// ── запись ────────────────────────────────────────────────────────────────────

/**
 * Записи — по одной, в порядке вызова: «фото» и строка после них приходят
 * почти одновременно, и время ставится здесь, в момент вызова, а не в базе.
 */
let chain: Promise<void> = Promise.resolve();
let errorAt = 0;

function fail(e: unknown): void {
  if (Date.now() - errorAt < ERROR_LOG_EVERY_MS) return;
  errorAt = Date.now();
  console.error("[assistant-journal] запись не прошла:", e instanceof Error ? e.message : e);
}

const clip = (s: string | undefined, n: number) => (s ? s.slice(0, n) : null);

/** В журнал, в фоне. Ничего не бросает и не ждёт базу. */
export function journal(e: JournalEntry): void {
  const url = dbUrl();
  if (!url) return;
  const text = e.text.trim();
  if (!text) return;
  const at = new Date();
  chain = chain
    .then(async () => {
      await q(
        url,
        `INSERT INTO assistant_journal (chat_id, at, who, kind, text, name, username, lang)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [e.chatId, at, e.who, e.kind ?? null, text.slice(0, MAX_TEXT), clip(e.name, 120), clip(e.username, 64), e.lang ?? null],
      );
      if (Date.now() - purgedAt > PURGE_EVERY_MS) await purge(url);
    })
    .catch(fail);
}

/** Для тестов: дождаться фоновых записей. */
export function journalIdle(): Promise<void> {
  return chain;
}

/**
 * Ответ бота (HTML для Telegram) — обычным текстом для журнала, с кнопками,
 * которые гость видел под сообщением: без них «да» гостя в журнале непонятно,
 * на что.
 */
export function journalText(html: string, keyboard?: object): string {
  const body = html
    .replace(/<a\s[^>]*>([\s\S]*?)<\/a>/gi, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .trim();
  const k = keyboard as { inline_keyboard?: { text?: string }[][]; keyboard?: { text?: string }[][] } | undefined;
  const labels = [...(k?.inline_keyboard ?? []), ...(k?.keyboard ?? [])]
    .flat()
    .map((b) => b.text?.trim())
    .filter(Boolean);
  return labels.length ? `${body}\n[кнопки: ${labels.join(" · ")}]` : body;
}

// ── чтение (панель) ───────────────────────────────────────────────────────────

// ── настройки бота ────────────────────────────────────────────────────────────

/**
 * Запомнить настройку бота в базе: переживает любую выкладку (chimgan-patch и
 * chimgan-deploy) и не лежит в /blob/, который nginx отдаёт наружу. Без
 * DATABASE_URL — false: вызывающий держит значение только в памяти.
 */
export async function saveAssistantSetting(key: string, value: string): Promise<boolean> {
  const url = dbUrl();
  if (!url) return false;
  try {
    await q(
      url,
      `INSERT INTO assistant_settings (key, value, at) VALUES ($1, $2, now())
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, at = EXCLUDED.at`,
      [key, value],
    );
    return true;
  } catch (e) {
    console.error(`[assistant-settings] не сохранилось «${key}»:`, e instanceof Error ? e.message : e);
    return false;
  }
}

/** Прочитать настройку бота; нет базы, нет строки или база не ответила — null. */
export async function loadAssistantSetting(key: string): Promise<string | null> {
  const url = dbUrl();
  if (!url) return null;
  try {
    const rows = await q<{ value: string }>(url, `SELECT value FROM assistant_settings WHERE key = $1`, [key]);
    return rows[0]?.value ?? null;
  } catch (e) {
    console.error(`[assistant-settings] не прочиталось «${key}»:`, e instanceof Error ? e.message : e);
    return null;
  }
}

export function journalConfigured(): boolean {
  return dbUrl() !== null;
}

export type ChatSummary = {
  chatId: number;
  name: string;
  username: string;
  lang: string;
  firstAt: string;
  lastAt: string;
  /** Сообщений гостя. */
  guestCount: number;
  /** Последнее сообщение гостя. */
  last: string;
  booked: boolean;
  handed: boolean;
};

export type JournalLine = {
  at: string;
  who: JournalWho;
  kind: JournalKind | null;
  text: string;
};

const iso = (v: unknown) => (v instanceof Date ? v.toISOString() : v ? String(v) : "");

/** Шаблон ILIKE: %, _ и \ в поиске — буквально. */
function likePattern(s: string): string {
  return `%${s.replace(/[\\%_]/g, "\\$&")}%`;
}

/**
 * Чаты за последние JOURNAL_DAYS дней, свежие сверху. Поиск — по тексту,
 * имени, @username и номеру чата; «90 123 45 67» находит номер, как бы гость
 * его ни написал.
 */
export async function listChats(search = "", limit = 300): Promise<ChatSummary[]> {
  const url = dbUrl();
  if (!url) throw new Error("DATABASE_URL не задан");
  if (Date.now() - purgedAt > PURGE_EVERY_MS) await purge(url);
  const term = search.trim().slice(0, 100);
  const digits = /^[\d\s+()-]+$/.test(term) && term.replace(/\D/g, "").length >= 5 ? term.replace(/\D/g, "") : "";
  const rows = await q(
    url,
    `WITH recent AS (SELECT * FROM assistant_journal WHERE at > ${KEEP}),
     hits AS (
       SELECT DISTINCT chat_id FROM recent
       WHERE $1 = ''
          OR text ILIKE $2 OR name ILIKE $2 OR username ILIKE $2 OR chat_id::text = $1
          OR ($3 <> '' AND regexp_replace(text, '\\D', '', 'g') LIKE '%' || $3 || '%')
     )
     SELECT r.chat_id,
            min(r.at) AS first_at,
            max(r.at) AS last_at,
            count(*) FILTER (WHERE r.who = 'guest') AS guest_count,
            (array_agg(r.name ORDER BY r.at DESC) FILTER (WHERE coalesce(r.name, '') <> ''))[1] AS name,
            (array_agg(r.username ORDER BY r.at DESC) FILTER (WHERE coalesce(r.username, '') <> ''))[1] AS username,
            (array_agg(r.lang ORDER BY r.at DESC) FILTER (WHERE r.lang IS NOT NULL))[1] AS lang,
            (array_agg(r.text ORDER BY r.at DESC) FILTER (WHERE r.who = 'guest'))[1] AS last,
            coalesce(bool_or(r.kind = 'booking'), false) AS booked,
            coalesce(bool_or(r.kind = 'handover'), false) AS handed
     FROM recent r JOIN hits h USING (chat_id)
     GROUP BY r.chat_id
     ORDER BY last_at DESC
     LIMIT $4`,
    [term, likePattern(term), digits, limit],
  );
  return rows.map((r) => ({
    chatId: Number(r.chat_id),
    name: String(r.name ?? ""),
    username: String(r.username ?? ""),
    lang: String(r.lang ?? ""),
    firstAt: iso(r.first_at),
    lastAt: iso(r.last_at),
    guestCount: Number(r.guest_count ?? 0),
    last: String(r.last ?? ""),
    booked: Boolean(r.booked),
    handed: Boolean(r.handed),
  }));
}

export type ChatLog = { name: string; username: string; lines: JournalLine[] };

/** Вся переписка одного чата за последние JOURNAL_DAYS дней, по порядку. */
export async function chatLog(chatId: number): Promise<ChatLog> {
  const url = dbUrl();
  if (!url) throw new Error("DATABASE_URL не задан");
  const rows = await q(
    url,
    `SELECT at, who, kind, text, name, username FROM assistant_journal
     WHERE chat_id = $1 AND at > ${KEEP}
     ORDER BY at, id
     LIMIT 3000`,
    [chatId],
  );
  // Имя и @username — последние известные: гость мог их сменить.
  const latest = (key: "name" | "username") =>
    String([...rows].reverse().find((r) => typeof r[key] === "string" && r[key] !== "")?.[key] ?? "");
  return {
    name: latest("name"),
    username: latest("username"),
    lines: rows.map((r) => ({
      at: iso(r.at),
      who: r.who as JournalWho,
      kind: (r.kind as JournalKind | null) ?? null,
      text: String(r.text ?? ""),
    })),
  };
}
