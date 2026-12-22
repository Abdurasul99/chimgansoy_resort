"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { mapPoints } from "@/content/partners-map";
import { INDUSTRY_SCENES } from "@/content/partners-industry-scenes";
import { ZONES } from "@/content/partners-zones";
import { BRAND_MIX, EARLY_PRICE, STAY_POINTS, fmtSum, industryByKey, rateForPoint } from "@/content/partners-offer";
import { useOffer } from "./OfferState";
import { seasonBg, seasonColor, seasonLabel } from "./ZoneMap";

/**
 * Карточка точки — ознакомительная (владелец, 19.11.2026: без кнопок
 * «обсудить» и «в набор»). Порядок: фото → ценность → ставка → Digital →
 * что даёт выбранной отрасли. Фото вписано в рамку без обрезки; «Увеличить»
 * показывает оригинал PNG.
 */

export function PointDialog() {
  const { openPoint, setOpenPoint, industry, season } = useOffer();
  const dialog = useRef<HTMLDialogElement>(null);
  const [photo, setPhoto] = useState(0);
  const [zoom, setZoom] = useState(false);

  const point = mapPoints.find((p) => p.id === openPoint) ?? null;

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (point && !d.open) d.showModal();
    if (!point && d.open) d.close();
    if (point) d.scrollTop = 0;
  }, [point]);

  // Новая точка — первое фото, без увеличения.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPhoto(0);
    setZoom(false);
  }, [openPoint]);

  // Перелистывание учитывает сезонный фильтр: противоположный сезон исключён.
  const pool = mapPoints.filter((p) => season === "all" || p.season === "all" || p.season === season || p.id === openPoint);
  const pIdx = point ? pool.indexOf(point) : -1;
  const prev = pool[(pIdx - 1 + pool.length) % pool.length];
  const next = pool[(pIdx + 1) % pool.length];
  const step = (dir: 1 | -1) => setOpenPoint((dir === 1 ? next : prev).id);

  const photos = point ? point.photos : [];
  const rate = point ? rateForPoint(point.id) : undefined;
  const isStay = point ? STAY_POINTS.includes(point.id) : false;
  const ind = industryByKey(industry);
  const indIdea = ind && point ? INDUSTRY_SCENES[point.id]?.[ind.key] : undefined;
  const zone = point ? ZONES[point.id] : undefined;

  return (
    <dialog
      ref={dialog}
      onClose={() => setOpenPoint(null)}
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpenPoint(null);
      }}
      onKeyDown={(e) => {
        if (zoom) return;
        if (e.key === "ArrowRight") step(1);
        if (e.key === "ArrowLeft") step(-1);
      }}
      className="cd-dialog m-auto overflow-y-auto rounded-3xl bg-[var(--paper)] p-0 text-[var(--ink)] shadow-[var(--shadow-card-hover)]"
      aria-labelledby="cd-point-title"
    >
      <style>{`
        .cd-dialog { width: min(1040px, calc(100vw - 1.5rem)); max-height: min(92vh, 900px); }
        .cd-dialog::backdrop { background: rgba(31,42,51,.55); backdrop-filter: blur(3px); }
        .cd-dialog[open] { animation: cd-pop .28s cubic-bezier(.2,.8,.3,1); }
        @keyframes cd-pop { from { opacity: 0; transform: translateY(14px) scale(.985); } to { opacity: 1; transform: none; } }
        @media (min-width: 1024px) {
          .cd-dialog { max-height: min(88vh, 640px); overflow: hidden; }
          .cd-card { grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); height: min(88vh, 640px); }
          .cd-side { min-height: 0; }
          .cd-scroll { overflow-y: auto; }
        }
        @media (prefers-reduced-motion: reduce) { .cd-dialog[open] { animation: none; } }
      `}</style>
      {point && (
        <div className="cd-card relative grid">
          <button type="button" onClick={() => setOpenPoint(null)} className="absolute right-3 top-3 z-20 rounded-full bg-white/95 px-3 py-2 text-lg leading-none shadow hover:bg-white" aria-label="Закрыть карточку">
            ✕
          </button>

          {/* Галерея: рамка фиксированной высоты, фото целиком (object-contain). */}
          <div className="cd-side flex flex-col bg-[#ece6d8] p-3 sm:p-4">
            <div className="relative flex-1 overflow-hidden rounded-2xl bg-[#e3dccb]" style={{ minHeight: 220, aspectRatio: "4 / 3" }}>
              {photos[photo] ? (
                <Image src={photos[photo].src} alt={`${point.name} — ${photos[photo].caption}`} fill sizes="(max-width: 1024px) 100vw, 560px" className="object-contain" />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-sm text-[var(--muted)]">
                  <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
                    <path d="M3 8a2 2 0 0 1 2-2h2l2-2h6l2 2h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                    <circle cx="12" cy="13" r="4" />
                  </svg>
                  Фотографии локации готовятся
                </div>
              )}
              {photos.length > 1 && (
                <>
                  <button type="button" aria-label="Предыдущий ракурс" onClick={() => setPhoto((photo - 1 + photos.length) % photos.length)} className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-white/90 px-3 py-2 text-lg shadow hover:bg-white">‹</button>
                  <button type="button" aria-label="Следующий ракурс" onClick={() => setPhoto((photo + 1) % photos.length)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-white/90 px-3 py-2 text-lg shadow hover:bg-white">›</button>
                </>
              )}
            </div>
            {photos.length > 1 && (
              <div className="mt-3 flex gap-2 overflow-x-auto">
                {photos.map((ph, i) => (
                  <button
                    key={ph.src}
                    type="button"
                    onClick={() => setPhoto(i)}
                    aria-label={`Ракурс ${i + 1}`}
                    aria-pressed={i === photo}
                    className={`relative h-12 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition ${i === photo ? "border-[var(--sun)]" : "border-transparent opacity-75 hover:opacity-100"}`}
                  >
                    <Image src={ph.thumb} alt="" fill sizes="64px" className="object-cover" unoptimized />
                  </button>
                ))}
              </div>
            )}
            {photos[photo] && (
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--muted)]">
                <span>
                  Ракурс {photo + 1} из {photos.length} · {photos[photo].kind === "visual" ? "пример оформления" : "фото локации"}
                </span>
                <button type="button" onClick={() => setZoom(true)} className="font-semibold text-[var(--ink)] hover:underline">
                  Увеличить
                </button>
                <a href={photos[photo].large} target="_blank" rel="noopener noreferrer" className="font-semibold text-[var(--ink)] hover:underline">
                  Открыть в высоком качестве ↗
                </a>
              </div>
            )}
          </div>

          {/* Текст */}
          <div className="cd-side flex flex-col">
            <div className="cd-scroll flex-1 px-6 pb-6 pt-6 sm:px-8">
              <p className="mr-10 inline-block rounded-full px-3 py-1 text-xs font-bold uppercase tracking-[0.12em]" style={{ color: seasonColor[point.season], background: seasonBg[point.season] }}>
                {seasonLabel[point.season]}
              </p>
              <h3 id="cd-point-title" className="mt-1 font-serif text-4xl font-bold leading-tight">
                {point.name}
              </h3>
              {point.subtitle && <p className="text-sm font-semibold text-[var(--muted)]">{point.subtitle}</p>}
              {zone && (
                <>
                  <p className="mt-2 text-lg font-semibold leading-snug">{zone.headline}</p>
                  <p className="mt-3 text-[15px] leading-7 text-[var(--ink)]/85">{zone.guest}</p>
                  {ind && indIdea && (
                    <div className="mt-4 rounded-2xl border border-[var(--sun)] bg-[var(--sun)]/12 p-4">
                      <p className="font-bold">Для вашей отрасли · {ind.title}</p>
                      <p className="mt-1 text-sm leading-6 text-[var(--ink)]/85">{indIdea}</p>
                    </div>
                  )}
                  <h4 className="mt-5 font-bold">Направления для бренда</h4>
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {zone.directions.map((d) => (
                      <li key={d} className="rounded-full border border-[var(--line)] bg-white px-3 py-1.5 text-sm">{d}</li>
                    ))}
                  </ul>
                  <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
                    {isStay
                      ? "Концепцию предлагает ваша команда. Вместе впишем её в интерьер так, чтобы гостю было уютно, а бренд выглядел уместно."
                      : "Концепцию предлагает ваша команда, а мы поможем вписать её в пространство курорта."}
                  </p>
                  <div className="mt-4 rounded-2xl border border-[var(--line)] bg-white p-4">
                    <h4 className="font-bold">Кто может быть рядом</h4>
                    <ul className="mt-2 space-y-1 text-sm leading-6">
                      {zone.mix.map((m) => (
                        <li key={m.place}><b>{m.place}</b> — {m.brand}</li>
                      ))}
                    </ul>
                    <p className="mt-2 text-xs leading-5 text-[var(--muted)]">{BRAND_MIX.short} {BRAND_MIX.price}</p>
                  </div>
                  <div className="mt-4 rounded-2xl bg-[#e0ebe1] p-4">
                    <h4 className="font-bold">В кадре у гостей</h4>
                    <p className="mt-1 text-sm leading-6 text-[var(--ink)]/85">{zone.frame}</p>
                  </div>
                </>
              )}

              {rate && (
                <div className="mt-4 rounded-2xl bg-[var(--surface-warm)] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-bold">{isStay ? "Весь блок проживания" : "Размещение"}</h4>
                    {rate.planned && <span className="rounded-full bg-[var(--sun)] px-3 py-1 text-xs font-bold text-[var(--on-accent)]">первым партнёрам {EARLY_PRICE.badge}</span>}
                  </div>
                  <p className="mt-1 text-sm text-[var(--ink)]/80">{rate.stock}</p>
                  <p className="mt-3 font-serif text-3xl font-bold leading-none">{fmtSum(rate.monthly)}</p>
                  <p className="mt-1 text-sm">за {rate.unit === "блок" ? "блок" : rate.unit === "лок." ? "локацию" : "единицу"} в месяц · от {rate.months} мес.</p>
                  {rate.planned && <p className="mt-2 text-sm text-[var(--muted)]">Плановая ставка по мере развития курорта — {fmtSum(rate.planned)}.</p>}
                  {!rate.planned && <p className="mt-2 text-sm font-semibold">{fmtSum(rate.total)} за {rate.months} мес.</p>}
                  <p className="mt-3 border-t border-[var(--line)] pt-3 text-xs leading-5 text-[var(--muted)]">
                    {EARLY_PRICE.terms} Без НДС, монтажа и печати.{isStay && " В блок входят глэмпинги, шале и юрты."}
                  </p>
                </div>
              )}
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-[var(--line)] px-6 py-3 text-sm sm:px-8">
              <button type="button" onClick={() => step(-1)} className="rounded-full px-3 py-2 font-semibold hover:bg-[var(--surface-warm)]">
                ← {prev.name}
              </button>
              <button type="button" onClick={() => step(1)} className="rounded-full px-3 py-2 text-right font-semibold hover:bg-[var(--surface-warm)]">
                {next.name} →
              </button>
            </div>
          </div>

          {/* Увеличение: версия 2400 во весь экран карточки. */}
          {zoom && photos[photo] && (
            <div className="absolute inset-0 z-30 flex flex-col bg-[#11181d]">
              <div className="relative flex-1">
                {/* eslint-disable-next-line @next/next/no-img-element -- версия 2400 без повторной оптимизации */}
                <img src={photos[photo].large} alt={`${point.name} — высокое качество`} className="absolute inset-0 h-full w-full object-contain" />
              </div>
              <button type="button" onClick={() => setZoom(false)} className="m-3 self-center rounded-full bg-white px-5 py-2 text-sm font-bold">
                Уменьшить
              </button>
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}
