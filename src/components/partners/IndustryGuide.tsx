"use client";

import { mapPoints } from "@/content/partners-map";
import { INDUSTRIES, industryByKey } from "@/content/partners-offer";
import { INDUSTRY_SCENES } from "@/content/partners-industry-scenes";
import { useOffer } from "./OfferState";

/**
 * Направляющая подборка над картой: партнёр выбирает отрасль и сразу видит,
 * какие точки ему подходят и что именно бренд его отрасли там делает.
 * Кнопка внизу ведёт к ставкам. Выбор площадок остаётся за партнёром.
 */
export function IndustryGuide() {
  const { industry, setIndustry, setOpenPoint } = useOffer();
  const ind = industryByKey(industry);
  const priority = new Set(ind?.picks.map((pick) => pick.point));
  const points = [...mapPoints.filter((point) => priority.has(point.id)), ...mapPoints.filter((point) => !priority.has(point.id))];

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
        <div key={ind.key} className="cd-guide mt-5 rounded-3xl border border-[var(--line)] bg-[#1f2a33] p-5 text-white shadow-[var(--shadow-card)] sm:p-7">
          <style>{`.cd-guide { animation: cd-fade .35s ease both } @keyframes cd-fade { from { opacity: 0; transform: translateY(8px) } to { opacity: 1; transform: none } } @media (prefers-reduced-motion: reduce) { .cd-guide { animation: none } }`}</style>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-serif text-3xl font-bold">{ind.title}</h3>
            <span className="rounded-full border border-white/25 px-3 py-1 text-sm font-semibold text-white/90">{points.length} локаций для отрасли</span>
          </div>
          <p className="mt-2 max-w-3xl text-[15px] leading-7 text-white/85">{ind.route} На карте выделены приоритетные точки, ниже собраны сценарии для всех локаций.</p>
          <ol className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {points.map((pt) => {
              return (
                <li key={pt.id}>
                  <button
                    type="button"
                    onClick={() => setOpenPoint(pt.id)}
                    className="group flex h-full w-full gap-3 rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-4 text-left text-[#1f2a33] transition hover:border-[var(--sun)] motion-safe:hover:-translate-y-0.5"
                  >
                    <span>
                      <span className="block font-bold">
                        {pt.name}
                        {pt.subtitle && pt.name === "Парковка" ? ` ${pt.subtitle}` : ""}
                      </span>
                      {priority.has(pt.id) && <span className="mt-1 block text-xs font-semibold text-[var(--sun-dark)]">Приоритетная точка</span>}
                      <span className="mt-1 block text-sm leading-6 text-[#1f2a33]/85">{INDUSTRY_SCENES[pt.id]?.[ind.key]}</span>
                      <span className="mt-1 block text-xs font-semibold text-[var(--sun-dark)] group-hover:underline">Фото и ставка →</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
          <a href="#formats" className="mt-5 inline-flex rounded-full bg-[var(--sun)] px-6 py-3 text-sm font-bold text-[var(--on-accent)] transition hover:bg-[var(--sun-dark)] hover:text-white">
            Посмотреть форматы и ставки ↓
          </a>
        </div>
      )}
    </div>
  );
}
