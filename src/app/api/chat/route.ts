import type { NextRequest } from "next/server";
import { aiTargets } from "@/lib/ai-provider";
import { answerConcierge, normalizeHistory } from "@/lib/concierge";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * AI concierge endpoint (Groq, OpenAI-compatible). Сам разбор вопроса — в
 * lib/concierge.ts: тем же кодом с 07.12.2026 отвечает и ИИ-помощник в
 * Telegram @ChimganDarbazaChatBot (lib/assistant-bot.ts). Здесь — только разбор
 * запроса и коды ответа. Best-effort: returns a clear error the client turns
 * into a "message us" fallback if the key/network fail.
 */
export async function POST(req: NextRequest) {
  // Кого именно спрашивать, решает вид вопроса — это в concierge, после разбора
  // тела. Здесь только проверка, что отвечать вообще есть кому.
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
  const history = normalizeHistory(body.messages);
  if (history.length === 0 || history[history.length - 1].role !== "user") {
    return Response.json({ error: "empty" }, { status: 400 });
  }

  const out = await answerConcierge(history, locale);
  return out.ok ? Response.json({ reply: out.reply }) : Response.json({ error: out.error }, { status: 502 });
}
