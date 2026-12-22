import { JOURNAL_DAYS, chatLog, journalConfigured } from "@/lib/assistant-journal";
import { journalAuth, journalJson, journalPreflight } from "@/lib/journal-access";
import { journalName } from "@/lib/journal-name";

/** Одна переписка целиком, по порядку. */

export const dynamic = "force-dynamic";

export function OPTIONS(req: Request) {
  return journalPreflight(req);
}

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = journalAuth(req);
  if ("refuse" in auth) return auth.refuse;
  const { id } = await params;
  if (!/^-?\d{1,16}$/.test(id)) return journalJson({ error: "not-found" }, 404, req);
  if (!journalConfigured()) return journalJson({ error: "no-database" }, 503, req);
  try {
    const log = await chatLog(Number(id));
    return journalJson({ days: JOURNAL_DAYS, chatId: Number(id), ...log, name: journalName(log.name) }, 200, req);
  } catch (e) {
    console.error("[journal] переписка не прочитана:", e instanceof Error ? e.message : e);
    return journalJson({ error: "db-failed" }, 503, req);
  }
}
