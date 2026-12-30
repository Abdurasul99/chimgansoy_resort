import { promotions } from "@/content/promotions";
import { resortImages } from "@/content/images";
import { dictionaries } from "@/content/translations";
import type { Locale } from "@/i18n/config";
import { localizePath } from "@/i18n/routing";
import { imageStyle } from "@/lib/images";
import { promoBookable } from "@/lib/promo-nights";
import { text } from "@/lib/localize";
import { snowSeason } from "@/lib/winter-photos";
import { ButtonLink } from "@/components/ui/ButtonLink";

type PromoBandProps = {
  locale: Locale;
};

export function PromoBand({ locale }: PromoBandProps) {
  const dict = dictionaries[locale];
  /**
   * Подзаголовок полосы — название акции, пока на неё можно заехать.
   *
   * Здесь стоял голый бейдж без проверки срока: «−33%» висел бы над кнопкой
   * «Забронировать» и в октябре, а бейдж без названия («Вс–Чт · −33%») читался
   * как скидка на любую бронь в движке, где её нет. После срока полоса
   * остаётся — просто без акции.
   */
  const promo = promoBookable() ? promotions.find((p) => p.slug === "2plus1") : undefined;

  return (
    <section className="relative isolate overflow-hidden bg-[var(--mountain)] px-4 py-16 text-white sm:px-6 lg:px-8">
      {/* Texture, not a subject: 50% opacity under a 0.92→0.44 dark gradient.
          It was aframeLawnBanner, which is the glamping room card higher up
          the homepage — the one place a repeat costs nothing to fix, since
          almost nothing of this frame survives the overlay anyway.

          Затем здесь стоял horseRiding — всадники в европейской конкурной
          экипировке из фотобанка. Под градиентом от него не оставалось ничего,
          но чужой кадр в вёрстке рано или поздно всплывает где-то ещё, поэтому
          заменён нашей же трассой тюбинга. */}
      <div
        className="absolute inset-0 -z-20 bg-cover bg-center opacity-70"
        style={imageStyle(snowSeason() ? resortImages.winterChalets : resortImages.tubingTwoLanesValley)}
        aria-hidden="true"
      />
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(9,16,29,0.92),rgba(9,16,29,0.62),rgba(9,16,29,0.44))]" />
      <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[1.1fr_0.7fr] lg:items-center">
        <div>
          {promo && (
            <p className="text-xs font-bold uppercase text-white">{text(promo.title, locale)}</p>
          )}
          <h2 className="mt-3 max-w-3xl font-serif text-4xl font-semibold leading-tight sm:text-5xl">
            {dict.home.finalOfferTitle}
          </h2>
          <p className="mt-4 max-w-2xl text-base leading-7 text-white">{dict.home.finalOfferText}</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row lg:justify-end">
          <ButtonLink href={localizePath(locale, "/bron")} variant="light" reload>
            {dict.bookNow}
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
