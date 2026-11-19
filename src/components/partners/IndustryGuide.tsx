"use client";

import { mapPoints } from "@/content/partners-map";
import { INDUSTRIES, industryByKey, rateForPoint, type RateId } from "@/content/partners-offer";
import { useOffer } from "./OfferState";

/**
 * Направляющая подборка над картой: партнёр выбирает отрасль и сразу видит,
 * какие точки ему подходят и что именно бренд его отрасли там делает.
 * Кнопка внизу отмечает ставки этих точек в «Форматах и ценах».
 */
export function IndustryGuide() {
  const { industry, setIndustry, setOpenPoint, addMany } = useOffer();
  const ind = industryByKey(industry);

  const pickRates = () => {
    if (!ind) return;
    const ids = [...new Set(ind.picks.map((p) => rateForPoint(p.point)?.id).filter(Boolean))] as RateId[];
    addMany(ids);
    document.getElementById("rates")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="mb-8">
      <p className="text-sm font-semibold text-[var(--muted)]">Выберите отрасль, чтобы увидеть подходящие локации и моменты, когда гость встречает бренд:</p>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Отрасль">
        <button
          type="button"
          aria-pressed={!ind}
          onClick={() => setIndustry(null)}
          className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${!ind ? "border-[var(--sun)] bg-[var(--sun)] text-[var(--on-accent)]" : "border-[var(--line)] bg-white hover:border-[var(--sun)]"}`}
        >
          Без отрасли
        </button>
        {INDUSTRIES.map((i) => (
          <button
            key={i.key}
            type="button"
            aria-pressed={industry === i.key}
            onClick={() => setIndustry(i.key)}
            className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${industry === i.key ? "border-[var(--sun)] bg-[var(--sun)] text-[var(--on-accent)]" : "border-[var(--line)] bg-white hover:border-[var(--sun)]"}`}
          >
            {i.title}
          </button>
        ))}
      </div>

      {ind && (
        <div key={ind.key} className="cd-guide mt-5 rounded-3xl border border-[var(--line)] bg-white p-5 shadow-[var(--shadow-card)] sm:p-7">
          <style>{`.cd-guide { animation: cd-fade .35s ease both } @keyframes cd-fade { from { opacity: 0; transform: translateY(8px) } to { opacity: 1; transform: none } } @media (prefers-reduced-motion: reduce) { .cd-guide { animation: none } }`}</style>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-serif text-3xl font-bold">{ind.title}</h3>
            <span className="text-sm text-[var(--muted)]">{ind.picks.length} точки на карте выделены · остальной маршрут открыт</span>
          </div>
          <p className="mt-2 max-w-3xl text-[15px] leading-7 text-[var(--ink)]/80">{ind.route}</p>
          <ol className="mt-5 grid gap-3 sm:grid-cols-2">
            {ind.picks.map((p, n) => {
              const pt = mapPoints.find((m) => m.id === p.point);
              return (
                <li key={p.point}>
                  <button
                    type="button"
                    onClick={() => setOpenPoint(p.point)}
                    className="group flex h-full w-full gap-3 rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-4 text-left transition hover:-translate-y-0.5 hover:border-[var(--sun)]"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--sun)] font-bold text-[var(--on-accent)]">{n + 1}</span>
                    <span>
                      <span className="block font-bold">
                        {pt?.name}
                        {pt?.subtitle && pt.name === "Парковка" ? ` ${pt.subtitle}` : ""}
                      </span>
                      <span className="mt-1 block text-sm leading-6 text-[var(--ink)]/75">{p.idea}</span>
                      <span className="mt-1 block text-xs font-semibold text-[var(--sun-dark)] group-hover:underline">Фото и ставка →</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
          <button type="button" onClick={pickRates} className="mt-5 rounded-full bg-[var(--ink)] px-6 py-3 text-sm font-bold text-white transition hover:bg-[var(--sun-dark)]">
            Посмотреть ставки этих точек ↓
          </button>
        </div>
      )}
    </div>
  );
}
