"use client";

import { Children, useCallback, useEffect, useRef, useState, type ReactNode } from "react";

/** Шаг ленты: ширина карточки вместе с промежутком. */
const pitch = (el: HTMLDivElement) =>
  el.children[1] ? el.children[1].getBoundingClientRect().left - el.children[0].getBoundingClientRect().left : el.clientWidth;

/**
 * Лента карточек с целыми кадрами: 1 на телефоне, 2 на планшете, 3 на компьютере.
 * Стрелки по бокам листают на экран, вкладки (tabs) прокручивают к нужной карточке.
 */
export function CardRail({ label, tabs, children }: { label: string; tabs?: { label: string; index: number }[]; children: ReactNode }) {
  const rail = useRef<HTMLDivElement>(null);
  const count = Children.count(children);
  const [view, setView] = useState({ from: 0, shown: 0, first: true, last: false });

  const update = useCallback(() => {
    const el = rail.current;
    if (!el) return;
    setView({
      from: Math.round(el.scrollLeft / pitch(el)),
      shown: Math.max(1, Math.round(el.clientWidth / pitch(el))),
      first: el.scrollLeft < 2,
      last: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2,
    });
  }, []);

  // Сколько карточек видно, зависит от ширины экрана — считаем после загрузки и при её изменении.
  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [update]);

  function scrollTo(left: number) {
    rail.current?.scrollTo({ left, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }
  const page = (dir: 1 | -1) => rail.current && scrollTo(rail.current.scrollLeft + dir * (rail.current.clientWidth + 12));

  const active = tabs ? tabs.reduce((found, tab, i) => (view.from >= tab.index ? i : found), 0) : -1;
  const arrow = "grid size-10 place-items-center rounded-full border border-[var(--line)] bg-white transition hover:border-[var(--sun)] disabled:opacity-40";

  return (
    <div>
      {tabs && (
        <div className="mb-5 flex flex-wrap gap-2" role="group" aria-label="Время дня">
          {tabs.map((tab, i) => (
            <button
              key={tab.label}
              type="button"
              aria-pressed={i === active}
              onClick={() => rail.current && scrollTo(tab.index * pitch(rail.current))}
              className={`min-h-11 rounded-full border px-5 py-2 text-sm font-semibold transition ${i === active ? "border-[var(--sun)] bg-[var(--sun)] text-[var(--on-accent)]" : "border-[var(--line)] bg-white hover:border-[var(--sun)]"}`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 sm:gap-3">
        <button type="button" aria-label={`${label}: назад`} disabled={view.first} onClick={() => page(-1)} className={arrow}>←</button>
        <div ref={rail} onScroll={update} tabIndex={0} role="region" aria-label={label} className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {Children.map(children, (child) => (
            <div className="w-full shrink-0 snap-start sm:w-[calc((100%_-_0.75rem)/2)] lg:w-[calc((100%_-_1.5rem)/3)]">{child}</div>
          ))}
        </div>
        <button type="button" aria-label={`${label}: вперёд`} disabled={view.last} onClick={() => page(1)} className={arrow}>→</button>
      </div>
      <p className="mt-3 text-center text-xs text-[var(--muted)]" aria-hidden="true">{view.shown > 1 ? `${view.from + 1}–${Math.min(view.from + view.shown, count)}` : view.from + 1} из {count}</p>
    </div>
  );
}
