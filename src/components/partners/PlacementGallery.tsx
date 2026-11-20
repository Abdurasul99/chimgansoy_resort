"use client";

import Image from "next/image";
import { useRef, useState } from "react";

const zones = [
  { title: "Въездные ворота", copy: "Первая встреча с брендом на въезде и повторный контакт на выезде.", photos: ["gates"] },
  { title: "Парковка и электрозарядка", copy: "Место, где гости оставляют автомобиль перед отдыхом и возвращаются к нему после поездки.", photos: ["ev-1", "ev-2", "ev-3"] },
  { title: "Парковка вдоль аллеи", copy: "Размещение видно по пути от автомобиля к локациям курорта.", photos: ["alley-1", "alley-2", "alley-3"] },
  { title: "Тюбинг", copy: "Старт, трасса и финиш видны в кадрах спуска и в реакциях гостей.", photos: ["tubing-1", "tubing-2", "tubing-3", "tubing-4"] },
];

export function PlacementGallery() {
  const rail = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ first: true, last: false });

  function move(direction: number) {
    const track = rail.current;
    if (!track) return;
    track.scrollBy({
      left: direction * track.clientWidth,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }

  return (
    <section className="mt-8" aria-labelledby="placement-gallery-title">
      <h3 id="placement-gallery-title" className="font-serif text-2xl font-bold">Примеры зон размещения</h3>
      <div className="mt-4 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-1 sm:gap-3">
        <button type="button" aria-label="Предыдущие зоны" aria-controls="placement-rail" disabled={edges.first} onClick={() => move(-1)} className="grid size-10 place-items-center rounded-full border border-[var(--line)] bg-white disabled:opacity-40">←</button>
        <div
          id="placement-rail"
          ref={rail}
          tabIndex={0}
          role="region"
          aria-label="Фотографии зон размещения"
          onScroll={({ currentTarget }) => setEdges({
            first: currentTarget.scrollLeft < 2,
            last: currentTarget.scrollLeft + currentTarget.clientWidth >= currentTarget.scrollWidth - 2,
          })}
          className="flex snap-x snap-mandatory gap-3 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {zones.map(({ title, copy, photos }) => (
            <article key={title} className="w-full shrink-0 snap-start rounded-2xl border border-[var(--line)] bg-white p-2 sm:p-4 lg:w-[calc((100%_-_0.75rem)/2)]">
              <div className={photos.length === 1 ? "" : "grid grid-cols-2 gap-2"}>
                {photos.map((photo, index) => (
                  <div key={photo} className={photos.length === 1 ? "relative aspect-[16/9] overflow-hidden rounded-xl bg-[var(--surface)]" : "relative aspect-[16/9] overflow-hidden rounded-lg bg-[var(--surface)]"}>
                    <Image
                      src={photo.startsWith("tubing") ? "/images/partners/instagram/" + photo + ".webp" : "/images/partners/placements/" + photo + ".webp"}
                      alt={photos.length === 1 ? title : title + ", ракурс " + (index + 1)}
                      fill sizes={photos.length === 1 ? "(min-width: 1024px) 500px, 80vw" : "(min-width: 1024px) 250px, 40vw"}
                      className="object-contain"
                    />
                  </div>
                ))}
              </div>
              <h4 className="mt-3 font-serif text-xl font-bold">{title}</h4>
              <p className="mt-1 text-sm leading-6 text-[var(--muted)]">{copy}</p>
            </article>
          ))}
        </div>
        <button type="button" aria-label="Следующие зоны" aria-controls="placement-rail" disabled={edges.last} onClick={() => move(1)} className="grid size-10 place-items-center rounded-full border border-[var(--line)] bg-white disabled:opacity-40">→</button>
      </div>
    </section>
  );
}
