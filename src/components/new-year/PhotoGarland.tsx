import { responsiveImg } from "@/lib/images";
import { SplitReveal } from "@/components/motion/SplitReveal";

export type GarlandPhoto = { src: string; alt: string; caption: string };

/**
 * «Курорт в кадре» — фото-гирлянда на зимнем экране (владелец, 01.12.2026:
 * «вот новые фотки, добавь на новогодний фон»).
 *
 * Съёмка дневная и осенняя (29.09.2026): зелёная трава, снег только на
 * вершинах. Перекрашивать кадры в зиму нельзя — на сайте только настоящие
 * фото. Поэтому они не фон, а полароиды на проводе с лампочками: дневные
 * снимки, развешанные в праздничной ночи, — как фотографии на ёлке.
 *
 * Без JavaScript: провод — SVG-фон у каждого места, лампочка — псевдоэлемент,
 * качание — CSS (globals.css, блок «ФОТО-ГИРЛЯНДА»). На телефоне ряд листается
 * пальцем, на компьютере — два провода по четыре кадра.
 */
export function PhotoGarland({ title, lead, photos }: { title: string; lead: string; photos: GarlandPhoto[] }) {
  return (
    <section aria-labelledby="ny-photos-title" className="relative bg-[#0b1424] pb-16 text-[#eef3fa] lg:pb-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 id="ny-photos-title" className="m-0 font-serif text-[clamp(2.2rem,6vw,3.4rem)] font-bold italic leading-none">
          <SplitReveal text={title} />
        </h2>
        <span aria-hidden="true" className="night-flourish motion-reveal" />
        <p className="mb-0 mt-4 max-w-xl text-[1rem] leading-relaxed text-[#a6b6cb]">{lead}</p>
      </div>
      <ul className="ny-pg" aria-label={title}>
        {photos.map((p, i) => (
          <li key={p.src} className="ny-pg-slot" style={{ ["--i" as string]: i }}>
            <figure className="ny-pg-card">
              {/* eslint-disable-next-line @next/next/no-img-element -- srcset из оптимизатора, как в карточках экрана */}
              <img
                {...responsiveImg(p.src, "(min-width: 1024px) 300px, 64vw")}
                alt={p.alt}
                width={1200}
                height={1200}
                loading="lazy"
                decoding="async"
              />
              <figcaption>{p.caption}</figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </section>
  );
}
