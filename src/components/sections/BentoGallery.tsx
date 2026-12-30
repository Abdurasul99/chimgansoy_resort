import type { Locale } from "@/i18n/config";
import { responsiveImg } from "@/lib/images";
import { resortImages } from "@/content/images";
import { text } from "@/lib/localize";

/**
 * BentoGallery — asymmetric editorial mosaic of the best real photos.
 * Cells span different grid areas (bento-box style); each photo zooms on
 * hover and its caption slides up. Pure CSS, no JS.
 */

type Cell = {
  image: keyof typeof resortImages;
  caption: { ru: string; uz: string; en: string };
  /** tailwind col/row span classes for the desktop grid */
  span: string;
  /** Клетка в две колонки — на компьютере кадр крупнее. */
  wide?: boolean;
};


/**
 * Curated for impact, not for inventory. The full archive sits directly below
 * this mosaic on the homepage — these are the frames that have to earn the
 * scroll, not a complete set. None of them appears anywhere else on the
 * homepage (2026-08-04; scripts/check-home-photos.js).
 *
 * Fewer cells, bigger cells: seven small tiles competed with each other.
 */
/*
 * 10.12.2026 владелец: «убрать бессмысленные фото и добавить фотки юрт». Ушли
 * три кадра, где не видно, что это за место: перила террасы шале крупно
 * (chaletTerraceRail), дверь с номером 105 (aframeVerticalPeak) и забор
 * террасы во всю ширину (chaletTerrace). Вместо них — юрта.
 *
 * Все кадры юрты сняты вертикально (9:16), поэтому сетка теперь другая:
 * юрта по краям — две высокие клетки во всю высоту галереи, между ними шале
 * и газон, и квадрат с видом с террасы юрты. На компьютере места заданы
 * явно (col-start/row-start), на телефоне — порядком в списке: две высокие
 * юрты и два кадра шале столбиком рядом с первой.
 *
 * Кровать под куполом (yurtBedCrown) — не здесь: это карточка юрты в
 * «Проживании» выше по странице.
 */
const CELLS: Cell[] = [
  {
    // Кровать с выходом на террасу (yurtBedTerraceDoor) — в главе юрты.
    image: "yurtBedCurtains",
    caption: { ru: "Юрта: кровать у окна", uz: "Yurta: deraza yonidagi karavot", en: "The yurt: the bed by the window" },
    span: "row-span-2 md:col-start-1 md:row-start-1",
  },
  {
    // Was chaletPeaks — the chalet room card, three sections further down.
    // Then chaletFront — владелец 14.12.2026 убрал его «отовсюду».
    image: "chaletStreetCurve",
    caption: { ru: "Шале крупным планом", uz: "Şale yaqindan", en: "A chalet up close" },
    span: "md:col-span-2 md:col-start-2 md:row-start-1",
    wide: true,
  },
  {
    image: "chaletBenchLawn",
    caption: { ru: "Скамья на газоне у шале", uz: "Şale yonidagi maysazordagi örindiq", en: "A bench on the chalet lawn" },
    span: "md:col-start-2 md:row-start-2",
  },
  {
    image: "yurtTerraceView",
    caption: { ru: "Вид с террасы юрты", uz: "Yurta terrasasidan manzara", en: "The view from the yurt's terrace" },
    span: "row-span-2 md:row-span-1 md:col-start-3 md:row-start-2",
  },
  {
    image: "yurtSofaLattice",
    caption: { ru: "Решётчатая стена юрты", uz: "Yurtaning panjarali devori", en: "The yurt's lattice wall" },
    span: "row-span-2 md:col-start-4 md:row-start-1",
  },
];

export function BentoGallery({ locale }: { locale: Locale }) {
  return (
    <div className="grid auto-rows-[180px] grid-cols-2 gap-3 sm:auto-rows-[220px] md:grid-cols-4 md:gap-4 lg:auto-rows-[260px]">
      {CELLS.map((cell) => {
        const img = resortImages[cell.image];
        return (
          <figure key={cell.image} className={`bento-cell group min-w-0 ${cell.span}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              // Клетка — полэкрана на телефоне и четверть на компьютере;
              // запас — на снимки 3:2, обрезанные по высоте.
              {...responsiveImg(img.localSrc ?? img.src, `(max-width: 767px) 50vw, ${cell.wide ? "640px" : "400px"}`)}
              alt={text(img.alt, locale)}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-[1.07]"
              style={{ objectPosition: img.position ?? "center" }}
            />
            <figcaption className="bento-caption">
              {text(cell.caption, locale)}
            </figcaption>
          </figure>
        );
      })}
    </div>
  );
}
