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
          {zones.flatMap(({ title, copy, photos }) => photos.map((photo, index) => (
            <figure key={photo} className="w-full shrink-0 snap-start sm:w-[calc((100%_-_0.75rem)/2)] lg:w-[calc((100%_-_1.5rem)/3)]">
              <div className="relative aspect-video overflow-hidden rounded-2xl bg-[var(--surface)]">
                <Image
                  src={photo.startsWith("tubing") ? "/images/partners/instagram/" + photo + ".webp" : "/images/partners/placements/" + photo + ".webp"}
                  alt={photos.length === 1 ? title : title + ", ракурс " + (index + 1)}
                  fill sizes="(min-width: 1024px) 340px, (min-width: 640px) 45vw, 80vw"
                  loading="eager"
                  className="object-contain"
                />
              </div>
              <figcaption className="px-1 pt-3">
                <h4 className="font-serif text-xl font-bold">{title}</h4>
                <p className="mt-1 text-sm leading-6 text-[var(--muted)]">{copy}</p>
              </figcaption>
            </figure>
          )))}
        </div>
        <button type="button" aria-label="Следующие зоны" aria-controls="placement-rail" disabled={edges.last} onClick={() => move(1)} className="grid size-10 place-items-center rounded-full border border-[var(--line)] bg-white disabled:opacity-40">→</button>
      </div>
    </section>
  );
}
