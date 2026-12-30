import type { Locale } from "@/i18n/config";
import { resortImages } from "@/content/images";
import stripSizes from "@/content/strip-sizes.json";
import { topchanPhotos } from "@/content/topchan-closure";
import { hideTopchanPhotos } from "@/lib/winter-photos";
import { text } from "@/lib/localize";

/**
 * PhotoMarquee — two infinite film strips of real resort photos drifting in
 * opposite directions. Pure CSS animation (translateX on a duplicated track,
 * GPU-composited), pauses on hover so people can actually look at a photo.
 */

/**
 * The strip is the first thing under the hero, so it states what this place is.
 *
 * The two rows now carry different subjects rather than the same subject twice:
 * Row A is the August-2026 shoot — the pool and the chalets, alternating, which
 * are the two things sold. Row B is the grounds and the insides — topchans
 * under the ridge, the path between the cabins, a chalet dining room, an
 * A-frame lounge.
 *
 * Row A alternates pool/cabin deliberately. Six of the same in a row is
 * unreadable at marquee size: the eye gets one long blur and learns nothing.
 * The same rule retired an earlier Row B that was six interior close-ups (a
 * minibar, a made bed, a kitchen worktop) passing as a blur of beige — which
 * is why Row B is grounds-first, with only two interiors in it.
 *
 * Nothing here is a rendering, nothing is from the construction-era set where
 * the ground is still geotextile and sand, and — since 2026-08-04 — nothing
 * here appears anywhere else on the homepage. `poolDeckChalets` left because
 * it is the hero's third slide; `aframeLawnWide` left because it carries a
 * tower crane in the sky, which nobody had caught while it sat in a strip
 * that never stops moving.
 */
/*
 * 10.12.2026, владелец по скриншоту ленты: убрать терраса шале крупным планом
 * (chaletDuskFacade), голую вершину без курорта (mountainRidge) и пустую
 * дорогу между домиками (galPathway) — «заменить их на юрту». На их места —
 * три интерьера юрты, каждый между двумя наружными кадрами, чтобы ряд не
 * слипся в бежевое пятно (см. выше). Кровать под куполом (yurtBedCrown) —
 * карточка юрты в «Проживании», вид с террасы и стену-решётку забрала
 * «Фотогалерея»: один кадр — одна зона.
 */
/*
 * 14.12.2026 владелец: chaletLawn и chaletRowTall «убрать отовсюду». На их
 * места — шале на фоне гор и A-frame с горами за ним: лента не короче экрана
 * (ряды 5 и 4, пока топчаны закрыты), интерьеры по-прежнему через один, два
 * A-frame — в разных рядах.
 */
/*
 * 30.12.2026: главы «войти внутрь» показывают внутри каждого домика по четыре
 * кадра, и часть их стояла здесь. Освободили: обеденная шале, гостиная
 * глэмпинга, кресла юрты и A-frame с двумя вершинами — на их места встали
 * кадры, которых на главной больше нет нигде.
 */
const ROW_A = [
  "yurtMinibar",
  "chaletRowMountains",
  "aframeChairsWindow",
  "aframeRowRoad",
  "chaletExterior",
  "chaletPeaks",
] as const;

const ROW_B = [
  "galTopchanPeaks",
  "chaletBedroomTwin",
  "galTopchanRidge",
  "chaletPathTrees",
  "yurtBedTv",
  "galTopchanRow",
] as const;

/**
 * The strip's own copy of a photograph, 560px tall.
 *
 * The cards render at ~250px, and the masters are 2200–2400px files: about
 * 4 MB for a decorative band that sits above anything a guest can act on, and
 * competes with the hero's own photograph for the first seconds of bandwidth.
 * scripts/make-strip-derivatives.js writes these — an AVIF for everyone and a
 * JPEG for browsers without it; 5.7 MB became 360 KB.
 *
 * There is no runtime fallback to the master: this is a server component, and
 * shipping a client component purely to catch a missing file would cost more
 * than the problem. `scripts/check-home-photos.js` asserts that every key in
 * the strip has a derivative, so a frame added without regenerating fails the
 * check rather than reaching a guest as a broken image.
 */
function strip(full: string): { src: string; avif: string; width?: number; height?: number } {
  const name = full.split("/").pop()!.replace(/\.(png|webp|jpeg)$/i, ".jpg");
  const src = `/images/resort/strip/${name}`;
  const [width, height] = (stripSizes as Record<string, number[]>)[name] ?? [];
  return { src, avif: src.replace(/\.jpg$/, ".avif"), width, height };
}

function Card({ imageKey, locale, alt }: { imageKey: keyof typeof resortImages; locale: Locale; alt: boolean }) {
  const img = resortImages[imageKey];
  const { avif, ...file } = strip(img.localSrc ?? img.src);
  return (
    <div className="marquee-card">
      <picture>
        <source type="image/avif" srcSet={avif} />
        <img
          {...file}
          alt={alt ? text(img.alt, locale) : ""}
          loading="lazy"
          decoding="async"
        />
      </picture>
    </div>
  );
}

function Strip({ keys, reverse, locale }: { keys: readonly (keyof typeof resortImages)[]; reverse?: boolean; locale: Locale }) {
  return (
    <div className="marquee-strip" aria-hidden="true">
      <div className={`marquee-track ${reverse ? "marquee-track--reverse" : ""}`}>
        {keys.map((key) => (
          <Card key={key} imageKey={key} locale={locale} alt />
        ))}

        {/* The second copy exists only to make `translateX(-50%)` loop without
            a seam. It is desktop-only for two reasons: below 1024px the track
            no longer animates (it is swiped instead — see globals.css), so
            there is nothing for it to hide; and a strip you scroll by hand
            would show the same six photos twice in a row, which is precisely
            the repetition the operator asked us to get rid of.

            `lg:contents`, not `lg:flex`: the copies have to become flex items
            of the track itself, not children of a nested box. */}
        <div className="hidden lg:contents">
          {keys.map((key) => (
            <Card key={`dup-${key}`} imageKey={key} locale={locale} alt={false} />
          ))}
        </div>
        {/* Зимой в ряду четыре-пять кадров — короче широкого экрана, и справа
            оставалась пустота (на 1920 px — до 500 px, 30.12.2026). Там ряд
            повторяется ещё раз; лента вдвое длиннее, и такт в globals.css
            вдвое дольше — скорость та же. */}
        <div className="hidden min-[1400px]:contents">
          {[...keys, ...keys].map((key, i) => (
            <Card key={`wide-${i}-${key}`} imageKey={key} locale={locale} alt={false} />
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Зимой и пока топчаны закрыты (hideTopchanPhotos), их три кадра из ленты уходят. Во
 * втором ряду осталось бы три фото — короче экрана, и бесконечная лента на
 * широком мониторе показывала бы разрыв. Поэтому оставшиеся девять делятся
 * на ряды 5 и 4.
 */
const rows = (): [readonly (keyof typeof resortImages)[], readonly (keyof typeof resortImages)[]] => {
  if (!hideTopchanPhotos()) return [ROW_A, ROW_B];
  const rest = ROW_B.filter((k) => !topchanPhotos.includes(k));
  return [ROW_A.slice(0, 5), [ROW_A[5], ...rest]];
};

export function PhotoMarquee({ locale }: { locale: Locale }) {
  const [rowA, rowB] = rows();
  return (
    <section className="overflow-hidden py-4 sm:py-6" aria-label={locale === "uz" ? "Kurort suratlari" : locale === "en" ? "Resort photos" : "Фото курорта"}>
      <Strip keys={rowA} locale={locale} />
      <div className="h-3 sm:h-4" />
      <Strip keys={rowB} reverse locale={locale} />
    </section>
  );
}
