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

const placementPhotos = [
  { title: "Парковка", text: "Зона у парковки и зарядной станции, где гости начинают и заканчивают визит.", photo: "/images/partners/map/parking-ev/01-1280.webp", alt: "Парковка курорта" },
  { title: "Въездные ворота", text: "Первая точка контакта с гостями, которые приезжают на курорт.", photo: "/images/partners/map/gates/01-1280.webp", alt: "Въездные ворота CHIMGAN DARBAZA" },
  { title: "Тюбинг", text: "Зона активного отдыха, где гости встречаются перед спуском и снимают видео на трассе.", photo: "/images/partners/map/tubing/01-1280.webp", alt: "Зона тюбинга на курорте" },
];

const tubingPhotos = [1, 2, 3, 4].map(number => ({
  title: `Тюбинг · фото ${number}`,
  photo: `/images/partners/instagram/tubing-${number}.webp`,
  alt: `Тюбинг в CHIMGAN DARBAZA, фото ${number} из 4`,
  text: "",
}));

export function ResortGallery({ placements = false, tubing = false }: { placements?: boolean; tubing?: boolean }) {
  const compact = placements || tubing;
  const photos = tubing ? tubingPhotos : placements ? placementPhotos : resortMoments;
  const title = tubing ? "Тюбинг в Чимгане" : placements ? "Примеры зон размещения" : "Один день в Чимгане";
  const titleId = tubing ? "tubing-gallery-title" : placements ? "placement-gallery-title" : "gallery-title";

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
    <section id={compact ? undefined : "experience"} aria-labelledby={titleId} className={compact ? "mt-7" : "mx-auto w-full max-w-6xl scroll-mt-32 px-4 pb-10 sm:px-6 sm:pb-16 lg:px-8"}>
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 id={titleId} className={compact ? "font-serif text-2xl font-bold" : "font-serif text-3xl font-bold sm:text-5xl"}>{title}</h2>
        <div className="flex shrink-0 gap-2">
          {[-1, 1].map(dir => (
            <button key={dir} type="button" aria-label={dir < 0 ? "Предыдущее фото" : "Следующее фото"} disabled={dir < 0 ? edges.first : edges.last} onClick={() => move(dir)} className="grid size-11 place-items-center rounded-full border border-[var(--line)] bg-white text-xl hover:border-[var(--sun)] disabled:opacity-40">{dir < 0 ? "←" : "→"}</button>
          ))}
        </div>
      </div>
      <div ref={rail} onScroll={updateEdges} tabIndex={0} role="region" aria-labelledby={titleId} className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3">
        {photos.map(moment => (
          <figure key={moment.title} className="w-[86%] shrink-0 snap-start sm:w-[58%] lg:w-[43%]">
            <div className={tubing ? "relative aspect-video overflow-hidden rounded-2xl" : "relative aspect-[3/2] overflow-hidden rounded-2xl"}>
              <Image src={moment.photo} alt={moment.alt} fill sizes="(min-width: 1152px) 470px, (min-width: 640px) 55vw, 85vw" className="object-cover" />
            </div>
            {moment.text && <figcaption className="pt-3"><h3 className="font-serif text-2xl font-bold">{moment.title}</h3><p className="mt-1 text-sm leading-6 text-[var(--muted)]">{moment.text}</p></figcaption>}
          </figure>
        ))}
      </div>
    </section>
  );
}
