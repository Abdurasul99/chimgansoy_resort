"use client";

import Image from "next/image";
import { useRef, useState } from "react";

const resortMoments = [
  {
    title: "Утро на террасе",
    text: "Выйдите на террасу и посмотрите, как свет ложится на горные склоны.",
    photo: "/images/resort/2026-08/chalet-peaks.jpg",
    alt: "Деревянные шале с террасами на фоне гор Чимгана",
  },
  {
    title: "Бассейн в горах",
    text: "Летом после прогулки можно провести день у воды с видом на горы.",
    photo: "/images/resort/2026-08/pool-panorama.jpg",
    alt: "Панорама бассейна на территории курорта",
  },
  {
    title: "За общим столом",
    text: "На топчане можно готовить самостоятельно или заказать блюда национальной кухни из ресторана. Для пикник-зоны планируем отдельную кухню.",
    photo: "/images/resort/gallery/gal-topchan-peaks.jpg",
    alt: "Топчаны на фоне гор",
  },
  {
    title: "Ещё один спуск",
    text: "Разгонитесь на тюбинге. А внизу решите вместе, спускаться ли ещё раз.",
    photo: "/images/resort/tubing-vecher/dusk-family-run.jpg",
    alt: "Гости на тюбах у трассы CHIMGAN DARBAZA",
  },
  {
    title: "Вечер в шале",
    text: "Вернитесь в шале, когда в долине зажигаются огни.",
    photo: "/images/resort/2026-08/chalet-dusk-facade.jpg",
    alt: "Терраса деревянного шале в вечернем свете",
  },
] as const;

export function ResortGallery() {
  const rail = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ first: true, last: false });

  function updateEdges() {
    const el = rail.current;
    if (el) setEdges({ first: el.scrollLeft < 2, last: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2 });
  }

  function move(direction: number) {
    const el = rail.current;
    if (!el || !el.children[1]) return;
    const step = el.children[1].getBoundingClientRect().left - el.children[0].getBoundingClientRect().left;
    el.scrollBy({ left: direction * step, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }

  return (
    <section id="experience" aria-labelledby="gallery-title" className="mx-auto w-full max-w-6xl scroll-mt-32 px-4 pb-10 sm:px-6 sm:pb-16 lg:px-8">
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 id="gallery-title" className="font-serif text-3xl font-bold sm:text-5xl">Один день в Чимгане</h2>
        <div className="flex shrink-0 gap-2">
          {[-1, 1].map(dir => (
            <button key={dir} type="button" aria-label={dir < 0 ? "Предыдущее фото" : "Следующее фото"} disabled={dir < 0 ? edges.first : edges.last} onClick={() => move(dir)} className="grid size-11 place-items-center rounded-full border border-[var(--line)] bg-white text-xl hover:border-[var(--sun)] disabled:opacity-40">{dir < 0 ? "←" : "→"}</button>
          ))}
        </div>
      </div>
      <div ref={rail} onScroll={updateEdges} tabIndex={0} role="region" aria-label="Фотографии курорта" className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3">
        {resortMoments.map(moment => (
          <figure key={moment.title} className="w-[86%] shrink-0 snap-start sm:w-[58%] lg:w-[43%]">
            <div className="relative aspect-[3/2] overflow-hidden rounded-2xl">
              <Image src={moment.photo} alt={moment.alt} fill sizes="(min-width: 1152px) 470px, (min-width: 640px) 55vw, 85vw" className="object-cover" />
            </div>
            <figcaption className="pt-3"><h3 className="font-serif text-2xl font-bold">{moment.title}</h3><p className="mt-1 text-sm leading-6 text-[var(--muted)]">{moment.text}</p></figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
