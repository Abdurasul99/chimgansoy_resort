"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { PACKAGES } from "@/lib/partners/economics";
import { fmtMln } from "@/lib/partners/format";
import { INDUSTRY_PICKS, mapLegend, mapPoints, type IndustryKey, type MapPoint, type MapSeason } from "@/content/partners-map";
import { SHOW_PRICING } from "@/content/partners-b2b";
import { trackEvent } from "@/lib/analytics";
import { useWorkbench } from "./Workbench";

/**
 * Карта носителей по реальному плану курорта. Каждая точка — кнопка: клик,
 * Enter или пробел открывают паспорт с галереей ракурсов, описанием,
 * форматами и условиями. Данные — src/content/partners-map.ts.
 */

const GOLD = "#d98a14";
const SKY = "#2d8fbf";
const ICE = "#6aa9c9";

const seasonColor: Record<MapSeason, string> = { all: GOLD, summer: SKY, winter: ICE };
const seasonLabel: Record<MapSeason, string> = { all: "Всесезонная", summer: "Тёплый сезон", winter: "Зимний сезон" };

function priceLine(p: MapPoint): string {
  if (!SHOW_PRICING) {
    if (p.pkg === "title") return "Титульный пакет · эксклюзив";
    if (p.pkg) return `Отдельный пакет · ${PACKAGES[p.pkg].windowLabel}`;
    return "Условия по запросу";
  }
  if (!p.pkg) return "Условия по запросу";
  const pk = PACKAGES[p.pkg];
  if (typeof pk.price !== "number") return "Условия по запросу";
  if (p.pkg === "title") return `Титульный пакет · эксклюзив · ${fmtMln(pk.price)} / год`;
  return `${fmtMln(pk.price)} / ${pk.period}`;
}

type Filter = "all" | "summer" | "winter";

export function ZoneMap() {
  const { state, setPackage } = useWorkbench();
  const [openId, setOpenId] = useState<string | null>(null);
  const [photo, setPhoto] = useState(0);
  const [filter, setFilter] = useState<Filter>("all");
  // Карта видна по умолчанию; прячем для плавного появления только если она ещё ниже экрана.
  const [seen, setSeen] = useState(true);
  const dialog = useRef<HTMLDialogElement>(null);
  const wrap = useRef<HTMLDivElement>(null);

  const open = useMemo(() => mapPoints.find((p) => p.id === openId) ?? null, [openId]);

  // Плавное появление карты при прокрутке до неё.
  useEffect(() => {
    const el = wrap.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    if (el.getBoundingClientRect().top < window.innerHeight) return; // уже на экране
    setSeen(false);
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setSeen(true), io.disconnect()), { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
    if (open) d.scrollTop = 0;
  }, [open]);

  const openPoint = (id: string) => {
    setOpenId(id);
    setPhoto(0);
    trackEvent("partner_zone_open", { zone: id });
  };
  const dimmed = (p: MapPoint) => filter !== "all" && p.season !== filter && p.season !== "all";
  // Фильтр сезона действует везде одинаково: план (приглушает), список и стрелки в паспорте.
  const visible = mapPoints.filter((p) => !dimmed(p));

  const step = (dir: 1 | -1) => {
    const list = open && visible.includes(open) ? visible : mapPoints;
    const idx = open ? list.indexOf(open) : -1;
    openPoint(list[(idx + dir + list.length) % list.length].id);
  };

  // Подборка по отрасли: /partners/detail?industry=bank — точки выделяются на плане и в списке.
  const [industry, setIndustry] = useState<IndustryKey | null>(null);
  useEffect(() => {
    const k = new URLSearchParams(window.location.search).get("industry");
    // Адрес доступен только в браузере; читаем один раз после гидратации, чтобы не было расхождения с серверной разметкой.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (k && k in INDUSTRY_PICKS) setIndustry(k as IndustryKey);
  }, []);
  const picks = industry ? INDUSTRY_PICKS[industry].points : [];
  const isPick = (p: MapPoint) => picks.includes(p.id);

  return (
    <div>
      <style>{`
        .cd-map svg { transition: opacity .8s ease, transform .8s ease; }
        .cd-map:not(.is-seen) svg { opacity: 0; transform: translateY(12px); }
        .cd-map .cd-pt { cursor: pointer; outline: none; }
        .cd-map .cd-pt .cd-dot { transition: r .2s; }
        .cd-map .cd-pt:hover .cd-dot, .cd-map .cd-pt:focus-visible .cd-dot { r: 12; }
        .cd-map .cd-hl { fill: rgba(244,165,42,0); stroke: rgba(217,138,20,0); stroke-width: 2.5; transition: fill .2s, stroke .2s; }
        .cd-map .cd-pt:hover .cd-hl, .cd-map .cd-pt:focus-visible .cd-hl { fill: rgba(244,165,42,.14); stroke: rgba(217,138,20,.85); }
        .cd-map .cd-pt.is-selected .cd-dot { r: 10; stroke: #1f2a33; stroke-width: 2.5; }
        .cd-map .cd-veil { fill: #f6f0e4; opacity: 0; pointer-events: none; transition: opacity .3s; }
        .cd-map .cd-pt.is-dim .cd-veil { opacity: .78; }
        .cd-map .cd-pt.is-dim .cd-dot, .cd-map .cd-pt.is-dim .cd-ring { opacity: .25; }
        .cd-map .cd-ring { transform-box: fill-box; transform-origin: center; animation: cd-pulse 2.6s ease-out infinite; }
        .cd-map .cd-ripple { transform-box: fill-box; transform-origin: center; animation: cd-ripple 3.2s ease-out infinite; }
        .cd-map .cd-wave { animation: cd-wave 3s ease-in-out infinite alternate; }
        .cd-map .cd-ridge { animation: cd-drift 24s ease-in-out infinite alternate; }
        @keyframes cd-pulse { 0% { transform: scale(.5); opacity: .9 } 100% { transform: scale(2.6); opacity: 0 } }
        @keyframes cd-ripple { 0% { transform: scale(.7); opacity: .7 } 100% { transform: scale(1.5); opacity: 0 } }
        @keyframes cd-flow { to { stroke-dashoffset: -16; } }
        @keyframes cd-wave { from { transform: translateX(-6px); } to { transform: translateX(6px); } }
        @keyframes cd-drift { from { transform: translateX(-10px); } to { transform: translateX(10px); } }
        @media (prefers-reduced-motion: reduce) {
          .cd-map .cd-lead, .cd-map .cd-ring, .cd-map .cd-ripple, .cd-map .cd-wave, .cd-map .cd-ridge { animation: none; }
          .cd-map .cd-mover { display: none; }
          .cd-map svg { transition: none; }
        }
        .cd-dialog { width: min(1040px, calc(100vw - 1.5rem)); max-height: min(90vh, 900px); }
        @media (min-width: 1024px) {
          .cd-dialog { max-height: min(88vh, 680px); overflow: hidden; }
          .cd-card { grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr); height: min(88vh, 680px); }
          .cd-photo, .cd-text { min-height: 0; }
          .cd-scroll { overflow-y: auto; }
          .cd-frame { flex: 1 1 auto; aspect-ratio: auto !important; min-height: 0; }
        }
        .cd-dialog::backdrop { background: rgba(31,42,51,.5); backdrop-filter: blur(3px); }
      `}</style>

      {/* Фильтр по сезону */}
      <div className="mb-4 flex flex-wrap items-center gap-2" role="group" aria-label="Фильтр по сезону">
        {(
          [
            ["all", "Все точки"],
            ["summer", "Лето"],
            ["winter", "Зима"],
          ] as [Filter, string][]
        ).map(([k, l]) => (
          <button
            key={k}
            type="button"
            aria-pressed={filter === k}
            onClick={() => setFilter(k)}
            className={`rounded-full border px-4 py-1.5 text-sm font-semibold transition ${
              filter === k ? "border-[var(--sun)] bg-[var(--sun)] text-[var(--on-accent)]" : "border-[var(--line)] bg-white text-[var(--ink)] hover:border-[var(--sun)]"
            }`}
          >
            {l}
          </button>
        ))}
        <span className="ml-auto hidden text-sm text-[var(--muted)] md:inline">{mapLegend.hint}</span>
      </div>

      {industry && (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-[var(--sun)] bg-[var(--sun)]/10 px-4 py-3 text-sm">
          <span>
            <b>Подборка для отрасли «{INDUSTRY_PICKS[industry].label}»</b> — {picks.length} точки выделены на плане и в списке.
          </span>
          <button type="button" onClick={() => setIndustry(null)} className="ml-auto font-semibold text-[var(--sun-dark)] hover:underline">
            Показать все
          </button>
        </div>
      )}

      <div ref={wrap} className={`cd-map ${seen ? "is-seen" : ""} overflow-hidden rounded-3xl border border-[var(--line)] bg-[#f6f0e4] shadow-[var(--shadow-card)]`}>
        <svg viewBox="0 0 1672 941" className="block h-auto w-full" role="group" aria-label="План курорта CHIMGAN DARBAZA с точками размещения носителей">
          {/* Основа — план курорта владельца (подписи и выноски нарисованы на картинке). */}
          <image href="/images/partners/map/plan.webp" x="0" y="0" width="1672" height="941" preserveAspectRatio="xMidYMid meet" />

          {/* Живая деталь поверх плана — рябь в бассейне. Движущиеся машинку и санки
              владелец убрал 18.11.2026: на картинке-плане они шли мимо дороги и трасс. */}
          <ellipse className="cd-ripple" cx="1212" cy="565" rx="40" ry="28" fill="none" stroke="#fff" strokeWidth="3" />
          <ellipse className="cd-ripple" cx="1212" cy="565" rx="40" ry="28" fill="none" stroke="#fff" strokeWidth="2" style={{ animationDelay: "1.6s" }} />

          {/* Точки: маяк на точке плана + зона клика по подписи */}
          {mapPoints.map((p, i) => {
            const c = seasonColor[p.season];
            const selected = SHOW_PRICING ? !!p.pkg && state.pkg === p.pkg : isPick(p);
            return (
              <g
                key={p.id}
                className={`cd-pt ${dimmed(p) ? "is-dim" : ""} ${selected ? "is-selected" : ""}`}
                role="button"
                tabIndex={0}
                aria-label={`${p.name}${p.subtitle ? `, ${p.subtitle}` : ""}. Открыть паспорт точки`}
                onClick={() => openPoint(p.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    openPoint(p.id);
                  }
                }}
              >
                <rect className="cd-hl" x={p.hit.x - 8} y={p.hit.y - 6} width={p.hit.w + 16} height={p.hit.h + 12} rx="12" />
                <rect className="cd-veil" x={p.hit.x - 8} y={p.hit.y - 6} width={p.hit.w + 16} height={p.hit.h + 12} rx="12" />
                {/* Зона касания ~ 44 px на телефоне: план масштабируется, поэтому радиус большой. */}
                <circle cx={p.x} cy={p.y} r="52" fill="transparent" />
                <circle className="cd-ring" cx={p.x} cy={p.y} r="11" fill="none" stroke={c} strokeWidth="3" style={{ animationDelay: `${(i % 5) * 0.45}s` }} />
                <circle className="cd-dot" cx={p.x} cy={p.y} r="8" fill={c} stroke="#fff" strokeWidth="3" />
              </g>
            );
          })}
        </svg>
      </div>

      <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-[var(--muted)]">
        {(["all", "summer", "winter"] as MapSeason[]).map((s) => (
          <li key={s} className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full" style={{ background: seasonColor[s] }} />
            {mapLegend[s]}
          </li>
        ))}
      </ul>

      {/* Список точек — тот же вход без карты: телефон, клавиатура, скринридер. */}
      <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {visible.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => openPoint(p.id)}
            className={`rounded-2xl border px-3 py-2.5 text-left text-sm transition hover:border-[var(--sun)] ${
              isPick(p) ? "border-[var(--sun)] bg-[var(--sun)]/10" : "border-[var(--line)] bg-white"
            }`}
          >
            <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em]" style={{ color: seasonColor[p.season] }}>
              <span className="h-2 w-2 rounded-full" style={{ background: seasonColor[p.season] }} />
              {seasonLabel[p.season]}
            </span>
            <span className="mt-0.5 block font-semibold leading-snug text-[var(--ink)]">{p.name}</span>
            {p.subtitle && <span className="block text-xs text-[var(--muted)]">{p.subtitle}</span>}
          </button>
        ))}
      </div>

      <dialog
        ref={dialog}
        onClose={() => setOpenId(null)}
        onClick={(e) => {
          if (e.target === e.currentTarget) setOpenId(null);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") step(1);
          if (e.key === "ArrowLeft") step(-1);
        }}
        className="cd-dialog m-auto overflow-y-auto rounded-3xl bg-[var(--paper)] p-0 text-[var(--ink)] shadow-[var(--shadow-card-hover)]"
        aria-labelledby="cd-point-title"
      >
        {open && (
          /* Единый шаблон карточки: слева фото (рамка 4:3), справа текст с прокруткой
             и закреплёнными кнопками. На телефоне — одна колонка. */
          <div className="cd-card relative grid">
            <button type="button" onClick={() => setOpenId(null)} className="absolute right-3 top-3 z-10 rounded-full bg-white/90 px-3 py-2 text-lg leading-none shadow hover:bg-white" aria-label="Закрыть">✕</button>

            {/* Фото */}
            <div className="cd-photo flex flex-col bg-[var(--surface-warm)]">
              <div className="cd-frame relative w-full overflow-hidden" style={{ aspectRatio: "4 / 3" }}>
                {open.photos[photo]?.src ? (
                  <Image src={open.photos[photo].src} alt={`${open.name} — ${open.photos[photo].caption}`} fill sizes="(max-width: 1024px) 100vw, 540px" className="object-cover" />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-3 text-[var(--muted)]">
                    <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
                      <path d="M3 8a2 2 0 0 1 2-2h2l2-2h6l2 2h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                      <circle cx="12" cy="13" r="4" />
                    </svg>
                    <span className="text-sm font-semibold">Фото готовится</span>
                  </div>
                )}
                {open.photos[photo]?.src && (
                  <span className="absolute bottom-3 left-3 rounded-full bg-black/55 px-3 py-1 text-xs font-semibold text-white">
                    {photo + 1} / {open.photos.length} · {open.photos[photo]?.caption}
                  </span>
                )}
                {open.photos.length > 1 && (
                  <>
                    <button type="button" aria-label="Предыдущее фото" onClick={() => setPhoto((photo - 1 + open.photos.length) % open.photos.length)} className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/85 px-3 py-2 text-lg shadow hover:bg-white">‹</button>
                    <button type="button" aria-label="Следующее фото" onClick={() => setPhoto((photo + 1) % open.photos.length)} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/85 px-3 py-2 text-lg shadow hover:bg-white">›</button>
                  </>
                )}
              </div>
              {open.photos.length > 1 && (
                <div className="flex gap-2 overflow-x-auto px-4 pt-3">
                  {open.photos.map((ph, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setPhoto(i)}
                      aria-label={`Фото ${i + 1}: ${ph.caption}`}
                      className={`relative h-12 w-16 shrink-0 overflow-hidden rounded-lg border-2 ${i === photo ? "border-[var(--sun)]" : "border-transparent opacity-80 hover:opacity-100"}`}
                    >
                      <Image src={ph.src} alt="" fill sizes="64px" className="object-cover" />
                    </button>
                  ))}
                </div>
              )}
              {open.photos.some((ph) => ph.src) && (
                <p className="px-4 pb-3 pt-2 text-xs text-[var(--muted)]">Рекламные носители на фото — пример размещения.</p>
              )}
            </div>

            {/* Текст */}
            <div className="cd-text flex flex-col">
              <div className="cd-scroll flex-1 px-6 pb-4 pt-6 sm:px-8">
                <div className="flex flex-wrap items-center gap-2 pr-10">
                  <span className="rounded-full px-3 py-1 text-xs font-bold uppercase tracking-[0.12em]" style={{ background: `${seasonColor[open.season]}22`, color: seasonColor[open.season] }}>
                    {seasonLabel[open.season]}
                  </span>
                  {open.draft && <span className="rounded-full bg-[var(--surface-warm)] px-3 py-1 text-xs font-semibold text-[var(--muted)]">Описание уточняется</span>}
                </div>
                <h3 id="cd-point-title" className="mt-3 font-serif text-3xl font-bold leading-tight">
                  {open.name}
                </h3>
                {open.subtitle && <p className="text-sm font-semibold text-[var(--muted)]">{open.subtitle}</p>}
                <p className="mt-2 font-bold text-[var(--sun-dark)]">{priceLine(open)}</p>
                <p className="mt-3 text-[15px] leading-7">{open.description}</p>

                {open.facts.length > 0 && (
                  <dl className="mt-4 grid grid-cols-2 gap-2 xl:grid-cols-3">
                    {open.facts.map((f) => (
                      <div key={f.label} className="rounded-xl bg-[var(--surface-warm)] px-3 py-2">
                        <dt className="text-[11px] text-[var(--muted)]">{f.label}</dt>
                        <dd className="text-sm font-bold leading-snug">{f.value}</dd>
                      </div>
                    ))}
                  </dl>
                )}

                <h4 className="mt-5 text-xs font-bold uppercase tracking-[0.16em] text-[var(--muted)]">Форматы носителей</h4>
                <ul className="mt-2 space-y-1">
                  {open.formats.map((f) => (
                    <li key={f} className="flex gap-2 text-sm leading-6">
                      <span aria-hidden className="text-[var(--sun-dark)]">•</span>
                      {f}
                    </li>
                  ))}
                </ul>
                {open.tech && (
                  <>
                    <h4 className="mt-5 text-xs font-bold uppercase tracking-[0.16em] text-[var(--muted)]">Технические требования</h4>
                    <p className="mt-1 text-sm leading-6 text-[var(--muted)]">{open.tech}</p>
                  </>
                )}
              </div>

              <div className="flex gap-2 border-t border-[var(--line)] bg-[var(--paper)] px-6 py-4 sm:px-8">
                {SHOW_PRICING && open.pkg ? (
                  <button
                    type="button"
                    onClick={() => {
                      const pkg = open.pkg!;
                      setOpenId(null);
                      setPackage(pkg, { scroll: true, source: "map" });
                    }}
                    className="flex-1 rounded-full bg-[var(--sun)] px-5 py-3 font-bold text-[var(--on-accent)] transition hover:bg-[var(--sun-dark)] hover:text-white"
                  >
                    Включить в расчёт
                  </button>
                ) : (
                  <a
                    href="#request"
                    onClick={() => {
                      if (open.pkg) setPackage(open.pkg, { source: "map" });
                      // Форма заявки (DetailRequest) показывает и отправляет выбранную точку.
                      window.dispatchEvent(new CustomEvent("cd-point", { detail: `${open.name}${open.subtitle ? ` (${open.subtitle})` : ""}` }));
                      trackEvent("partner_point_request", { point: open.id });
                      setOpenId(null);
                    }}
                    className="flex-1 rounded-full bg-[var(--sun)] px-5 py-3 text-center font-bold text-[var(--on-accent)] transition hover:bg-[var(--sun-dark)] hover:text-white"
                  >
                    Обсудить эту точку
                  </a>
                )}
                <button type="button" onClick={() => step(-1)} aria-label="Предыдущая точка" className="rounded-full border border-[var(--line)] px-4 py-3 text-sm font-semibold hover:border-[var(--sun)]">←</button>
                <button type="button" onClick={() => step(1)} aria-label="Следующая точка" className="rounded-full border border-[var(--line)] px-4 py-3 text-sm font-semibold hover:border-[var(--sun)]">→</button>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
