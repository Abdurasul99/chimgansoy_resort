import { GuestJourney } from "./GuestJourney";
import { REELS, REEL_CATEGORIES, RESORT_ACCOUNT, instagramSnapshot, previousSnapshotDate, sumViews, type Reel } from "@/content/partners-instagram";

const compact = new Intl.NumberFormat("ru-RU", { notation: "compact", maximumFractionDigits: 1 });
const full = new Intl.NumberFormat("ru-RU");
/** До 10 000 — точно, выше — округлённо, как показывает Instagram. */
const fmt = (n: number | null) => (n === null ? "—" : n < 10_000 ? full.format(n) : compact.format(n));

const byViews = [...REELS].sort((a, b) => b.views - a.views);
const tracked = byViews.filter((r) => r.viewsNov);
const before = tracked.reduce((sum, r) => sum + (r.viewsNov ?? 0), 0);
const gained = sumViews(tracked) - before;
const authors = new Set(REELS.filter((r) => r.author !== RESORT_ACCOUNT).map((r) => r.author)).size;
const popular = REELS.filter((r) => r.views >= 100_000).length;

const LEADERS = [
  { title: "Ролики авторов", reels: byViews.filter((r) => r.author !== RESORT_ACCOUNT).slice(0, 5) },
  { title: "Ролики курорта", reels: byViews.filter((r) => r.author === RESORT_ACCOUNT).slice(0, 5) },
];

const STEPS = [
  { value: `${REELS.length} ролика`, title: "Публикуем регулярно", text: `С 30 октября по 19 декабря о курорте рассказали и сам курорт, и ${authors} авторов.` },
  { value: `${full.format(instagramSnapshot.nonFollowerViews)}%`, title: "Попадаем в рекомендации", text: "Такую долю просмотров аккаунта дают люди, которые на него не подписаны." },
  { value: `+${compact.format(gained)}`, title: "Ролики работают дольше", text: `Столько просмотров ${tracked.length} роликов добрали с 20 ноября по 22 декабря, уже после публикации.` },
  { value: `${popular} из ${REELS.length}`, title: "Темы становятся заметными", text: "Столько роликов набрали 100 тысяч просмотров и больше." },
];

const WINNERS = [
  { title: "Курорт", text: "Новые гости узнают о месте и выбирают его для поездки." },
  { title: "Автор", text: "Получает яркий сюжет, который охотно смотрят и пересылают." },
  { title: "Бренд", text: "Остаётся в кадре, пока ролик продолжают смотреть." },
];

const link = (r: Reel) => (
  <a className="font-semibold underline [overflow-wrap:anywhere]" href={`https://www.instagram.com/${r.author}/reel/${r.id}/`} target="_blank" rel="noreferrer">@{r.author} ↗</a>
);

function Bar({ value, max }: { value: number; max: number }) {
  return <div aria-hidden="true" className="mt-1 h-1.5 rounded-full bg-[var(--surface)]"><div style={{ width: `${(value / max) * 100}%` }} className="h-full min-w-1 rounded-full bg-[var(--sun)]" /></div>;
}

/** Ролики по категориям, лидеры и рост уже опубликованных роликов. Все суммы считаются из REELS. */
export function ReelsReport() {
  return (
    <>
      <section id="creators" className="mt-12 scroll-mt-32" aria-labelledby="creator-title">
        <h2 id="creator-title" className="font-serif text-3xl font-bold sm:text-4xl">Как регулярный контент становится трендом</h2>
        <p className="mt-3 max-w-3xl leading-7 text-[var(--muted)]">Один ролик даёт всплеск. Постоянная работа с темой даёт поток: новые публикации попадают в рекомендации, а прежние продолжают набирать просмотры.</p>
        <ol className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s) => (
            <li key={s.title} className="rounded-2xl bg-[#1f2a33] p-5 text-white">
              <p className="font-serif text-3xl font-bold text-[var(--sun)]">{s.value}</p>
              <h3 className="mt-2 font-bold text-white">{s.title}</h3>
              <p className="mt-1 text-sm leading-6 text-white/85">{s.text}</p>
            </li>
          ))}
        </ol>

        <div className="mt-6 rounded-2xl border border-[var(--line)] bg-white p-5 sm:p-6">
          <h3 className="font-serif text-2xl font-bold">Просмотры растут и после публикации</h3>
          <p className="mt-1 text-sm leading-6 text-[var(--muted)]">Одни и те же {tracked.length} роликов: {previousSnapshotDate} → {instagramSnapshot.date}. Вместе они выросли с {compact.format(before)} до {compact.format(before + gained)} просмотров, на {Math.round((gained / before) * 100)}%.</p>
          <ul className="mt-4 grid gap-x-8 gap-y-4 md:grid-cols-2">
            {tracked.map((r) => (
              <li key={r.id} className="text-sm">
                <div className="flex flex-wrap justify-between gap-x-3">
                  <span>{link(r)} <span className="text-[var(--muted)]">{r.day}</span></span>
                  <span className="tabular-nums">{compact.format(r.viewsNov ?? 0)} → <b>{compact.format(r.views)}</b> · +{Math.round((r.views / (r.viewsNov ?? r.views) - 1) * 100)}%</span>
                </div>
                <div aria-hidden="true" className="mt-1.5 flex h-2 overflow-hidden rounded-full bg-[var(--surface)]">
                  <div style={{ width: `${((r.viewsNov ?? 0) / r.views) * 100}%` }} className="bg-[var(--line-strong)]" />
                  <div className="flex-1 bg-[var(--sun)]" />
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6 grid gap-3 md:grid-cols-3">
          {WINNERS.map((w) => (
            <div key={w.title} className="rounded-2xl bg-[#e0ebe1] p-5">
              <h3 className="font-serif text-xl font-bold">{w.title}</h3>
              <p className="mt-1 text-sm leading-6">{w.text}</p>
            </div>
          ))}
        </div>
        <GuestJourney />
      </section>

      <section className="mt-12" aria-labelledby="reel-leaders">
        <h2 id="reel-leaders" className="font-serif text-3xl font-bold sm:text-4xl">Ролики-лидеры</h2>
        <p className="mt-2 text-[var(--muted)]">Пять самых просматриваемых роликов у авторов и у аккаунта курорта на {instagramSnapshot.date}.</p>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {LEADERS.map(({ title, reels }) => (
            <div key={title} className="rounded-2xl border border-[var(--line)] bg-white p-5 sm:p-6">
              <h3 className="font-serif text-2xl font-bold">{title}</h3>
              <ol className="mt-3 space-y-4">
                {reels.map((r, i) => (
                  <li key={r.id} className="text-sm">
                    <div className="flex items-baseline justify-between gap-3">
                      <span>{i + 1}. {link(r)}</span>
                      <b className="shrink-0 text-base tabular-nums">{compact.format(r.views)}</b>
                    </div>
                    <p className="text-xs text-[var(--muted)]">{REEL_CATEGORIES.find((c) => c.key === r.category)?.title} · {r.day} · пересылки: {fmt(r.shares)}</p>
                    <Bar value={r.views} max={reels[0].views} />
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-12" aria-labelledby="reel-categories">
        <h2 id="reel-categories" className="font-serif text-3xl font-bold sm:text-4xl">{REELS.length} ролика по темам</h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--muted)]">Публичные счётчики на {instagramSnapshot.date}, с момента публикации каждого ролика. Часть роликов вышла в аккаунтах авторов, поэтому сумму по темам нельзя складывать или сравнивать со статистикой аккаунта курорта за 90 дней.</p>
        <div className="mt-5 space-y-3">
          {REEL_CATEGORIES.map((c, i) => {
            const reels = byViews.filter((r) => r.category === c.key);
            return (
              <details key={c.key} open={i === 0} className="group rounded-2xl border border-[var(--line)] bg-white">
                <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-x-6 gap-y-2 p-5 [&::-webkit-details-marker]:hidden">
                  <span className="max-w-xl">
                    <span className="block font-serif text-2xl font-bold">{c.title}</span>
                    <span className="mt-1 block text-sm leading-6 text-[var(--muted)]">{c.text}</span>
                  </span>
                  <span className="flex items-center gap-5">
                    <span><b className="block font-serif text-2xl">{compact.format(sumViews(reels))}</b><span className="text-xs text-[var(--muted)]">просмотров · роликов: {reels.length}</span></span>
                    <span aria-hidden="true" className="text-xl transition group-open:rotate-180">⌄</span>
                  </span>
                </summary>
                <p className="px-5 pb-2 text-xs text-[var(--muted)] sm:hidden">Прокрутите таблицу вправо →</p>
                <div tabIndex={0} role="region" aria-label={`Ролики: ${c.title}`} className="overflow-x-auto border-t border-[var(--line)]">
                  <table className="w-full min-w-[680px] text-left text-sm">
                    <thead className="bg-[var(--surface)]">
                      <tr>{["Ролик", "Просмотры", "Лайки", "Комментарии", "Репосты", "Пересылки"].map((h) => <th scope="col" key={h} className="p-3">{h}</th>)}</tr>
                    </thead>
                    <tbody>
                      {reels.map((r) => (
                        <tr key={r.id} className="border-t border-[var(--line)] tabular-nums">
                          <th scope="row" className="p-3 font-normal">{link(r)}<span className="block text-xs text-[var(--muted)]">{r.day}</span></th>
                          <td className="p-3">{compact.format(r.views)}<Bar value={r.views} max={reels[0].views} /></td>
                          {[r.likes, r.comments, r.reposts, r.shares].map((v, k) => <td key={k} className="whitespace-nowrap p-3">{fmt(v)}</td>)}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            );
          })}
        </div>
      </section>
    </>
  );
}
