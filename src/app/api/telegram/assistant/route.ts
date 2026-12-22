import { timingSafeEqual } from "node:crypto";
import { after, type NextRequest } from "next/server";
import { assistantBotConfigured, handleAssistantUpdate, type AssistantUpdate } from "@/lib/assistant-bot";
import { aiTargets } from "@/lib/ai-provider";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Вебхук бота @ChimganDarbazaChatBot — ИИ-помощника, который отвечает гостям в
 * своём чате и передаёт их в официальный аккаунт @chimgandarbaza. Логика —
 * lib/assistant-bot.ts, регистрация — scripts/telegram-assistant-setup.mjs.
 *
 * Секрет обязателен: без него любой мог бы прислать сюда выдуманное обновление
 * и заставить бота писать гостям и тратить квоту ИИ.
 *
 * Telegram получает 200 сразу, а ответ ИИ (10–20 секунд) готовится уже после
 * (after): иначе Telegram, не дождавшись, присылает то же сообщение повторно,
 * и гость получает два ответа.
 */

function secretMatches(got: string | null, want: string): boolean {
  if (!got) return false;
  const a = Buffer.from(got);
  const b = Buffer.from(want);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(req: NextRequest) {
  const secret = process.env.TELEGRAM_ASSISTANT_WEBHOOK_SECRET?.trim();
  if (!secret || !assistantBotConfigured()) {
    return new Response("not configured", { status: 503 });
  }
  if (!secretMatches(req.headers.get("x-telegram-bot-api-secret-token"), secret)) {
    return new Response("forbidden", { status: 403 });
  }

  let update: AssistantUpdate;
  try {
    update = (await req.json()) as AssistantUpdate;
  } catch {
    return Response.json({ ok: true }); // кривое тело — повторять незачем
  }

  after(async () => {
    try {
      await handleAssistantUpdate(update);
    } catch (e) {
      console.error("[assistant-bot] handler error:", e);
    }
  });
  return Response.json({ ok: true });
}

/** Проверка из браузера: маршрут выложен и настроен. */
export async function GET() {
  return Response.json({
    ok: true,
    service: "chimgandarbaza telegram assistant",
    configured: assistantBotConfigured() && !!process.env.TELEGRAM_ASSISTANT_WEBHOOK_SECRET?.trim() && aiTargets().length > 0,
  });
}
