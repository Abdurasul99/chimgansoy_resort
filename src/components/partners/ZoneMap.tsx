"use client";

import { useEffect, useRef, useState } from "react";
import { mapPoints, type MapPoint, type MapSeason } from "@/content/partners-map";
import { industryByKey } from "@/content/partners-offer";
import { useOffer } from "./OfferState";

/**
 * Карта размещения — общеознакомительная: план курорта владельца (plan.webp),
 * 13 точек, фильтр сезона. Выбранная отрасль (OfferState) подсвечивает свои
 * точки. Клик по точке открывает карточку (PointDialog).
 */

const GOLD = "#d98a14";
const SKY = "#2d8fbf";
const ICE = "#6aa9c9";
export const seasonColor: Record<MapSeason, string> = { all: GOLD, summer: SKY, winter: ICE };
export const seasonLabel: Record<MapSeason, string> = { all: "Круглый год", summer: "Тёплый сезон", winter: "Зимний сезон" };

type Filter = "all" | "summer" | "winter";

export function ZoneMap() {
  const { industry, setOpenPoint } = useOffer();
  const [filter, setFilter] = useState<Filter>("all");
  const [seen, setSeen] = useState(true);
  const wrap = useRef<HTMLDivElement>(null);

  // Точки «появляются», когда карта доходит до экрана; если она уже на экране — сразу.
  useEffect(() => {
    const el = wrap.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    setSeen(false);
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setSeen(true), io.disconnect()), { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const ind = industryByKey(industry);
  const picks = ind ? ind.picks.map((p) => p.point) : [];
  const isPick = (p: MapPoint) => picks.includes(p.id);
  const dimmed = (p: MapPoint) => filter !== "all" && p.season !== filter && p.season !== "all";
  const visible = mapPoints.filter((p) => !dimmed(p));

  return (
    <div>
      <style>{`
        .cd-map .cd-pt { cursor: pointer; outline: none; }
        .cd-map .cd-pin { transform-box: fill-box; transform-origin: center; transition: transform .25s ease, opacity .3s ease; }
        .cd-map.is-seen .cd-pin { animation: cd-drop .55s cubic-bezier(.2,.9,.3,1.25) both; }
        .cd-map:not(.is-seen) .cd-pin { opacity: 0; }
        .cd-map .cd-pt:hover .cd-pin, .cd-map .cd-pt:focus-visible .cd-pin { transform: scale(1.35); }
        .cd-map .cd-ring { transform-box: fill-box; transform-origin: center; animation: cd-pulse 2.8s ease-out infinite; }
        .cd-map .cd-halo { transform-box: fill-box; transform-origin: center; opacity: 0; transition: opacity .35s; }
        .cd-map .cd-pt.is-pick .cd-halo { opacity: 1; animation: cd-breathe 2.2s ease-in-out infinite; }
        .cd-map .cd-pt.is-pick .cd-dot { stroke: #1f2a33; }
        .cd-map .cd-hl { fill: rgba(244,165,42,0); stroke: rgba(217,138,20,0); stroke-width: 2.5; transition: fill .2s, stroke .2s; }
        .cd-map .cd-pt:hover .cd-hl, .cd-map .cd-pt:focus-visible .cd-hl, .cd-map .cd-pt.is-pick .cd-hl { fill: rgba(244,165,42,.14); stroke: rgba(217,138,20,.85); }
        .cd-map .cd-veil { fill: #f6f0e4; opacity: 0; pointer-events: none; transition: opacity .3s; }
        .cd-map .cd-pt.is-dim .cd-veil { opacity: .78; }
        .cd-map .cd-pt.is-dim .cd-pin { opacity: .25; }
        .cd-map .cd-ripple { transform-box: fill-box; transform-origin: center; animation: cd-ripple 3.2s ease-out infinite; }
        @keyframes cd-drop { 0% { transform: translateY(-18px) scale(.4); opacity: 0 } 100% { transform: none; opacity: 1 } }
        @keyframes cd-pulse { 0% { transform: scale(.5); opacity: .9 } 100% { transform: scale(2.6); opacity: 0 } }
        @keyframes cd-breathe { 0%,100% { transform: scale(1); } 50% { transform: scale(1.18); } }
        @keyframes cd-ripple { 0% { transform: scale(.7); opacity: .7 } 100% { transform: scale(1.5); opacity: 0 } }
        @media (prefers-reduced-motion: reduce) {
          .cd-map .cd-pin, .cd-map .cd-ring, .cd-map .cd-halo, .cd-map .cd-ripple { animation: none !important; }
          .cd-map:not(.is-seen) .cd-pin { opacity: 1; }
        }
      `}</style>

      <div className="mb-4 flex flex-wrap items-center gap-2" role="group" aria-label="Сезон">
        {(
          [
            ["all", "Все точки"],
            ["summer", "Тёплый сезон"],
            ["winter", "Зима"],
          ] as [Filter, string][]
        ).map(([k, l]) => (
          <button
            key={k}
            type="button"
            aria-pressed={filter === k}
            onClick={() => setFilter(k)}
            className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${
              filter === k ? "border-[var(--ink)] bg-[var(--ink)] text-white" : "border-[var(--line)] bg-white text-[var(--ink)] hover:border-[var(--sun)]"
            }`}
          >
            {l}
          </button>
        ))}
      </div>

      <div ref={wrap} className={`cd-map ${seen ? "is-seen" : ""} overflow-hidden rounded-3xl border border-[var(--line)] bg-[#f6f0e4] shadow-[var(--shadow-card)]`}>
        <svg viewBox="0 0 1672 941" className="block h-auto w-full" role="group" aria-label="План курорта CHIMGAN DARBAZA с точками размещения">
          <image href="/images/partners/map/plan.webp" x="0" y="0" width="1672" height="941" preserveAspectRatio="xMidYMid meet" />
          <ellipse className="cd-ripple" cx="1212" cy="565" rx="40" ry="28" fill="none" stroke="#fff" strokeWidth="3" />
          <ellipse className="cd-ripple" cx="1212" cy="565" rx="40" ry="28" fill="none" stroke="#fff" strokeWidth="2" style={{ animationDelay: "1.6s" }} />

          {mapPoints.map((p, i) => {
            const c = seasonColor[p.season];
            return (
              <g
                key={p.id}
                className={`cd-pt ${dimmed(p) ? "is-dim" : ""} ${isPick(p) ? "is-pick" : ""}`}
                role="button"
                tabIndex={0}
                aria-label={`${p.name}${p.subtitle ? `, ${p.subtitle}` : ""}. Открыть карточку`}
                onClick={() => setOpenPoint(p.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setOpenPoint(p.id);
                  }
                }}
              >
                <rect className="cd-hl" x={p.hit.x - 8} y={p.hit.y - 6} width={p.hit.w + 16} height={p.hit.h + 12} rx="12" />
                <rect className="cd-veil" x={p.hit.x - 8} y={p.hit.y - 6} width={p.hit.w + 16} height={p.hit.h + 12} rx="12" />
                {/* Зона касания ~44 px на телефоне. */}
                <circle cx={p.x} cy={p.y} r="52" fill="transparent" />
                <g className="cd-pin" style={{ animationDelay: `${i * 70}ms` }}>
                  <circle className="cd-halo" cx={p.x} cy={p.y} r="24" fill="rgba(244,165,42,.35)" />
                  <circle className="cd-ring" cx={p.x} cy={p.y} r="11" fill="none" stroke={c} strokeWidth="3" style={{ animationDelay: `${(i % 5) * 0.45}s` }} />
                  <circle className="cd-dot" cx={p.x} cy={p.y} r="9" fill={c} stroke="#fff" strokeWidth="3" />
                </g>
              </g>
            );
          })}
        </svg>
      </div>

      <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-[var(--muted)]">
        {(["all", "summer", "winter"] as MapSeason[]).map((s) => (
          <li key={s} className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full" style={{ background: seasonColor[s] }} />
            {seasonLabel[s]}
          </li>
        ))}
        {ind && (
          <li className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full border-2 border-[var(--ink)] bg-[var(--sun)]" />
            Подходит отрасли «{ind.title}»
          </li>
        )}
      </ul>

      {/* Список точек — тот же вход без карты: телефон, клавиатура, скринридер. */}
      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {visible.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setOpenPoint(p.id)}
            className={`rounded-2xl border px-3 py-2.5 text-left text-sm transition hover:-translate-y-0.5 hover:border-[var(--sun)] ${
              isPick(p) ? "border-[var(--sun)] bg-[var(--sun)]/12" : "border-[var(--line)] bg-white"
            }`}
          >
            <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.1em]" style={{ color: seasonColor[p.season] }}>
              <span className="h-2 w-2 rounded-full" style={{ background: seasonColor[p.season] }} />
              {seasonLabel[p.season]}
            </span>
            {isPick(p) && <span className="mt-1 inline-block rounded-full bg-[var(--sun)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--on-accent)]">Подходит</span>}
            <span className="mt-0.5 block font-semibold leading-snug text-[var(--ink)]">{p.name}</span>
            {p.subtitle && <span className="block text-xs text-[var(--muted)]">{p.subtitle}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}
