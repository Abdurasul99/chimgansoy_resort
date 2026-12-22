"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { EVENT_STOPS, STOP_KINDS } from "@/content/partners-events";
import { mapPoints } from "@/content/partners-map";
import { trackEvent } from "@/lib/analytics";
import { EventArt } from "./EventArt";

/**
 * Карта мероприятия: тот же план курорта и те же точки, что в зонах размещения,
 * в вечерних цветах (plan-night.webp сделан из plan.webp, размеры совпадают).
 * Независима от выбора зон: показывает путь гостя по остановкам, без ставок.
 * Анимации — как на карте размещения.
 */
const POINTS = Object.fromEntries(mapPoints.map((p) => [p.id, p]));

export function EventMap() {
  const [active, setActive] = useState(0);
  const [seen, setSeen] = useState(true);
  const wrap = useRef<HTMLDivElement>(null);
  const stop = EVENT_STOPS[active];
  const count = EVENT_STOPS.length;

  useEffect(() => {
    const el = wrap.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSeen(false);
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setSeen(true), io.disconnect()), { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  function open(i: number) {
    setActive(i);
    trackEvent("partner_event_stop", { stop: EVENT_STOPS[i].key });
  }

  return (
    <div>
      <style>{`
        .cd-emap .cd-pt { cursor: pointer; outline: none; }
        .cd-emap .cd-pin { transform-box: fill-box; transform-origin: center; transition: transform .25s ease; }
        .cd-emap.is-seen .cd-pin { animation: cde-drop .55s cubic-bezier(.2,.9,.3,1.25) both; }
        .cd-emap:not(.is-seen) .cd-pin { opacity: 0; }
        .cd-emap .cd-pt:hover .cd-pin, .cd-emap .cd-pt:focus-visible .cd-pin { transform: scale(1.2); }
        .cd-emap .cd-ring, .cd-emap .cd-halo, .cd-emap .cd-ripple { transform-box: fill-box; transform-origin: center; }
        .cd-emap .cd-ring { animation: cde-pulse 2.8s ease-out infinite; }
        .cd-emap .cd-halo { opacity: 0; transition: opacity .35s; }
        .cd-emap .cd-pt.is-on .cd-halo { opacity: .45; animation: cde-breathe 2.2s ease-in-out infinite; }
        .cd-emap .cd-hl { fill: transparent; stroke: transparent; stroke-width: 2.5; transition: fill .2s, stroke .2s; }
        .cd-emap .cd-pt:hover .cd-hl, .cd-emap .cd-pt:focus-visible .cd-hl, .cd-emap .cd-pt.is-on .cd-hl { fill: rgba(255,185,56,.12); stroke: rgba(255,185,56,.9); }
        .cd-emap .cd-ripple { animation: cde-ripple 3.2s ease-out infinite; }
        .cd-emap .cd-road { stroke-dasharray: 4 16; animation: cde-road 1.4s linear infinite; }
        @keyframes cde-drop { 0% { transform: translateY(-18px) scale(.4); opacity: 0 } 100% { transform: none; opacity: 1 } }
        @keyframes cde-pulse { 0% { transform: scale(.7); opacity: .9 } 100% { transform: scale(2.2); opacity: 0 } }
        @keyframes cde-breathe { 0%,100% { transform: scale(1) } 50% { transform: scale(1.18) } }
        @keyframes cde-ripple { 0% { transform: scale(.7); opacity: .7 } 100% { transform: scale(1.5); opacity: 0 } }
        @keyframes cde-road { to { stroke-dashoffset: -20 } }
        @media (prefers-reduced-motion: reduce) {
          .cd-emap .cd-pin, .cd-emap .cd-ring, .cd-emap .cd-halo, .cd-emap .cd-ripple, .cd-emap .cd-road { animation: none !important; }
          .cd-emap:not(.is-seen) .cd-pin { opacity: 1; }
        }
      `}</style>

      <ul className="mb-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/85">
        {Object.values(STOP_KINDS).map((k) => (
          <li key={k.label} className="flex items-center gap-2"><span className="size-3 rounded-full" style={{ background: k.color }} />{k.label}</li>
        ))}
      </ul>

      <div ref={wrap} className={`cd-emap ${seen ? "is-seen" : ""} overflow-hidden rounded-2xl border border-white/15 bg-[#16252e]`}>
        <svg viewBox="0 0 1672 941" className="block h-auto w-full" role="group" aria-label="План курорта с остановками гостя мероприятия">
          <image href="/images/partners/map/plan-night.webp" x="0" y="0" width="1672" height="941" />
          <path className="cd-road" d="M1162 846L1146 800L1035 290L1023 255L1012 205" fill="none" stroke="#7fd1c7" strokeWidth="7" strokeLinecap="round" />
          <ellipse className="cd-ripple" cx="1212" cy="565" rx="40" ry="28" fill="none" stroke="#fff" strokeWidth="3" />
          <ellipse className="cd-ripple" cx="1212" cy="565" rx="40" ry="28" fill="none" stroke="#fff" strokeWidth="2" style={{ animationDelay: "1.6s" }} />
          {EVENT_STOPS.map((s, i) => {
            const c = STOP_KINDS[s.kind].color;
            return (
              <g
                key={s.key}
                className={`cd-pt ${i === active ? "is-on" : ""}`}
                role="button"
                tabIndex={0}
                aria-pressed={i === active}
                aria-label={`${i + 1}. ${s.title}`}
                onClick={() => open(i)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    open(i);
                  }
                }}
              >
                {s.points.map((id) => {
                  const p = POINTS[id];
                  return (
                    <g key={id}>
                      <rect className="cd-hl" x={p.hit.x - 8} y={p.hit.y - 6} width={p.hit.w + 16} height={p.hit.h + 12} rx="12" />
                      <circle cx={p.x} cy={p.y} r="46" fill="transparent" />
                      <g className="cd-pin" style={{ animationDelay: `${i * 70}ms` }}>
                        <circle className="cd-halo" cx={p.x} cy={p.y} r="36" fill={c} />
                        <circle className="cd-ring" cx={p.x} cy={p.y} r="22" fill="none" stroke={c} strokeWidth="3" style={{ animationDelay: `${(i % 5) * 0.45}s` }} />
                        <circle cx={p.x} cy={p.y} r="21" fill={c} stroke="#16252e" strokeWidth="4" />
                        <text x={p.x} y={p.y + 8} textAnchor="middle" fontSize="23" fontWeight="800" fill="#16252e">{i + 1}</text>
                      </g>
                    </g>
                  );
                })}
              </g>
            );
          })}
        </svg>
      </div>

      <div className="mt-4 grid overflow-hidden rounded-2xl bg-[#fbf7ee] text-[#1f2a33] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]" aria-live="polite">
        <div className="relative min-h-56 md:min-h-80">
          {stop.photo
            ? <Image src={stop.photo.src} alt={stop.photo.alt} fill sizes="(max-width: 1024px) 100vw, 40vw" className="object-cover" />
            : stop.art && <EventArt scene={stop.art} className="absolute inset-0 h-full" />}
        </div>
        <div className="p-5 sm:p-8">
          <p className="text-sm font-semibold text-[#5b666d]">Шаг {active + 1} из {count} · {STOP_KINDS[stop.kind].label}</p>
          <h3 className="mt-1 font-serif text-3xl font-bold leading-tight sm:text-4xl">{stop.title}</h3>
          <dl className="mt-4 space-y-3 leading-7 lg:min-h-64">
            {[["Для гостя", stop.guest], ["Для организатора", stop.host], ["Для спонсора", stop.brand]].map(([k, v]) => (
              <div key={k}><dt className="font-bold">{k}</dt><dd>{v}</dd></div>
            ))}
          </dl>
          <div className="mt-5 flex gap-3">
            <button type="button" onClick={() => open((active - 1 + count) % count)} className="min-h-11 rounded-full border border-[#1f2a33]/40 px-5 py-2 font-bold transition hover:border-[#1f2a33]">← Назад</button>
            <button type="button" onClick={() => open((active + 1) % count)} className="min-h-11 rounded-full bg-[var(--sun)] px-5 py-2 font-bold text-[var(--on-accent)] transition hover:bg-[var(--sun-dark)] hover:text-white">Следующий шаг →</button>
          </div>
        </div>
      </div>

      <ol className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {EVENT_STOPS.map((s, i) => (
          <li key={s.key}>
            <button type="button" aria-pressed={i === active} onClick={() => open(i)} className={`flex h-full min-h-11 w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left text-sm font-semibold transition ${i === active ? "border-[var(--sun)] bg-white/15" : "border-white/20 hover:border-white/60"}`}>
              <span className="grid size-7 shrink-0 place-items-center rounded-full text-[#16252e]" style={{ background: STOP_KINDS[s.kind].color }}>{i + 1}</span>
              {s.title}
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
