import type { ImageAsset } from "@/content/types";
import type { Locale } from "@/i18n/config";
import { frameStyle, imageStyle } from "@/lib/images";
import { text } from "@/lib/localize";
import { SplitReveal } from "@/components/motion/SplitReveal";
import { SnowRidge } from "@/components/motion/SnowRidge";
import { NightSparkles } from "@/components/motion/NightSparkles";

/**
 * Фон шапки: либо кадр из реестра с тремя подписями, либо загруженный
 * оператором — у такого подпись одна, и притворяться, что их три, незачем.
 */
type PageHeroProps = {
  locale: Locale;
  title: string;
  lead: string;
  image?: ImageAsset;
  frame?: { src: string; localSrc?: string; position?: string };
  frameAlt?: string;
  eyebrow?: string;
};

export function PageHero({ locale, title, lead, image, frame, frameAlt, eyebrow }: PageHeroProps) {
  const style = image ? imageStyle(image) : frameStyle(frame ?? { src: "" });
  const alt = image ? text(image.alt, locale) : frameAlt ?? "";
  return (
    <section
      // Solid dark base (season-proof) so the white heading stays legible while
      // the background photo is still loading — avoids a cream/blank flash.
      className="relative isolate flex min-h-[60vh] items-end overflow-hidden -mt-[4.5rem] bg-[#0f1928]"
      aria-label={title}
    >
      {/* «Ночь в горах» (02.12.2026): фото медленно «дышит», поверх — ночная
          синева и северное сияние, внизу заснеженный край в цвет страницы. */}
      <div
        className="night-kenburns absolute inset-0 -z-20 bg-cover bg-center"
        style={style}
        role="img"
        aria-label={alt}
      />
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(6,12,23,0.55)_0%,rgba(10,20,40,0.25)_32%,rgba(11,20,36,0.7)_68%,rgba(11,20,36,0.96)_100%)]" />
      <div aria-hidden="true" className="ny-aurora -z-10 opacity-60" />
      <NightSparkles />
      <SnowRidge />

      <div className="mx-auto w-full max-w-7xl px-4 pb-10 pt-28 sm:pb-14 sm:pt-44 sm:px-6 lg:pb-20 lg:px-8">
        <div className="relative z-[3]">
          {eyebrow && (
            <p className="night-eyebrow motion-rise mb-4">
              <svg viewBox="0 0 24 24" aria-hidden="true" className="night-eyebrow-star">
                <path d="M12 2l1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8z" />
              </svg>
              {eyebrow}
            </p>
          )}
          <h1 className="display-md font-serif font-bold italic text-white [text-shadow:0_4px_30px_rgba(0,0,0,0.45)]">
            <SplitReveal text={title} immediate delay={0.15} />
          </h1>
          <p className="motion-rise mt-5 max-w-xl text-base leading-7 text-white/75" style={{ animationDelay: "420ms" }}>
            {lead}
          </p>
        </div>
      </div>
    </section>
  );
}
