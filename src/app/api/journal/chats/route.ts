import { JOURNAL_DAYS, journalConfigured, listChats } from "@/lib/assistant-journal";
import { journalAuth, journalJson, journalPreflight } from "@/lib/journal-access";
import { journalName } from "@/lib/journal-name";

/** Список чатов за JOURNAL_DAYS дней, свежие сверху; ?q= — поиск. */

export const dynamic = "force-dynamic";

export function OPTIONS(req: Request) {
  return journalPreflight(req);
}

export async function GET(req: Request) {
  const auth = journalAuth(req);
  if ("refuse" in auth) return auth.refuse;
  if (!journalConfigured()) return journalJson({ error: "no-database" }, 503, req);
  const q = (new URL(req.url).searchParams.get("q") ?? "").slice(0, 100);
  try {
    const chats = (await listChats(q)).map((c) => ({ ...c, name: journalName(c.name) }));
    return journalJson({ days: JOURNAL_DAYS, chats }, 200, req);
  } catch (e) {
    console.error("[journal] список не прочитан:", e instanceof Error ? e.message : e);
    return journalJson({ error: "db-failed" }, 503, req);
  }
}
