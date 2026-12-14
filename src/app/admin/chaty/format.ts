import { humanDate } from "@/lib/admin-format";

/** Ташкент — UTC+5 круглый год, без перехода на летнее время. */
const TASHKENT_MS = 5 * 3600_000;

function local(iso: string): string {
  const t = Date.parse(iso);
  return Number.isNaN(t) ? "" : new Date(t + TASHKENT_MS).toISOString();
}

/** «14 декабря, 18:05» по Ташкенту. */
export function tashkentTime(iso: string): string {
  const l = local(iso);
  return l ? `${humanDate(l.slice(0, 10))}, ${l.slice(11, 16)}` : "";
}

/** «18:05» по Ташкенту. */
export function tashkentClock(iso: string): string {
  return local(iso).slice(11, 16);
}

/** «2026-12-14» по Ташкенту — для разделителей дней в переписке. */
export function tashkentDay(iso: string): string {
  return local(iso).slice(0, 10);
}

export const LANG_LABEL: Record<string, string> = {
  ru: "RU",
  uz: "UZ",
  "uz-cyrl": "UZ кир.",
  en: "EN",
};

/** Ссылка на гостя в Telegram — менеджер может написать ему со своего аккаунта. */
export function usernameLink(username: string): string {
  return `https://t.me/${encodeURIComponent(username.replace(/^@/, ""))}`;
}
