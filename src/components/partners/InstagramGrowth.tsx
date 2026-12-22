import { GROWTH_OUTLOOK, instagramGrowth, instagramSnapshot, previousSnapshotDate, WINDOWS } from "@/content/partners-instagram";

const number = new Intl.NumberFormat("ru-RU");

/** Выделенный блок: рост между двумя снимками Insights и ожидания. compact — для лендинга. */
export function InstagramGrowth({ compact = false }: { compact?: boolean }) {
  const metrics = compact ? instagramGrowth.slice(0, 3) : instagramGrowth;
  const views = instagramGrowth[0];
  return (
    <section aria-labelledby="growth-title" className="rounded-3xl border-2 border-[var(--sun)] bg-[var(--sun)]/12 p-6 sm:p-8">
      <p className="text-sm font-semibold">Instagram · {previousSnapshotDate} → {instagramSnapshot.date}</p>
      <h2 id="growth-title" className="mt-2 font-serif text-3xl font-bold sm:text-4xl">{GROWTH_OUTLOOK.title}</h2>
      <dl className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {metrics.map(({ label, before, now, pct }) => (
          <div key={label} className="rounded-2xl bg-white p-5">
            <dt className="text-sm font-semibold">{label}</dt>
            <dd className="mt-1 font-serif text-4xl font-bold">+{pct}%</dd>
            <dd className="mt-3 space-y-2 text-sm tabular-nums">
              {[["На 20 ноября", before, "var(--line-strong)"], ["На 22 декабря", now, "var(--sun)"]].map(([date, value, color]) => (
                <div key={date}>
                  <div className="flex justify-between gap-2"><span>{date}</span><b>{number.format(Number(value))}</b></div>
                  <div aria-hidden="true" className="mt-1 h-2 rounded-full bg-[var(--surface)]">
                    <div className="h-full rounded-full" style={{ width: `${(Number(value) / now) * 100}%`, background: String(color) }} />
                  </div>
                </div>
              ))}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-6 max-w-3xl text-base font-semibold leading-7">{GROWTH_OUTLOOK.text}</p>
      <details className="mt-4 max-w-3xl text-sm leading-6" open={!compact}>
        <summary className="cursor-pointer font-semibold">Как мы сравниваем периоды</summary>
        <p className="mt-2">Instagram показывает данные за последние 90 дней без текущей даты. Каждый день это окно сдвигается.</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>На 20 ноября окно охватывало {WINDOWS.before}.</li>
          <li>На 22 декабря — {WINDOWS.now}.</li>
          <li>{WINDOWS.commonDays} дней у них общие: {WINDOWS.common}.</li>
        </ul>
        <p className="mt-2">Поэтому рост дают {WINDOWS.shiftDays} новых дня. За новый отрезок ({WINDOWS.added}) контент набрал на {number.format(views.now - views.before)} просмотров больше, чем за выбывший ({WINDOWS.left}). В среднем за день окна — {number.format(Math.round(views.now / 90))} просмотров против {number.format(Math.round(views.before / 90))}.</p>
      </details>
    </section>
  );
}
