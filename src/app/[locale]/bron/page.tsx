import type { Metadata } from "next";
import { PageHero } from "@/components/sections/PageHero";
import { ExelyBookingEngine } from "@/components/sections/ExelyBookingEngine";
import { BookingTermsNotice } from "@/components/sections/BookingTermsNotice";
import { dictionaries } from "@/content/translations";
import { pageSeo } from "@/content/seo";
import { getLocaleParam } from "@/lib/content";
import { getPricing } from "@/lib/pricing-live";
import { buildMetadata } from "@/lib/metadata";
import { seasonImage } from "@/lib/winter-photos";

/** Раз в час: шапка сама меняется с зимней на летнюю (lib/winter-photos.ts). */
export const revalidate = 3600;

type PageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const locale = await getLocaleParam(params);
  return buildMetadata(locale, pageSeo.booking, "/bron");
}

/**
 * Booking page — hosts the Exely Booking Engine. The head loader (see
 * [locale]/layout.tsx) embeds the engine into #be-booking-form. Kept clean per
 * Exely's checklist: no search form, no room/promo lists. The only extra is a
 * direct-contact fallback that appears ONLY if the engine fails to load (it
 * can't reach its Uzbekistan data host from some countries) — see
 * ExelyBookingEngine.
 */
export default async function BookingPage({ params }: PageProps) {
  const locale = await getLocaleParam(params);
  const dict = dictionaries[locale];
  const live = await getPricing();

  return (
    <>
      <PageHero
        locale={locale}
        title={dict.pages.booking.title}
        lead={dict.pages.booking.lead}
        image={seasonImage("winterAframesPeak", "aframeLawnBanner")}
        eyebrow="CHIMGAN DARBAZA"
        size="compact"
      />

            <ExelyBookingEngine locale={locale} />

      {/* Условия — сразу под движком: гость дочитал цену и должен понимать, что
          домик держится за ним оплатой, а не выбором даты. Туристский сбор — в
          том же блоке (черновик владельца 18.12.2026); до этого — отдельной
          плашкой под ним. Сбор в сумму движка не входит и платится на ресепшене,
          поэтому стоит там, где человек смотрит на сумму. Число живое: /admin → Цены. */}
      <section className="px-4 pb-14 sm:px-6 lg:px-8">
        <div className="mx-auto w-full max-w-3xl">
          <BookingTermsNotice locale={locale} variant="booking" levy={live.touristTax.nonResident} />
        </div>
      </section>
    </>
  );
}
