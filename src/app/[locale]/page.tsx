import type { Metadata } from "next";
import { Hero } from "@/components/sections/Hero";
import { Faq } from "@/components/sections/Faq";
import { MapBlock } from "@/components/sections/MapBlock";
import { OffersSection } from "@/components/sections/OffersSection";
import { TestimonialsCarousel } from "@/components/sections/TestimonialsCarousel";
import { PhotoMarquee } from "@/components/sections/PhotoMarquee";
import { FaqJsonLd } from "@/components/seo/JsonLd";
import { BentoGallery } from "@/components/sections/BentoGallery";
import { MediaArchive } from "@/components/sections/MediaArchive";
import { WeatherPanel } from "@/components/sections/WeatherPanel";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { AnimatedStat } from "@/components/ui/AnimatedStat";
import { DayStrip } from "@/components/scenes/DayStrip";
import { HomeBooking } from "@/components/scenes/HomeBooking";
import { Manifest } from "@/components/scenes/Manifest";
import { ScenesProvider } from "@/components/scenes/ScenesProvider";
import { StayChapter } from "@/components/scenes/StayChapter";
import { StayDoors } from "@/components/scenes/StayDoors";
import "@/components/scenes/scenes.css";
import { homeGallery, resortImages } from "@/content/images";
import { poolPricing } from "@/content/pricing";
import { getPricing } from "@/lib/pricing-live";
import { dictionaries } from "@/content/translations";
import { pageSeo } from "@/content/seo";
import { getLocaleParam } from "@/lib/content";
import { buildMetadata } from "@/lib/metadata";
import { bookingView, dayView, manifestText, stayText, stayViews } from "@/lib/home-scenes";
import { imageStyle } from "@/lib/images";
import { text } from "@/lib/localize";
import { localizePath } from "@/i18n/routing";
import { getRoomPrices } from "@/lib/room-price";
import { getRoom } from "@/lib/rooms-live";
import { poolClosure } from "@/content/pool-closure";
import { activitySlugs } from "@/content/activity-slugs";
import { getServices } from "@/lib/services-live";
import { topchanPhotos } from "@/content/topchan-closure";
import { hideTopchanPhotos } from "@/lib/winter-photos";

/**
 * Revalidated every six hours because the «от …» chip is a LIVE price.
 *
 * Without this the page is fully static and the price is whatever the booking
 * engine happened to answer during the build. Exely returns an empty offer list
 * often enough — sold out, or simply slow — and when that lands on a build, every
 * room page ships «Цена при бронировании» and stays that way until somebody
 * redeploys. The operator saw exactly that on the chalet page on 2026-08-06.
 *
 * Fifteen minutes, not six hours: page revalidation reads the six-hour data
 * cache in lib/room-price.ts, so a short window costs no extra outbound
 * requests — it only decides how long a bad build stays visible. Six hours of
 * «Цена при бронировании» on a page the engine is happily quoting is too long.
 */
export const revalidate = 900;

type PageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const locale = await getLocaleParam(params);
  return buildMetadata(locale, pageSeo.home, "/");
}

// Resort numbers, not day-use numbers. "8 guests per topchan" and "10 hours
// open" used to sit here — both describe a venue you leave before dinner.
// Unit count comes from venueFacts(): 10 A-frames + 10 chalets.
const stats = [
  { value: "1700", label: { ru: "м над уровнем моря", uz: "m dengiz sathidan balandlikda", en: "m above sea level" } },
  { value: "20", label: { ru: "домиков на территории", uz: "uyça hududda", en: "cabins on the grounds" } },
  // 9, not 6 — corrected by the operator 2026-08-02 along with the pool area.
  { value: "9", label: { ru: "гектаров территории", uz: "gektar hudud", en: "hectares of grounds" } },
  { value: "45", label: { ru: "мин от Ташкента", uz: "daqiqa Toşkentdan", en: "min from Tashkent" } },
] as const;

/** Tariff line under the pool CTA, built from the single source in pricing.ts. */
// Non-breaking, like lib/tariff.ts money(): a plain space let the
// figure wrap as "100" / "000" inside the narrow hero card.
const fmt = (n: number) => n.toLocaleString("ru-RU").replaceAll(",", " ");
const poolPriceLine: Record<string, string> = {
  ru: `Пн–Чт ${fmt(poolPricing.adult.weekday)} · Пт–Вс ${fmt(poolPricing.adult.weekend)} сум со взрослого · дети 5–15 вдвое дешевле`,
  uz: `Du–Pa ${fmt(poolPricing.adult.weekday)} · Ju–Ya ${fmt(poolPricing.adult.weekend)} söm kattalar uçun · 5–15 yoşli bolalarga ikki baravar arzon`,
  en: `Mon–Thu ${fmt(poolPricing.adult.weekday)} · Fri–Sun ${fmt(poolPricing.adult.weekend)} UZS per adult · ages 5–15 half price`,
};

/** Band under the two stay cards. It ran photo-free at first, then led with a
 *  rendering because no photograph of the pool existed. Since the August-2026
 *  shoot it leads with `poolPanorama` — the built pool, swim-up bar and all. */
const poolBand = {
  ru: {
    label: "Бассейн",
    title: "Включён в проживание",
    // "до 4 гостей" was the bungalow's capacity leaking into the pool pitch.
    // The pool itself has no cap — rooms.ts, the form and both AIs all say so.
    copy: "Гостям шале и глэмпинга бассейн входит в стоимость. Можно забронировать и отдельно — тариф на целый день, гостей без ограничения.",
    book: "Забронировать бассейн",
    cta: "Подробнее",
  },
  uz: {
    label: "Basseyn",
    title: "Yaşaş narxiga kiritilgan",
    copy: "Şale va glemping mehmonlari uçun basseyn narxga kiritilgan. Alohida ham bron qiliş mumkin — kun böyi tarif, mehmonlar soni çeklanmagan.",
    book: "Basseynni bron qiliş",
    cta: "Basseyn haqida",
  },
  en: {
    label: "The pool",
    title: "Included with every stay",
    copy: "Chalet and glamping guests get the pool as part of the rate. It can also be booked on its own — a full-day pass, with no cap on group size.",
    book: "Book the pool",
    cta: "About the pool",
  },
} as const;

/**
 * Главная ведёт гостя сценами (30.12.2026, владелец: «дизайн полностью
 * поменяй по логике chimgan-darbaza.netlify.app»): вечер на первом экране →
 * рассказ о месте → три двери → вход в каждый домик → один день в горах →
 * акции с условиями → календарь с живыми ценами. Дальше — то, что было:
 * погода, отзывы, галерея, вопросы, карта.
 *
 * Карточки домиков и услуг, «Горный курорт в кадрах», лента «День на курорте»
 * и полоса «Забронируйте лучшие даты» отсюда ушли: главы, лента дня и
 * календарь говорят то же самое. Каталог домиков остался на /nomera.
 */
export default async function HomePage({ params }: PageProps) {
  const locale = await getLocaleParam(params);
  // One read for the whole page: the hero, the day strip and the FAQ all quote prices.
  const livePricing = await getPricing();
  // Скрытые в /admin/uslugi активности уходят и с первого экрана, и из ленты дня.
  const shown = (await getServices()).map((x) => x.slug);
  const winterActivities = activitySlugs.filter((x) => shown.includes(x));

  // «От …» за ночь: цена оператора из /admin/nomera главнее цены из Exely.
  const engine = await getRoomPrices();
  const manual = await Promise.all((["glamping", "cottage", "yurt"] as const).map(async (slug) => [slug, (await getRoom(slug))?.priceFrom] as const));
  const prices = { ...engine, ...Object.fromEntries(manual.filter(([, v]) => v)) } as Record<string, number>;
  const stays = stayViews(locale, prices);
  const stayCopy = stayText(locale);
  const dict = dictionaries[locale];

  return (
    <ScenesProvider>
      {/* FAQ rich-result markup (the FAQ section renders lower on the page) */}
      <FaqJsonLd locale={locale} />

      <Hero locale={locale} pricing={livePricing} activities={winterActivities} />

      {/* ── О месте: текст загорается по словам, лента фото, цифры ── */}
      <section className="sc sc-about" id="about">
        <p className="sc-eyebrow">CHIMGAN DARBAZA RESORT</p>
        <Manifest text={manifestText(locale)} />
        <div className="sc-about-strip">
          <PhotoMarquee locale={locale} />
        </div>
        <div className="sc-numbers">
          {stats.map((stat, i) => (
            <div key={stat.value} className="sc-number motion-reveal" data-delay={String(i * 80)}>
              <b>
                <AnimatedStat value={parseInt(stat.value)} />
              </b>
              <span>{stat.label[locale]}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ── Проживание: двери и вход в каждый домик ── */}
      <StayDoors stays={stays} copy={stayCopy} />
      {stays.map((room) => (
        <StayChapter key={room.slug} room={room} copy={stayCopy} />
      ))}

      {/* ── Завтрак, активности, тюбинг, ресторан, топчан — с ценами ── */}
      <DayStrip view={dayView(locale, livePricing, winterActivities)} />

      {/* Бассейн закрыт до сезона (content/pool-closure.ts) — полоса вернётся
          вместе с флагом. */}
      {!poolClosure.closed && (
        <section className="px-4 pt-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <div
              className="motion-reveal mt-6 grid overflow-hidden rounded-3xl bg-[var(--mountain)] text-white lg:grid-cols-[1.05fr_1fr]"
              data-delay="120"
            >
              <figure className="relative order-first min-h-[240px] sm:min-h-[320px] lg:order-last lg:min-h-[380px]">
                {/* Was poolPanorama — which is also the hero, and on a phone the
                    hero no longer rotates, so this band was showing the top of the
                    page again one screen later. The steps read as "pool" just as
                    fast and belong to nothing else on this page. */}
                <div
                  className="absolute inset-0 bg-cover bg-center"
                  style={imageStyle(resortImages.poolStepsTall)}
                  role="img"
                  aria-label={text(resortImages.poolStepsTall.alt, locale)}
                />
              </figure>
  
              <div className="p-7 sm:p-9 lg:self-center">
                <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--sun)]">
                  {poolBand[locale].label}
                </p>
                <h3 className="mt-3 font-serif text-2xl font-semibold leading-tight sm:text-3xl">
                  {poolBand[locale].title}
                </h3>
                <p className="mt-3 max-w-xl text-sm leading-7 text-white/70">{poolBand[locale].copy}</p>
                {/* The band only linked to the pool's description page, so the
                    one thing bookable without an overnight stay had no way to be
                    booked from the homepage. `reload` forces a full navigation so
                    Exely's loader mounts on /bron and reads room-type from the
                    query — that is where the guest enters their details and gets
                    the confirmation e-mail. */}
                {/* Oversized on purpose. The pool is the only thing on this page
                    a guest can buy without booking a night, and it was previously
                    represented by a button the same size as everything else. */}
                <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <a
                    href={localizePath(locale, "/nomera/pool#pool-request")}
                    className="btn-press inline-flex items-center justify-center gap-2.5 rounded-full bg-gradient-to-b from-[var(--sun)] to-[var(--sun-dark)] px-8 py-5 text-lg font-extrabold text-[var(--on-accent)] shadow-[0_14px_34px_-10px_rgba(220,140,0,0.75)] transition-all duration-300 hover:brightness-[1.04] sm:text-xl"
                  >
                    <svg aria-hidden className="h-6 w-6 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                      <path d="M2 16c1.5 0 1.5 1.2 3 1.2S6.5 16 8 16s1.5 1.2 3 1.2S12.5 16 14 16s1.5 1.2 3 1.2S18.5 16 20 16M2 20c1.5 0 1.5 1.2 3 1.2S6.5 20 8 20s1.5 1.2 3 1.2S12.5 20 14 20s1.5 1.2 3 1.2S18.5 20 20 20M8 14V5a2 2 0 1 1 4 0M16 14V5a2 2 0 1 1 4 0" />
                    </svg>
                    {poolBand[locale].book}
                    <span aria-hidden className="text-2xl leading-none">→</span>
                  </a>
                  <a
                    href={localizePath(locale, "/nomera/pool")}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full px-5 py-3 text-sm font-bold text-white/75 underline-offset-4 transition-colors hover:text-white hover:underline"
                  >
                    {poolBand[locale].cta}
                  </a>
                </div>
  
                {/* The tariff, so the button isn't a leap of faith */}
                <p className="mt-4 text-sm font-semibold text-white/60">
                  {poolPriceLine[locale]}
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      <OffersSection locale={locale} />

      <HomeBooking view={bookingView(locale, stays)} locale={locale} />

      {/* ── Weather panel — live mountain conditions ──── */}
      <section className="py-10 sm:py-14">
        <WeatherPanel locale={locale} />
      </section>

      {/* ── Reviews — cinematic carousel ──────────────── */}
      <TestimonialsCarousel locale={locale} />

      {/* ── Gallery ───────────────────────────────────── */}
      <section className="bg-[var(--surface)] px-4 py-14 sm:py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="motion-reveal">
            <SectionHeader title={dict.home.galleryTitle} align="center" />
          </div>
          {/* Bento mosaic — curated real photos with hover captions */}
          <div className="mt-10 motion-reveal" data-delay="100">
            <BentoGallery locale={locale} />
          </div>

          {/* What the rest of the page has not already shown, each frame
              opening in the lightbox. It used to be a complete set, mosaic
              cells and strip frames included, which is how the same photographs
              came round three times on one scroll. Same component the
              day-product pages use. See the note on homeGallery for why seven. */}
          <div className="mt-12 motion-reveal" data-delay="140">
            <MediaArchive locale={locale} images={homeGallery} exclude={hideTopchanPhotos() ? topchanPhotos : []} />
          </div>
        </div>
      </section>

      {/* ── FAQ ───────────────────────────────────────── */}
      <section className="px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-8 sm:gap-12 lg:grid-cols-[0.65fr_1.35fr]">
            <div className="motion-reveal">
              <SectionHeader title={dict.home.faqTitle} />
            </div>
            <Faq locale={locale} pricing={livePricing} />
          </div>
        </div>
      </section>

      {/* ── Map ───────────────────────────────────────── */}
      <section className="bg-[var(--surface)] px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <MapBlock locale={locale} />
        </div>
      </section>
    </ScenesProvider>
  );
}
