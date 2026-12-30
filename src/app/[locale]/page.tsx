import type { Metadata } from "next";
import { HERO_PHONE, HERO_SLIDES } from "@/content/hero-slides";
import Link from "next/link";
import { Hero } from "@/components/sections/Hero";
import { RoomCatalog } from "@/components/sections/RoomCatalog";
import { HomeDayCards } from "@/components/sections/HomeDayCards";
import { Faq } from "@/components/sections/Faq";
import { MapBlock } from "@/components/sections/MapBlock";
import { OffersSection } from "@/components/sections/OffersSection";
import { PromoBand } from "@/components/sections/PromoBand";
import { TestimonialsCarousel } from "@/components/sections/TestimonialsCarousel";
import { PhotoMarquee } from "@/components/sections/PhotoMarquee";
import { FaqJsonLd } from "@/components/seo/JsonLd";
import { BentoGallery } from "@/components/sections/BentoGallery";
import { MediaArchive } from "@/components/sections/MediaArchive";
import { WeatherPanel } from "@/components/sections/WeatherPanel";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { AnimatedStat } from "@/components/ui/AnimatedStat";
import { homeGallery, resortImages } from "@/content/images";
import { poolPricing } from "@/content/pricing";
import { getPricing } from "@/lib/pricing-live";
import { homeShowcase } from "@/content/home-showcase";
import { dictionaries } from "@/content/translations";
import { pageSeo } from "@/content/seo";
import { getLocaleParam } from "@/lib/content";
import { buildMetadata } from "@/lib/metadata";
import { imageStyle, optimizedSrc } from "@/lib/images";
import { text } from "@/lib/localize";
import { localizePath } from "@/i18n/routing";
import { getRoomPrices, priceChip } from "@/lib/room-price";
import { clock } from "@/components/ui/Clock";
import { stayRules } from "@/content/pricing";
import { poolClosure } from "@/content/pool-closure";
import { activitySlugs } from "@/content/activity-slugs";
import { topchanClosure, topchanPhotos } from "@/content/topchan-closure";
import { getServices } from "@/lib/services-live";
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

/** Everything a guest can book or visit, each on its own page. */
const STAY_CATEGORIES: { href: string; label: Record<string, string> }[] = [
  { href: "/nomera/glamping", label: { ru: "Глэмпинг", uz: "Glemping", en: "Glamping" } },
  { href: "/nomera/cottage", label: { ru: "Шале", uz: "Şale", en: "Chalet" } },
  { href: "/nomera/yurt", label: { ru: "Юрта", uz: "Yurta", en: "Yurt" } },
  { href: "/tubing", label: { ru: "Тюбинг-горка", uz: "Tyubing tepaligi", en: "Tubing hill" } },
  // Топчан — на свою страницу с формой, а не на «Пикник-зону»: та услуга скрыта
  // в панели, и ссылка уводила бы в общий каталог.
  { href: "/topchan", label: { ru: "Топчан", uz: "Topçan", en: "Topchan" } },
].filter((c) => !(topchanClosure.closed && c.href === "/topchan"));

/** Багги, «Снежок» и санки — общей ссылкой на прайс активностей. */
const ACTIVITIES_LINK = { href: "/services", label: { ru: "Активности на снегу", uz: "Qordagi faol dam oliş", en: "Snow activities" } };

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

export default async function HomePage({ params }: PageProps) {
  const locale = await getLocaleParam(params);
  // One read for the whole page: the hero buttons and the FAQ both quote prices.
  const livePricing = await getPricing();
  // Скрытые в /admin/uslugi активности уходят и с первого экрана, и из карточек.
  const shown = (await getServices()).map((x) => x.slug);
  const winterActivities = activitySlugs.filter((x) => shown.includes(x));

  // Live "от …" prices from the booking engine, resolved on the server because
  // RoomCatalog is a client component. Six-hour cache, and an unreachable
  // engine simply yields no chip — see lib/room-price.ts.
  const prices = await getRoomPrices();
  const priceChips = Object.fromEntries(
    Object.entries(prices).map(([slug, value]) => [slug, priceChip(value, locale)]),
  );
  const dict = dictionaries[locale];

  return (
    <>
      {/* Preload the first hero photo at high priority so it paints fast (LCP)
          and the dark hero base shows for as little time as possible.
          (React 19 hoists this <link> into <head>.) Тот же вариант, что выберет
          CSS фона (lib/images.ts): до 640 px — 1080, шире — 1920. */}
      <link
        rel="preload"
        as="image"
        href={optimizedSrc(HERO_PHONE, 1080)}
        media="(max-width: 639px)"
        fetchPriority="high"
      />
      <link
        rel="preload"
        as="image"
        href={optimizedSrc(HERO_SLIDES[0], 1920)}
        media="(min-width: 640px)"
        fetchPriority="high"
      />

      {/* FAQ rich-result markup (the FAQ section renders lower on the page) */}
      <FaqJsonLd locale={locale} />

      {/* ── Hero ──────────────────────────────────────── */}
      <Hero locale={locale} pricing={livePricing} activities={winterActivities} />

      {/* ── Действующие акции — сразу под первым экраном ──────────────
          Стояли перед отзывами, на пятом экране: до них доскроллили единицы,
          а приходят из сторис именно за поводом. Теперь карточка «−33%» видна
          в герое, а ссылка с неё ведёт сюда — на экран ниже, где у каждой
          акции написаны условия. Сначала повод, потом фотографии и отзывы. */}
      <OffersSection locale={locale} />

      {/* ── Living photo strip — real 2026 shots ──────── */}
      <PhotoMarquee locale={locale} />

      {/* ── Stays — the primary product, first thing under the strip ──
          This slot used to hold the day-use price list. The site sells nights
          now: two stay formats, then the pool that comes with both. ── */}
      <section id="stay" className="bg-[var(--paper)] px-4 py-20 sm:py-28 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="motion-reveal max-w-2xl">
              <div className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--accent-ink)]">
                <span>{dict.home.stayEyebrow}</span>
                <span className="h-px w-10 bg-[var(--accent-strong)]/40" />
                {/* Часы заезда собираются из stayRules, а не вписаны цифрами:
                    строка с «15:00» руками пережила бы правку константы. */}
                <span className="text-[var(--muted)]">
                  {clock(
                    locale === "ru"
                      ? `заезд ${stayRules.checkIn} · выезд ${stayRules.checkOut}`
                      : locale === "uz"
                        ? `kiriş ${stayRules.checkIn} · çiqiş ${stayRules.checkOut}`
                        : `check-in ${stayRules.checkIn} · check-out ${stayRules.checkOut}`,
                  )}
                </span>
              </div>
              <h2 className="motion-reveal-mask mt-4 font-serif text-[clamp(2.4rem,6vw,4.2rem)] font-semibold leading-[1.02] text-[var(--ink)]">
                {dict.home.roomsTitle}
              </h2>
              <p className="mt-5 text-base leading-7 text-[var(--muted)]">{dict.home.roomsText}</p>
              {/* Category chips. "Смотреть все" alone landed everyone on the
                  room catalogue, which does not hold the pool, the tubing hill
                  or the picnic area — each of those has its own page now, so
                  each gets its own way in. */}
              <ul className="mt-6 flex flex-wrap gap-2">
                {[...STAY_CATEGORIES, ...(winterActivities.length ? [ACTIVITIES_LINK] : [])].map((c) => (
                  <li key={c.href}>
                    <Link
                      href={localizePath(locale, c.href)}
                      className="inline-flex min-h-10 items-center rounded-full border border-[color:var(--line-strong)] bg-[var(--surface-warm)] px-4 py-1.5 text-sm font-semibold text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-ink)]"
                    >
                      {c.label[locale]}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <ButtonLink
              href={localizePath(locale, "/nomera")}
              variant="ghost"
              className="lg:mb-1 btn-press motion-reveal"
              data-delay="100"
            >
              {dict.viewAll}
            </ButtonLink>
          </div>

          {/* Три домика в ряд: глэмпинг, шале и юрта (владелец, 10.12.2026 —
              «добавить третью, как юрта»). */}
          <RoomCatalog locale={locale} limit={3} priceChips={priceChips} />

          {/* Ресторан, пикник-зона и тюбинг — под домиками, тем же видом
              карточек (оператор, 30.09.2026). Ресторан — крупным баннером:
              он открыт для всех, не только для проживающих. */}
          <HomeDayCards locale={locale} pricing={livePricing} activities={winterActivities} />

          {/*
            Баннер бассейна снят: бассейн закрыт оператором 27.08.2026
            (src/content/pool-closure.ts). Оставлять на главной кнопку
            «Забронировать бассейн», которая ведёт к сообщению «не работает»,
            хуже, чем не показывать её вовсе.

            Возвращается вместе с флагом: поставить closed: false, и блок
            снова отрисуется.
          */}
          {!poolClosure.closed && (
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
          )}
        </div>
      </section>

      {/* ── Numbers band — editorial oversized numerals ── */}
      {/* На телефоне — 2×2, а не столбиком: четыре цифры одна под другой
          занимали три четверти экрана. */}
      <section className="bg-[var(--surface-warm)] border-y border-[var(--line)] px-4 py-10 sm:px-6 sm:py-20 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="grid grid-cols-2 gap-x-5 gap-y-8 lg:grid-cols-4 lg:gap-y-0 lg:divide-x lg:divide-[color:var(--line)]">
            {stats.map((stat, i) => (
              <div
                key={stat.value}
                className="motion-reveal flex flex-col gap-1.5 sm:gap-2 lg:px-8 lg:first:pl-0 lg:last:pr-0"
                data-delay={String(i * 80)}
              >
                <span className="font-serif text-sm italic text-[var(--muted)]">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <p className="motion-reveal-mask font-serif text-[clamp(2.75rem,11vw,5.5rem)] font-bold leading-none tracking-tight text-[var(--ink)]">
                  <AnimatedStat value={parseInt(stat.value)} />
                </p>
                <p className="max-w-[12rem] text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--muted)]">
                  {stat.label[locale as keyof typeof stat.label] ?? stat.label.ru}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Editorial showcase ────────────────────────── */}
      {/* Один слайд. Второй — «Шале с кухней-залом — для семьи и компании» —
          владелец снял 30.09.2026; запись осталась в home-showcase.ts. */}
      <section className="overflow-hidden bg-[#070d18]" aria-label={locale === "uz" ? "Kurort lavhalari" : locale === "en" ? "Resort highlights" : "Курорт в кадрах"}>
        {homeShowcase.slice(0, 1).map((item, index) => {
          const image = resortImages[item.image];
          const isEven = index % 2 === 0;
          return (
            <article
              key={item.image}
              className={`group relative flex items-end overflow-hidden ${
                index === 0 ? "min-h-[70vh] sm:min-h-[80vh] lg:min-h-[90vh]" : "min-h-[50vh] sm:min-h-[60vh] lg:min-h-[70vh]"
              }`}
            >
              {/* Bled 15% past the article on both edges so the parallax drift
                  never exposes a seam at the top or bottom of the frame. */}
              <div
                data-parallax="0.08"
                className="absolute -inset-y-[15%] inset-x-0 bg-cover bg-center transition-transform duration-[1.4s] ease-out group-hover:scale-[1.04]"
                style={imageStyle(image)}
                role="img"
                aria-label={text(image.alt, locale)}
              />
              <div className="absolute inset-0 bg-[linear-gradient(0deg,rgba(9,16,29,0.92)_0%,rgba(9,16,29,0.40)_50%,rgba(9,16,29,0.08)_100%)]" />
              {index > 0 && (
                <div className={`absolute inset-0 ${isEven ? "bg-[linear-gradient(90deg,rgba(9,16,29,0.70)_0%,transparent_60%)]" : "bg-[linear-gradient(270deg,rgba(9,16,29,0.70)_0%,transparent_60%)]"}`} />
              )}

              <div className={`relative mx-auto w-full max-w-7xl px-4 pb-14 sm:px-6 lg:pb-20 lg:px-8 ${!isEven && index > 0 ? "text-right" : ""}`}>
                <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-white/40">CHIMGAN DARBAZA</p>
                <h2
                  className={`mt-3 font-serif font-bold text-white motion-reveal-mask ${
                    index === 0 ? "display-lg max-w-4xl" : "text-2xl max-w-2xl sm:text-4xl lg:text-5xl"
                  } ${!isEven && index > 0 ? "ml-auto" : ""}`}
                >
                  {text(item.title, locale)}
                </h2>
                {index === 0 && (
                  <p className="mt-4 max-w-lg text-base leading-7 text-white/60 motion-reveal" data-delay="100">
                    {text(item.copy, locale)}
                  </p>
                )}
                {index === 0 && (
                  <div className="mt-8 motion-reveal" data-delay="200">
                    {/* Went to /place (nearby attractions) while the copy above
                        it talks about the cabins — sends people to the rooms now. */}
                    <ButtonLink href={localizePath(locale, "/nomera")} variant="primary" className="btn-press">
                      {dict.viewAll}
                    </ButtonLink>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </section>

      {/* Здесь стоял блок «01 · Горный курорт в 45 минутах от Ташкента» — фото
          гор с плашками «45 мин» и «15:00 заезд». Владелец снял его 30.09.2026
          как неактуальный; текст остался на странице /about. */}

      {/* ── Weather panel — live mountain conditions ──── */}
      <section className="py-10 sm:py-14">
        <WeatherPanel locale={locale} />
      </section>

      {/* Блок «На территории · Чем занять день» (LeisureShowcase, карточки из
          /admin/uslugi с галочкой «на главной») владелец снял 30.09.2026 как
          неактуальный. Услуги остаются на /services. */}

      {/* A "Что мы строим" section used to sit here — three CGI renders of the
          master plan, the padel courts and the mini-football pitch, framed as
          "in progress". The operator retired the renders, so the section went
          with them: the homepage now only shows what a guest can actually book
          today. The three keys it owned (territoryAerial, sportParking,
          workoutPadel) were dropped from content/images.ts. */}

      {/* The day-use price list used to sit here. Day products are sold again,
          but each now has its own page with a booking form that prices the
          whole visit, so a bare price table on the homepage would duplicate
          them without letting anyone act. The three day CTAs live in the hero
          instead; the numbers are in content/pricing.ts as `dayUse`. */}

      {/* ── Reviews — cinematic carousel ──────────────── */}
      <TestimonialsCarousel locale={locale} />

      {/* ── Gallery ───────────────────────────────────── */}
      <section className="bg-[var(--surface)] px-4 py-14 sm:py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="motion-reveal">
            <SectionHeader title={dict.home.galleryTitle} align="center" italic />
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

      {/* ── Emotion photo strip ───────────────────────── */}
      <section className="overflow-hidden bg-[var(--surface)] py-2">
        {/* tabIndex + role=region: на телефоне лента прокручивается вбок, а
            внутри только фото — без фокуса её нельзя было листать с клавиатуры
            (axe scrollable-region-focusable, 17.11.2026). */}
        <div
          data-lenis-prevent-touch
          tabIndex={0}
          role="region"
          aria-label={locale === "uz" ? "Suratlar: kurortdagi bir kun" : locale === "en" ? "Photos: a day at the resort" : "Фото: день на курорте"}
          className={`flex gap-2 overflow-x-auto snap-x snap-mandatory scrollbar-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--sun)] lg:grid ${hideTopchanPhotos() ? "lg:grid-cols-4" : "lg:grid-cols-5"} lg:overflow-visible`}
        >
          {/* A day here in five frames: wake up, breakfast, the afternoon on a
              topchan, the grill, the kids' room.

              Three of the five changed on 2026-08-04. `aframeLawnTall` opened
              the strip with a tower crane in the sky. `aframeTerraceView` and
              `chaletLounge` are the two editorial frames higher up this same
              page — the strip was retelling the story the reader had just been
              told, with the same photographs. The arc is the same; only the
              frames that were already spoken for had to move. */}
          {([
            { image: "aframeBed", caption: locale === "uz" ? "Toğlarda\nuyğoniş" : locale === "en" ? "Waking up\nin the mountains" : "Просыпаться\nв горах" },
            // Подпись говорила «Завтрак в шале», а в кадре чайник, вода, чипсы
            // и холодильник — минибар, а не завтрак. Завтрак у нас и правда
            // включён, но показывать его этим снимком значит обещать не то:
            // гость ждёт накрытый стол, а получает набор снеков.
            { image: "chaletKitchen", caption: locale === "uz" ? "Şaleda\ngazaklar" : locale === "en" ? "Snacks\nin the chalet" : "Снеки\nв шале" },
            // Летний кадр с топчаном: зимой и пока топчаны закрыты не показываем.
            ...(hideTopchanPhotos()
              ? []
              : [{ image: "galTopchanSwing", caption: locale === "uz" ? "Topçanda\nkun" : locale === "en" ? "A day\non the topchan" : "День\nна топчане" }] as const),
            { image: "galMangalFire", caption: locale === "uz" ? "Mangal yonida\noqşom" : locale === "en" ? "An evening\nat the grill" : "Вечер\nу мангала" },
            // Was galKidsSwing — a stranger sitting on a swing looking at his
            // phone, which is not a picture of anything we sell.
            { image: "chaletBedroomTwin", caption: locale === "uz" ? "Bolalar uçun\nalohida xona" : locale === "en" ? "A room of\ntheir own" : "Детям —\nсвоя комната" },
          ] as const).map(({ image, caption }) => {
            const img = resortImages[image];
            return (
              <div
                key={image}
                className="relative aspect-[3/4] w-[72vw] flex-none snap-center overflow-hidden lg:w-auto"
              >
                <div
                  className="absolute inset-0 bg-cover bg-center transition-transform duration-700 hover:scale-[1.04]"
                  style={imageStyle(img)}
                  role="img"
                  aria-label={text(img.alt, locale)}
                />
                <div className="absolute inset-0 bg-[linear-gradient(0deg,rgba(9,16,29,0.88)_0%,rgba(9,16,29,0.15)_55%,transparent_100%)]" />
                <p className="absolute bottom-5 left-5 right-3 font-serif text-base font-semibold italic leading-snug text-white/90 whitespace-pre-line">
                  {caption}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── Promo band ────────────────────────────────── */}
      <PromoBand locale={locale} />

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
    </>
  );
}
