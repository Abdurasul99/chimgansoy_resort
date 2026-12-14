import {
  clientIp,
  journalAccessConfigured,
  journalJson,
  journalPasswordMatches,
  journalPreflight,
  journalToken,
  loginBlocked,
  noteLoginFailure,
} from "@/lib/journal-access";

/**
 * Вход в журнал переписок: пароль → токен на 12 часов.
 * Страница журнала (journal-site/) лежит отдельно; см. src/lib/journal-access.ts.
 */

export const dynamic = "force-dynamic";

export function OPTIONS(req: Request) {
  return journalPreflight(req);
}

export async function POST(req: Request) {
  if (!journalAccessConfigured()) return journalJson({ error: "not-configured" }, 503, req);
  const ip = clientIp(req);
  if (loginBlocked(ip)) return journalJson({ error: "too-many" }, 429, req);

  let body: { password?: unknown; name?: unknown } = {};
  try {
    body = await req.json();
  } catch {
    // пустое или не JSON — дальше это просто неверный пароль
  }
  const password = typeof body.password === "string" ? body.password.slice(0, 200) : "";
  const name = typeof body.name === "string" ? body.name.trim().slice(0, 60) : "";

  // Секунда на каждую попытку, как у входа в панель: перебор становится бессмысленным.
  await new Promise((r) => setTimeout(r, 1000));

  if (!journalPasswordMatches(password)) {
    noteLoginFailure(ip);
    return journalJson({ error: "wrong-password" }, 401, req);
  }
  const token = journalToken(name);
  console.log(`[journal] вход${name ? `: ${name}` : ""}`);
  return journalJson({ token, expiresAt: Number(token.split(".")[1]) }, 200, req);
}
