import Link from "next/link";
import { getSession, roleCanOpen } from "@/lib/admin-auth";
import { JOURNAL_DAYS, journalConfigured, listChats, type ChatSummary } from "@/lib/assistant-journal";
import { AdminHeading } from "../AdminShell";
import { LANG_LABEL, tashkentTime, usernameLink } from "./format";

/**
 * Переписки гостей с Telegram-ботом (владелец, 14.12.2026).
 *
 * Открывают владелец и вход «Менеджер чатов» (ASSISTANT_JOURNAL_PASSWORD) —
 * второму видны только эти страницы: ни брони, ни цены, ни деньги. Поиск —
 * обычная форма GET: адрес с ?q= можно переслать коллеге, и он откроет то же.
 */

type Props = { searchParams: Promise<{ q?: string }> };

export default async function ChatsJournal({ searchParams }: Props) {
  // Второй слой поверх proxy и layout: страница с телефонами гостей.
  const session = await getSession();
  if (!session || !roleCanOpen(session.role, "/admin/chaty")) return null;

  const { q = "" } = await searchParams;
  const hint = `Переписки гостей с ботом @ChimganDarbazaChatBot за последние ${JOURNAL_DAYS} дней, свежие сверху. Старые удаляются сами.`;

  if (!journalConfigured()) {
    return (
      <>
        <AdminHeading title="Чаты бота" hint={hint} />
        <Notice title="База не подключена">
          Не задана переменная <code>DATABASE_URL</code> — журналу некуда писать. Бот при этом отвечает гостям как
          обычно.
        </Notice>
      </>
    );
  }

  let chats: ChatSummary[] = [];
  let failed = false;
  try {
    chats = await listChats(q);
  } catch (e) {
    console.error("[admin/chaty] журнал не прочитан:", e instanceof Error ? e.message : e);
    failed = true;
  }

  return (
    <>
      <AdminHeading title="Чаты бота" hint={hint} />

      <form action="/admin/chaty" method="get" className="mb-6 flex flex-wrap gap-2">
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Слово, имя, @username или телефон"
          className="min-w-0 flex-1 rounded-xl border border-[color:var(--line)] bg-[var(--paper)] px-4 py-2.5 text-base text-[var(--ink)] outline-none transition focus:border-[var(--sun)] focus:ring-2 focus:ring-[var(--sun)]/30"
        />
        <button
          type="submit"
          className="rounded-xl bg-[var(--ink)] px-5 py-2.5 text-sm font-semibold text-[var(--paper)]"
        >
          Найти
        </button>
        {q && (
          <Link
            href="/admin/chaty"
            prefetch={false}
            className="rounded-xl border border-[color:var(--line)] px-4 py-2.5 text-sm font-semibold text-[var(--muted)] hover:text-[var(--ink)]"
          >
            Сбросить
          </Link>
        )}
      </form>

      {failed ? (
        <Notice title="Журнал сейчас недоступен">
          База не ответила. Бот при этом отвечает гостям как обычно — попробуйте открыть страницу чуть позже.
        </Notice>
      ) : chats.length === 0 ? (
        <Notice title={q ? "Ничего не нашлось" : "Переписок пока нет"}>
          {q
            ? `По запросу «${q}» за последние ${JOURNAL_DAYS} дней ничего нет.`
            : "Как только гость напишет боту, переписка появится здесь."}
        </Notice>
      ) : (
        <>
          <p className="mb-3 text-sm text-[var(--muted)]">
            {chats.length} {plural(chats.length, "чат", "чата", "чатов")}
          </p>
          <ul className="grid gap-3">
            {chats.map((c) => (
              <ChatCard key={c.chatId} c={c} q={q} />
            ))}
          </ul>
        </>
      )}
    </>
  );
}

function ChatCard({ c, q }: { c: ChatSummary; q: string }) {
  const href = `/admin/chaty/${c.chatId}${q ? `?q=${encodeURIComponent(q)}` : ""}`;
  return (
    <li className="relative rounded-2xl border border-[color:var(--line)] bg-[var(--paper)] p-5 transition-colors hover:border-[var(--ink)]/30">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1.5">
        {/* Вся карточка — ссылка на переписку; @username поверх неё — своя ссылка в Telegram. */}
        <Link href={href} prefetch={false} className="font-serif text-lg font-bold text-[var(--ink)] after:absolute after:inset-0">
          {c.name || "Без имени"}
        </Link>
        {c.username && (
          <a
            href={usernameLink(c.username)}
            target="_blank"
            rel="noreferrer"
            className="relative z-[1] text-sm font-semibold text-[var(--accent-strong)]"
          >
            @{c.username}
          </a>
        )}
        {c.lang && <Badge>{LANG_LABEL[c.lang] ?? c.lang}</Badge>}
        {c.booked && <Badge tone="green">Заявка</Badge>}
        {c.handed && <Badge tone="amber">К администратору</Badge>}
        <span className="ml-auto text-xs text-[var(--muted)]">{tashkentTime(c.lastAt)}</span>
      </div>
      {c.last && <p className="mt-2 line-clamp-2 text-sm leading-6 text-[var(--ink)]">{c.last}</p>}
      <p className="mt-1 text-xs text-[var(--muted)]">
        {c.guestCount} {plural(c.guestCount, "сообщение", "сообщения", "сообщений")} гостя · с {tashkentTime(c.firstAt)}
      </p>
    </li>
  );
}

function Badge({ children, tone }: { children: React.ReactNode; tone?: "green" | "amber" }) {
  const cls =
    tone === "green"
      ? "bg-[#e3f4e8] text-[#1e6b3a]"
      : tone === "amber"
        ? "bg-[#fdf0d8] text-[#8a5a00]"
        : "bg-[var(--mist)] text-[var(--ink)]";
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${cls}`}>{children}</span>;
}

function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-[color:var(--line)] bg-[var(--paper)] p-6">
      <p className="text-sm font-semibold text-[var(--ink)]">{title}</p>
      <p className="mt-2 text-sm leading-6 text-[var(--muted)]">{children}</p>
    </div>
  );
}

/** 1 чат / 2 чата / 5 чатов. */
function plural(n: number, one: string, few: string, many: string): string {
  const abs = Math.abs(n) % 100;
  if (abs >= 11 && abs <= 14) return many;
  const last = abs % 10;
  if (last === 1) return one;
  if (last >= 2 && last <= 4) return few;
  return many;
}
