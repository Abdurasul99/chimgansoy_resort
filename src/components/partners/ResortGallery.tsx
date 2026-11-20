"use client";

import Image from "next/image";
import { useRef, useState } from "react";

const resortMoments = [
  {
    "title": "Проживание в шале",
    "text": "Две спальни и просторная кухня-гостиная собирают семью под одной крышей. После прогулки можно приготовить ужин и провести вечер вместе.",
    "photo": "/images/resort/chalet-2026-08/chalet-hall-beams.jpg",
    "alt": "Гостиная шале с диваном и обеденным столом"
  },
  {
    "title": "Глэмпинг для двоих",
    "text": "В домике A-frame — двуспальная кровать, собственный душ и панорамное окно. Можно остаться на выходные и начать утро с видом на горы.",
    "photo": "/images/resort/rooms/aframe-room.jpg",
    "alt": "Интерьер глэмпинга с панорамным окном"
  },
  {
    "title": "Летний день у воды",
    "text": "Летом бассейн становится местом отдыха на несколько часов. Можно поплавать, занять шезлонг, сделать перерыв на обед и вернуться к воде.",
    "photo": "/images/resort/2026-08/pool-deck-chalets.jpg",
    "alt": "Зона отдыха у бассейна"
  },
  {
    "title": "Семейный пикник",
    "text": "На топчане семья собирается за общим столом. Можно привезти продукты и готовить самим или заказать блюда национальной кухни в ресторане.",
    "photo": "/images/resort/gallery/gal-topchan-inside.jpg",
    "alt": "Место для пикника на топчане"
  },
  {
    "title": "Время для развлечений",
    "text": "Тюбинг работает круглый год. Спуски чередуются с прогулками и паузами для съёмки. В планах курорта — квадроциклы и картинг.",
    "photo": "/images/resort/tubing-2026-08/tubes-and-track.jpg",
    "alt": "Тюбы у трассы"
  },
  {
    "title": "Вечер за общим столом",
    "text": "После активного дня гости собираются на ужин в ресторане. У костра остаётся время на разговоры перед возвращением в домик.",
    "photo": "/images/resort/stock/plov-lyagan.jpg",
    "alt": "Плов на общем блюде"
  }
];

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
