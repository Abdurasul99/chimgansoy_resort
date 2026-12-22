import Image from "next/image";
import { CardRail } from "./CardRail";

type Moment = { time: string; title: string; text: string; facts?: string; brand: string; photo: string; alt: string; position?: string };

/** Сценарий одного дня: день → вечер → ночь. Три ночлега стоят подряд и описаны по одной схеме. */
const DAY: Moment[] = [
  {
    time: "Утро", title: "Дорога в горы",
    text: "Город остаётся позади, за воротами открываются вершины. Гости паркуются, делают первые кадры и решают, с чего начать.",
    brand: "Первая встреча: ворота, парковка, аллея.",
    photo: "/images/partners/map/gates/01-1280.webp", alt: "Въезд и ресепшен CHIMGAN DARBAZA на фоне гор",
  },
  {
    time: "День", title: "Время для драйва",
    text: "Тюбинг работает круглый год. Рядом — квадроциклы, багги и санки. Каждый спуск хочется снять и повторить.",
    brand: "Эмоция в кадре: старт, трасса, финиш.",
    photo: "/images/resort/tubing-2026-08/tube-start-valley.jpg", alt: "Тюб на старте цветной трассы с видом на долину",
  },
  {
    time: "День · обед", title: "Семейный пикник",
    text: "После спусков просыпается аппетит. На топчане хватает места всей компании: можно готовить самим или заказать блюда из ресторана.",
    brand: "Долгий контакт: общий стол и тень топчана.",
    photo: "/images/resort/gallery/gal-topchan-peaks.jpg", alt: "Топчан для пикника на фоне гор",
  },
  {
    time: "День · обед", title: "Обед в ресторане",
    text: "Для тех, кто хочет просто отдыхать. Горячий плов, национальная кухня и разговоры за общим столом, а впереди ещё полдня в горах.",
    brand: "Внимание к деталям: зал, сервировка и меню.",
    photo: "/images/resort/stock/plov-lyagan.jpg", alt: "Плов на большом блюде",
  },
  {
    time: "День · летом", title: "Отдых у воды",
    text: "После обеда темп становится спокойнее. Бассейн под открытым небом, шезлонги и бар рядом: сюда приходят на пару часов и остаются до вечера.",
    brand: "Яркий летний фон: зонты и бассейн-бар.",
    photo: "/images/resort/2026-08/pool-cabanas-valley.jpg", alt: "Бассейн с шезлонгами и видом на долину",
  },
  {
    time: "Вечер", title: "Закат на трассе",
    text: "Солнце уходит за хребет, на трассе загораются огни. Самое время для ещё одного спуска и лучших кадров дня.",
    brand: "Красивый свет для фото и видео гостей.",
    photo: "/images/resort/tubing-vecher/dusk-family-run.jpg", alt: "Семья на тюбинге на закате", position: "50% 58%",
  },
  {
    time: "Вечер", title: "Огни в горах",
    text: "Темнеет, и на топчанах включают тёплый свет. Компании собираются вместе, вспоминают день и не спешат расходиться.",
    brand: "Тёплая атмосфера: свет, пледы, общий стол.",
    photo: "/images/resort/tubing-vecher/dusk-resort-night.jpg", alt: "Топчаны с вечерней подсветкой на фоне гор", position: "50% 55%",
  },
  {
    time: "Ночь", title: "Ночь в глэмпинге", facts: "32 м² · для двоих",
    text: "Домик A-frame для пары. Панорамное окно, мягкий свет и собственный душ, а утром — горы прямо с кровати.",
    brand: "Уют для двоих: текстиль, декор, welcome-набор.",
    photo: "/images/partners/map/glamping/01-1280.webp", alt: "Интерьер глэмпинга A-frame с панорамным окном",
  },
  {
    time: "Ночь", title: "Ночь в юрте", facts: "27,8 м² · 2 гостя, до 3 с доп. местом",
    text: "Традиционная юрта с современным комфортом. Деревянный купол, тёплый пол и собственная терраса с видом на закат.",
    brand: "Национальный характер: орнамент, текстиль, декор.",
    photo: "/images/partners/map/yurts/02-1280.webp", alt: "Кровать и выход на террасу в юрте", position: "50% 65%",
  },
  {
    time: "Ночь", title: "Ночь в шале", facts: "2 спальни · 4 гостя, до 6 с доп. местами",
    text: "Дом для семьи или компании друзей. Просторная гостиная с кухней, большой стол и две отдельные спальни.",
    brand: "Семейный вечер: гостиная, кухня, детали дома.",
    photo: "/images/resort/chalet-2026-08/chalet-hall-beams.jpg", alt: "Гостиная шале с диваном и обеденным столом",
  },
];

const TABS = ["День", "Вечер", "Ночь"].map((label) => ({ label, index: label === "День" ? 0 : DAY.findIndex((m) => m.time === label) }));
const SIZES = "(min-width: 1024px) 340px, (min-width: 640px) 45vw, 80vw";

export function ResortGallery({ tubing = false }: { tubing?: boolean }) {
  if (tubing) {
    return (
      <section aria-labelledby="tubing-gallery-title" className="mt-7">
        <h2 id="tubing-gallery-title" className="mb-5 font-serif text-2xl font-bold">Тюбинг в Чимгане</h2>
        <CardRail label="Фото тюбинга">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="relative aspect-video overflow-hidden rounded-2xl bg-[var(--surface)]">
              <Image src={`/images/partners/instagram/tubing-${n}.webp`} alt={`Тюбинг в CHIMGAN DARBAZA, фото ${n} из 4`} fill sizes={SIZES} className="object-cover" />
            </div>
          ))}
        </CardRail>
      </section>
    );
  }
  return (
    <section id="experience" aria-labelledby="gallery-title" className="mx-auto w-full max-w-6xl scroll-mt-32 px-4 pb-10 sm:px-6 sm:pb-16 lg:px-8">
      <h2 id="gallery-title" className="font-serif text-4xl font-bold sm:text-5xl">Один день в Чимгане</h2>
      <p className="mb-6 mt-3 max-w-2xl text-base leading-7 text-[var(--muted)]">От первого вида на горы до ночи под звёздами. В каждой сцене есть место для бренда.</p>
      <CardRail label="Один день в Чимгане" tabs={TABS}>
        {DAY.map((m) => (
          <article key={m.title} className="flex h-full flex-col overflow-hidden rounded-3xl border border-[var(--line)] bg-white">
            <div className="relative aspect-[4/3] bg-[var(--surface)]">
              <Image src={m.photo} alt={m.alt} fill sizes={SIZES} className="object-cover" style={{ objectPosition: m.position }} />
              <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-bold">{m.time}</span>
            </div>
            <div className="flex flex-1 flex-col p-5">
              <h3 className="font-serif text-2xl font-bold">{m.title}</h3>
              {m.facts && <p className="mt-1 text-sm font-semibold">{m.facts}</p>}
              <p className="mt-2 text-sm leading-6 text-[var(--muted)]">{m.text}</p>
              <p className="mt-auto pt-4 text-sm leading-6"><span className="block border-l-4 border-[var(--sun)] pl-3">{m.brand}</span></p>
            </div>
          </article>
        ))}
      </CardRail>
    </section>
  );
}
