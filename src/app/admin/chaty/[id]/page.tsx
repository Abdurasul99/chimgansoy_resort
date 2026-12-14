import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession, roleCanOpen } from "@/lib/admin-auth";
import { JOURNAL_DAYS, chatLog, journalConfigured, type ChatLog, type JournalLine } from "@/lib/assistant-journal";
import { humanDate } from "@/lib/admin-format";
import { tashkentClock, tashkentDay, usernameLink } from "../format";

/**
 * Одна переписка целиком: гость слева, бот справа, события (фото, видео,
 * заявка, передача администратору) — посередине. Дни разделены датой.
 */

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ q?: string }> };

export default async function ChatPage({ params, searchParams }: Props) {
  const session = await getSession();
  if (!session || !roleCanOpen(session.role, "/admin/chaty")) return null;

  const { id } = await params;
  const { q = "" } = await searchParams;
  if (!/^-?\d{1,20}$/.test(id)) notFound();
  const back = `/admin/chaty${q ? `?q=${encodeURIComponent(q)}` : ""}`;

  let log: ChatLog | null = null;
  if (journalConfigured()) {
    try {
      log = await chatLog(Number(id));
    } catch (e) {
      console.error("[admin/chaty] переписка не прочитана:", e instanceof Error ? e.message : e);
    }
  }

  return (
    <>
      <Link href={back} prefetch={false} className="text-sm font-semibold text-[var(--muted)] hover:text-[var(--ink)]">
        ← Все чаты
      </Link>

      <div className="mt-3 mb-6 flex flex-wrap items-baseline gap-x-4 gap-y-2">
        <h1 className="font-serif text-3xl font-semibold text-[var(--ink)]">{log?.name || "Без имени"}</h1>
        {log?.username && (
          <a
            href={usernameLink(log.username)}
            target="_blank"
            rel="noreferrer"
            className="rounded-full bg-[var(--ink)] px-3.5 py-1.5 text-sm font-semibold text-[var(--paper)]"
          >
            Написать @{log.username} в Telegram
          </a>
        )}
      </div>

      {!log ? (
        <p className="rounded-2xl border border-[color:var(--line)] bg-[var(--paper)] p-6 text-sm leading-6 text-[var(--muted)]">
          Журнал сейчас недоступен: база не ответила. Попробуйте открыть страницу чуть позже.
        </p>
      ) : log.lines.length === 0 ? (
        <p className="rounded-2xl border border-[color:var(--line)] bg-[var(--paper)] p-6 text-sm leading-6 text-[var(--muted)]">
          Переписки нет: её не было или она старше {JOURNAL_DAYS} дней и уже удалена.
        </p>
      ) : (
        <ol className="mx-auto grid max-w-3xl gap-2">
          {log.lines.map((line, i) => {
            const day = tashkentDay(line.at);
            const newDay = i === 0 || tashkentDay(log.lines[i - 1].at) !== day;
            return (
              <li key={i} className="contents">
                {newDay && (
                  <p className="my-3 text-center text-xs font-bold uppercase tracking-[0.14em] text-[var(--muted)]">
                    {humanDate(day)}
                  </p>
                )}
                <Bubble line={line} />
              </li>
            );
          })}
        </ol>
      )}
    </>
  );
}

function Bubble({ line }: { line: JournalLine }) {
  const time = tashkentClock(line.at);
  if (line.who === "event" || line.kind === "media" || line.kind === "failed") {
    const tone =
      line.kind === "booking"
        ? "bg-[#e3f4e8] text-[#1e6b3a]"
        : line.kind === "handover" || line.kind === "failed"
          ? "bg-[#fdf0d8] text-[#8a5a00]"
          : "bg-[var(--mist)] text-[var(--muted)]";
    return (
      <div className="flex justify-center">
        <p className={`max-w-[90%] whitespace-pre-wrap break-words rounded-xl px-3 py-1.5 text-center text-xs font-semibold ${tone}`}>
          {line.text} <span className="font-normal opacity-70">· {time}</span>
        </p>
      </div>
    );
  }
  const guest = line.who === "guest";
  return (
    <div className={`flex ${guest ? "justify-start" : "justify-end"}`}>
      <div
        className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-6 ${
          guest
            ? "rounded-bl-md bg-[var(--paper)] text-[var(--ink)] shadow-[0_1px_0_var(--line)] ring-1 ring-[color:var(--line)]"
            : "rounded-br-md bg-[#e8f1fb] text-[var(--ink)]"
        }`}
      >
        <p className="mb-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--muted)]">
          {guest ? "Гость" : "Бот"} · {time}
        </p>
        <p className="whitespace-pre-wrap break-words">{line.text}</p>
      </div>
    </div>
  );
}
