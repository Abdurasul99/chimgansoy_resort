import { timingSafeEqual } from "node:crypto";
import { after, type NextRequest } from "next/server";
import { businessBotConfigured, handleBusinessUpdate, type BusinessUpdate } from "@/lib/business-bot";
import { aiTargets } from "@/lib/ai-provider";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Вебхук бота @ChimganDarbazaChatBot — ИИ-консьержа в личных сообщениях
 * официального аккаунта @chimgandarbaza (Telegram Business). Логика —
 * lib/business-bot.ts, регистрация — scripts/telegram-business-setup.mjs.
 *
 * Секрет обязателен. Без него любой мог бы прислать сюда выдуманное
 * обновление и заставить бота писать гостям от имени аккаунта курорта.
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
  const secret = process.env.TELEGRAM_BUSINESS_WEBHOOK_SECRET?.trim();
  if (!secret || !businessBotConfigured()) {
    return new Response("not configured", { status: 503 });
  }
  if (!secretMatches(req.headers.get("x-telegram-bot-api-secret-token"), secret)) {
    return new Response("forbidden", { status: 403 });
  }

  let update: BusinessUpdate;
  try {
    update = (await req.json()) as BusinessUpdate;
  } catch {
    return Response.json({ ok: true }); // кривое тело — повторять незачем
  }

  after(async () => {
    try {
      await handleBusinessUpdate(update);
    } catch (e) {
      console.error("[business-bot] handler error:", e);
    }
  });
  return Response.json({ ok: true });
}

/** Проверка из браузера: маршрут выложен и настроен. */
export async function GET() {
  return Response.json({
    ok: true,
    service: "chimgandarbaza business concierge",
    configured: businessBotConfigured() && !!process.env.TELEGRAM_BUSINESS_WEBHOOK_SECRET?.trim() && aiTargets().length > 0,
  });
}
