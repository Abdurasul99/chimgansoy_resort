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
};


/**
 * Curated for impact, not for inventory. The full archive sits directly below
 * this mosaic on the homepage — these are the frames that have to earn the
 * scroll, not a complete set. Five since 30.09.2026 (the A-frame railing
 * close-up was removed by the owner).
 *
 * Five of the six are the August-2026 shoot: the bungalows against the sky, a
 * chalet up close, the mosaic on the pool floor, the bungalows at the water,
 * the chalet terrace. The sixth is the A-frame interior, which stays because
 * the silhouette IS the product and no exterior frame conveys it.
 *
 * None of the six appears anywhere else on the homepage (2026-08-04) — the two
 * that did were the hero's own first slide and the chalet room card.
 *
 * Fewer cells, bigger cells. Seven small tiles competed with each other; six
 * with a dominant hero gives the eye somewhere to land.
 */
const CELLS: Cell[] = [
  {
    // Was poolPanorama, which is the hero's first slide, the pool room card and
    // the picnic-zone service card — one photograph doing four jobs on one page.
    image: "chaletTerraceRail",
    caption: { ru: "Терраса шале", uz: "Shale terrasasi", en: "A chalet terrace" },
    span: "md:col-span-2 md:row-span-2",
  },
  {
    // Was chaletPeaks — the chalet room card, three sections further down.
    image: "chaletFront",
    caption: { ru: "Шале крупным планом", uz: "Shale yaqindan", en: "A chalet up close" },
    span: "md:col-span-2",
  },
  {
    image: "aframeVerticalPeak",
    caption: { ru: "A-frame под вершиной", uz: "Cho'qqi ostidagi A-frame", en: "An A-frame below the peak" },
    span: "",
  },
  {
    image: "chaletBenchLawn",
    caption: { ru: "Скамья на газоне у шале", uz: "Shale yonidagi maysazordagi o'rindiq", en: "A bench on the chalet lawn" },
    span: "",
  },
  // Здесь стоял aframeGableSky (перила A-frame крупно) — владелец убрал его из
  // галереи 30.09.2026. Терраса шале встала на его место во всю ширину, иначе
  // последний ряд был бы половинкой с пустотой рядом.
  {
    image: "chaletTerrace",
    caption: { ru: "Терраса шале", uz: "Shale terrasasi", en: "The chalet terrace" },
    span: "col-span-2 md:col-span-4",
  },
];

export function BentoGallery({ locale }: { locale: Locale }) {
  return (
    <div className="grid auto-rows-[180px] grid-cols-2 gap-3 sm:auto-rows-[220px] md:grid-cols-4 md:gap-4">
      {CELLS.map((cell) => {
        const img = resortImages[cell.image];
        return (
          <figure key={cell.image} className={`bento-cell group min-w-0 ${cell.span}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              {...responsiveImg(img.localSrc ?? img.src, "(max-width: 640px) 100vw, 50vw")}
              alt={text(img.alt, locale)}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-[1.07]"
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
