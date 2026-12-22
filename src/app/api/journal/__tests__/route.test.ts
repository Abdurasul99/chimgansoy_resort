import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/*
 * Журнал переписок бота — отдельный сайт (владелец, 14.12.2026: «не загружай
 * в chimgansoy.com/admin, загрузи отдельно, Netlify или другое место»).
 * Страница лежит на чужом хостинге, данные отдаёт только этот API и только по
 * токену, полученному за верный пароль.
 */

const db = vi.hoisted(() => ({ fail: false, configured: true, lastSearch: "" }));

vi.mock("@/lib/assistant-journal", () => ({
  JOURNAL_DAYS: 30,
  journalConfigured: () => db.configured,
  listChats: async (q: string) => {
    db.lastSearch = q;
    if (db.fail) throw new Error("db down");
    return [{ chatId: 42, name: "Гость", username: "", lang: "ru", firstAt: "", lastAt: "", guestCount: 1, last: "Привет", booked: false, handed: false }];
  },
  chatLog: async (id: number) => {
    if (db.fail) throw new Error("db down");
    return { name: "Гость", username: "", lines: [{ at: "2026-12-14T10:00:00Z", who: "guest", kind: null, text: `чат ${id}` }] };
  },
}));

import { POST as login, OPTIONS as preflight } from "../session/route";
import { GET as list } from "../chats/route";
import { GET as one } from "../chats/[id]/route";
import { journalToken, resetLoginFailures } from "@/lib/journal-access";
import { passwordRole } from "@/lib/admin-auth";

const ORIGIN = "https://chimgan-chats.netlify.app";

function post(body: unknown, ip = "1.1.1.1") {
  return new Request("https://chimgandarbaza.uz/api/journal/session", {
    method: "POST",
    headers: { "content-type": "application/json", origin: ORIGIN, "x-real-ip": ip },
    body: JSON.stringify(body),
  });
}

function getReq(path: string, token?: string) {
  return new Request(`https://chimgandarbaza.uz/api/journal${path}`, {
    headers: { origin: ORIGIN, ...(token ? { authorization: `Bearer ${token}` } : {}) },
  });
}

const params = (id: string) => ({ params: Promise.resolve({ id }) });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout"] });
  vi.stubEnv("AUTH_SECRET", "test-secret-for-journal");
  vi.stubEnv("ASSISTANT_JOURNAL_PASSWORD", "chats-pass");
  vi.stubEnv("ADMIN_PASSWORD", "owner-pass");
  vi.stubEnv("JOURNAL_ORIGIN", "");
  db.fail = false;
  db.configured = true;
  resetLoginFailures();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

async function signIn(body: unknown, ip?: string) {
  const pending = login(post(body, ip));
  await vi.advanceTimersByTimeAsync(1000);
  return pending;
}

describe("вход в журнал", () => {
  it("верный пароль даёт токен, и с ним открываются чаты", async () => {
    const res = await signIn({ password: "chats-pass", name: "Азиз" });
    expect(res.status).toBe(200);
    const { token, expiresAt } = await res.json();
    expect(token).toMatch(/^j1\./);
    expect(expiresAt).toBeGreaterThan(Date.now());

    const chats = await list(getReq("/chats?q=привет", token));
    expect(chats.status).toBe(200);
    expect((await chats.json()).chats).toHaveLength(1);
    expect(db.lastSearch).toBe("привет");

    const log = await one(getReq("/chats/42", token), params("42"));
    expect(log.status).toBe(200);
    expect((await log.json()).lines[0].text).toBe("чат 42");
  });

  it("неверный пароль — 401, и пароль владельца журнал тоже не открывает", async () => {
    expect((await signIn({ password: "nope" })).status).toBe(401);
    expect((await signIn({ password: "owner-pass" })).status).toBe(401);
    expect((await signIn({})).status).toBe(401);
  });

  it("после 10 неверных паролей с одного адреса — 429 даже на верный", async () => {
    for (let i = 0; i < 10; i++) expect((await signIn({ password: `x${i}` }, "6.6.6.6")).status).toBe(401);
    expect((await signIn({ password: "chats-pass" }, "6.6.6.6")).status).toBe(429);
    // Другой адрес это не задевает.
    expect((await signIn({ password: "chats-pass" }, "7.7.7.7")).status).toBe(200);
  });

  it("каждая попытка ждёт секунду", async () => {
    let done = false;
    const pending = login(post({ password: "chats-pass" })).then((r) => ((done = true), r));
    await vi.advanceTimersByTimeAsync(900);
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(100);
    expect((await pending).status).toBe(200);
  });

  it("без пароля журнала в окружении журнал закрыт целиком", async () => {
    vi.stubEnv("ASSISTANT_JOURNAL_PASSWORD", "");
    expect((await signIn({ password: "" })).status).toBe(503);
    expect((await list(getReq("/chats", "j1.x.y.z.w"))).status).toBe(503);
  });
});

describe("доступ к чатам", () => {
  it("без токена, с поддельным или просроченным — 401", async () => {
    expect((await list(getReq("/chats"))).status).toBe(401);
    expect((await list(getReq("/chats", "j1.9999999999999..none.abc"))).status).toBe(401);
    const expired = journalToken("", -1000);
    expect((await list(getReq("/chats", expired))).status).toBe(401);
    expect((await one(getReq("/chats/42"), params("42"))).status).toBe(401);
  });

  it("сменили пароль журнала — старые токены перестают действовать сразу", async () => {
    const token = journalToken("Азиз");
    expect((await list(getReq("/chats", token))).status).toBe(200);
    vi.stubEnv("ASSISTANT_JOURNAL_PASSWORD", "new-pass");
    expect((await list(getReq("/chats", token))).status).toBe(401);
  });

  it("вход в панель (cookie cd_admin) журнал не открывает, токен журнала — панель", async () => {
    const { sessionToken, sessionFromToken } = await import("@/lib/admin-session");
    expect((await list(getReq("/chats", sessionToken("owner")))).status).toBe(401);
    expect(sessionFromToken(journalToken())).toBeNull();
  });

  it("пароль журнала больше не входит в chimgansoy.com/admin", () => {
    expect(passwordRole("chats-pass")).toBeNull();
    expect(passwordRole("owner-pass")).toBe("owner");
  });

  it("кривой номер чата — 404, база упала — 503 без подробностей", async () => {
    const token = journalToken();
    expect((await one(getReq("/chats/abc", token), params("abc"))).status).toBe(404);
    db.fail = true;
    const res = await list(getReq("/chats", token));
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: "db-failed" });
  });

  it("ответы не кешируются и не индексируются", async () => {
    const res = await list(getReq("/chats", journalToken()));
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("x-robots-tag")).toBe("noindex");
  });
});

describe("CORS для страницы на другом домене", () => {
  it("без JOURNAL_ORIGIN — «*»: доступ держится на токене, cookie не используются", async () => {
    const res = preflight(new Request("https://chimgandarbaza.uz/api/journal/session", { method: "OPTIONS", headers: { origin: ORIGIN } }));
    expect(res.status).toBe(204);
    expect(res.headers.get("access-control-allow-origin")).toBe("*");
    expect(res.headers.get("access-control-allow-headers")).toContain("Authorization");
    expect(res.headers.get("access-control-allow-credentials")).toBeNull();
  });

  it("с JOURNAL_ORIGIN — только этот адрес", async () => {
    vi.stubEnv("JOURNAL_ORIGIN", `${ORIGIN}/`);
    const ok = preflight(new Request("https://x/api/journal/session", { method: "OPTIONS", headers: { origin: ORIGIN } }));
    expect(ok.headers.get("access-control-allow-origin")).toBe(ORIGIN);
    const other = preflight(new Request("https://x/api/journal/session", { method: "OPTIONS", headers: { origin: "https://evil.example" } }));
    expect(other.headers.get("access-control-allow-origin")).toBe(ORIGIN);
  });
});
