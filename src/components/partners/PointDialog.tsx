"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { mapPoints } from "@/content/partners-map";
import { DIGITAL, STAY_POINTS, fmtSum, industryByKey, rateForPoint } from "@/content/partners-offer";
import { useOffer } from "./OfferState";
import { seasonColor, seasonLabel } from "./ZoneMap";

/**
 * Карточка точки — ознакомительная (владелец, 19.11.2026: без кнопок
 * «обсудить» и «в набор»). Порядок: фото → ценность → ставка → Digital →
 * что даёт выбранной отрасли. Фото вписано в рамку без обрезки; «Увеличить»
 * показывает оригинал PNG.
 */
const original = (src: string) => src.replace("/map/", "/map/originals/").replace(/\.webp$/, ".png");

export function PointDialog() {
  const { openPoint, setOpenPoint, industry } = useOffer();
  const dialog = useRef<HTMLDialogElement>(null);
  const [photo, setPhoto] = useState(0);
  const [zoom, setZoom] = useState(false);

  const point = mapPoints.find((p) => p.id === openPoint) ?? null;
  const idx = point ? mapPoints.indexOf(point) : -1;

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

  const step = (dir: 1 | -1) => setOpenPoint(mapPoints[(idx + dir + mapPoints.length) % mapPoints.length].id);

  const photos = point ? point.photos.filter((p) => p.src) : [];
  const rate = point ? rateForPoint(point.id) : undefined;
  const isStay = point ? STAY_POINTS.includes(point.id) : false;
  const ind = industryByKey(industry);
  const indIdea = ind && point ? ind.picks.find((p) => p.point === point.id)?.idea : undefined;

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
                    <Image src={ph.src} alt="" fill sizes="64px" className="object-cover" />
                  </button>
                ))}
              </div>
            )}
            {photos[photo] && (
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--muted)]">
                <span>
                  Ракурс {photo + 1} из {photos.length} · пример оформления
                </span>
                <button type="button" onClick={() => setZoom(true)} className="font-semibold text-[var(--ink)] hover:underline">
                  Увеличить
                </button>
                <a href={original(photos[photo].src)} target="_blank" rel="noopener noreferrer" className="font-semibold text-[var(--ink)] hover:underline">
                  Открыть оригинал ↗
                </a>
              </div>
            )}
          </div>

          {/* Текст */}
          <div className="cd-side flex flex-col">
            <div className="cd-scroll flex-1 px-6 pb-6 pt-6 sm:px-8">
              <p className="pr-10 text-xs font-bold uppercase tracking-[0.14em]" style={{ color: seasonColor[point.season] }}>
                {seasonLabel[point.season]}
              </p>
              <h3 id="cd-point-title" className="mt-1 font-serif text-4xl font-bold leading-tight">
                {point.name}
              </h3>
              {point.subtitle && <p className="text-sm font-semibold text-[var(--muted)]">{point.subtitle}</p>}
              <p className="mt-3 text-[15px] leading-7 text-[var(--ink)]/85">{point.description}</p>

              {ind && indIdea && (
                <div className="mt-4 rounded-2xl border border-[var(--sun)] bg-[var(--sun)]/12 p-4">
                  <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--sun-dark)]">Для отрасли «{ind.title}»</p>
                  <p className="mt-1 text-sm leading-6">{indIdea}</p>
                </div>
              )}

              {rate && (
                <div className="mt-4 rounded-2xl bg-[var(--surface-warm)] p-4">
                  <p className="font-bold">{isStay ? "Ставка на весь блок проживания" : "Размещение"}</p>
                  <p className="mt-1 text-sm text-[var(--ink)]/80">{rate.stock}</p>
                  <p className="mt-2 text-lg font-bold">
                    {fmtSum(rate.monthly)} / {rate.unit} в месяц
                  </p>
                  <p className="text-sm text-[var(--muted)]">От {rate.months} мес. · Без НДС, монтажа и печати.</p>
                  {isStay && <p className="mt-1 text-sm text-[var(--muted)]">Ставка по отдельной локации согласовывается.</p>}
                </div>
              )}

              {DIGITAL[point.id] && (
                <div className="mt-4 rounded-2xl bg-[#e3efe4] p-4">
                  <p className="font-bold">Digital для этой зоны</p>
                  <p className="mt-1 text-sm leading-6 text-[var(--ink)]/85">{DIGITAL[point.id]}</p>
                </div>
              )}
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-[var(--line)] px-6 py-3 text-sm sm:px-8">
              <button type="button" onClick={() => step(-1)} className="rounded-full px-3 py-2 font-semibold hover:bg-[var(--surface-warm)]">
                ← {mapPoints[(idx - 1 + mapPoints.length) % mapPoints.length].name}
              </button>
              <button type="button" onClick={() => step(1)} className="rounded-full px-3 py-2 text-right font-semibold hover:bg-[var(--surface-warm)]">
                {mapPoints[(idx + 1) % mapPoints.length].name} →
              </button>
            </div>
          </div>

          {/* Увеличение: оригинал PNG во весь экран карточки. */}
          {zoom && photos[photo] && (
            <div className="absolute inset-0 z-30 flex flex-col bg-[#11181d]">
              <div className="relative flex-1">
                {/* eslint-disable-next-line @next/next/no-img-element -- оригинал PNG без оптимизации, как просил владелец */}
                <img src={original(photos[photo].src)} alt={`${point.name} — оригинал`} className="absolute inset-0 h-full w-full object-contain" />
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
