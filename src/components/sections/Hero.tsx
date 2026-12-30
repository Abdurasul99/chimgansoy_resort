import { dictionaries } from "@/content/translations";
import { resolvePricing, type LivePricing } from "@/lib/pricing-resolve";
import { money } from "@/lib/venue-facts";
import type { Locale } from "@/i18n/config";
import { localizePath } from "@/i18n/routing";
import { HeroSlideshow } from "@/components/sections/HeroSlideshow";
import { BookingWidget } from "@/components/sections/BookingWidget";
import { HeroScrollCue } from "@/components/ui/HeroScrollCue";
import { Icon } from "@/components/ui/Icon";
import { poolClosure } from "@/content/pool-closure";
import { activitySlugs, type ActivitySlug } from "@/content/activity-slugs";
import { topchanClosure } from "@/content/topchan-closure";
import { fromPrice, minPrice, servicePrice } from "@/lib/activity-price";
import { snowSeason } from "@/lib/winter-photos";
import { promotions } from "@/content/promotions";
import { activePromotions, discountMath, promoBookable, promoCheapestNight, todayTashkent } from "@/lib/promo-nights";
import { SplitReveal } from "@/components/motion/SplitReveal";
import { SnowRidge } from "@/components/motion/SnowRidge";
import { NightSparkles } from "@/components/motion/NightSparkles";
import { NewYearHero } from "@/components/new-year/NewYearHero";
import { NEW_YEAR_GREETING_UNTIL } from "@/content/season";
import { restaurantCopy } from "@/content/restaurant";
import { RestIcon } from "@/components/restaurant/RestIcon";

/** Подпись под кнопкой ресторана — что там есть, без обещания сроков и цен. */
const restaurantHint: Record<Locale, string> = {
  ru: "Кухня на огне · меню и фото",
  uz: "Olovda pişgan taomlar · menyu va suratlar",
  en: "Cooked over fire · menu and photos",
};
/** Коротко — для новогоднего экрана: там четыре кнопки в одном ряду. */
const restaurantShort: Record<Locale, string> = { ru: "Меню и фото", uz: "Menyu va suratlar", en: "Menu and photos" };

type HeroProps = {
  locale: Locale;
  /** Live tariff; defaults to the code's constants for a standalone render. */
  pricing?: LivePricing;
  /** Активности, показанные гостям (не скрытые в /admin/uslugi). */
  activities?: readonly ActivitySlug[];
};

/**
 * Second line of the pool CTA — the terms that make it worth a tap.
 *
 * A function of the tariff rather than a string. This is the most visible price
 * on the site, and it used to be prose: neither an admin edit nor a change to
 * pricing.ts could reach it, only a rewrite of this file.
 */
function poolHint(live: LivePricing, locale: Locale): string {
  const from = money(live.pool.adult.weekday);
  return {
    ru: `Тариф на целый день · от ${from} сум · заявка за минуту`,
    uz: `Kun böyi tarif · ${from} sömdan · bir daqiqada ariza`,
    en: `Full-day pass · from ${from} UZS · a one-minute request`,
  }[locale];
}

/**
 * The two day products sold beside the pool.
 *
 * Smaller than the pool button and side by side, because the pool is what the
 * homepage leads on — but each has its own page and its own request form, so
 * each needs its own way out of the first screen rather than being buried in
 * the navigation.
 *
 * Prices come from the tariff: the topchan rate and the CHEAPEST tubing
 * package, so the "от" stays true whatever the operator sets in the admin.
 * Под названием — только цена: в половинке экрана «2 / 4 спуска · от 50 000
 * сум» рвалось на три строки.
 */
function dayCtas(
  live: LivePricing,
  locale: Locale,
  activities: readonly ActivitySlug[],
): { href: string; icon: "topchan" | "snowflake" | "sled"; label: string; hint: string }[] {
  const ride = Math.min(...live.tubing.packages.map((p) => p.price));
  // Зимой место топчана на первом экране занимают активности на снегу, весной
  // топчан возвращается: кнопок рядом с тюбингом — всегда одна.
  const snow = snowSeason() && activities.length > 0;
  const activityFrom = snow ? Math.min(...activities.map((slug) => minPrice(live.activities[slug]))) : 0;

  return [
    {
      href: "/services",
      closed: !snow,
      icon: "sled" as const,
      label: { ru: "Багги и санки", uz: "Baggi va çana", en: "Buggies & sleds" }[locale],
      hint: fromPrice(activityFrom, locale),
    },
    {
      href: "/topchan#request",
      closed: topchanClosure.closed || snow,
      icon: "topchan" as const,
      label: { ru: "Топчан", uz: "Topçan", en: "Topchan" }[locale],
      hint: servicePrice("topchan", live, locale) ?? "",
    },
    {
      href: "/tubing#request",
      closed: false,
      icon: "snowflake" as const,
      label: { ru: "Тюбинг-горка", uz: "Tyubing tepaligi", en: "Tubing hill" }[locale],
      hint: fromPrice(ride, locale),
    },
  ]
    // Закрытый продукт с первого экрана убирается целиком (топчаны — с 12.10.2026).
    .filter((c) => !c.closed)
    .map((c) => ({ href: c.href, icon: c.icon, label: c.label, hint: c.hint }));
}

export function Hero({ locale, pricing, activities = activitySlugs }: HeroProps) {
  const live = pricing ?? resolvePricing();
  const ctas = dayCtas(live, locale, activities);
  /**
   * Ведущая акция для первого экрана. Заголовок берётся из promotions.ts —
   * оттуда же, откуда его читает секция ниже: две копии одного обещания
   * разойдутся в первый же месяц.
   */
  const lead = promotions[0];
  // Карточка живёт, пока на акцию ещё можно заехать. Не до даты срока: с 29.09
  // ни одна дата под неё не подходит, и первый экран рекламировал бы то, что
  // форма ниже выбрать не даст.
  const showPromo = promoBookable();
  /**
   * Когда «2+1» нет (снята 01.12.2026), место карточки занимает ведущая из
   * действующих акций — новогодний пакет, после 31.12 раннее бронирование.
   * Подпись собирается из чисел акции, а не вписана текстом.
   */
  const winterLead = showPromo
    ? null
    : activePromotions().find((p) => p.slug === "new-year-package" || p.slug === "early-booking") ?? null;
  // Неразрывные пробелы: на телефоне цена рвалась на «7» и «000 000».
  const packageFrom = winterLead?.packagePrices
    ? money(Math.min(...winterLead.packagePrices.map((r) => Math.round(r.amount / r.guests)))).replace(/ /g, "\u00a0")
    : "";
  const winterLeadCard = winterLead
    ? winterLead.packagePrices
      ? {
          badge: "31.12",
          title: winterLead.title[locale],
          hint: {
            ru: `2 ночи с программой · от ${packageFrom} сум с гостя`,
            uz: `Dasturli 2 keça · har bir mehmonga ${packageFrom} sömdan`,
            en: `2 nights with a programme · from ${packageFrom} UZS per guest`,
          }[locale],
        }
      : {
          badge: winterLead.sticker?.label ?? "",
          title: winterLead.title[locale],
          hint: (winterLead.tiers ?? []).map((t) => `${t.value} ${t.when[locale]}`).join(" · "),
        }
    : null;
  /**
   * Акция на шале — второй карточкой под «2+1» (оператор, 30.09.2026: «−20% на
   * Chalet весь октябрь», в октябре идут обе; 30.10 продлена на ноябрь). Гаснет
   * по сроку акции — 1 декабря её здесь уже нет.
   */
  const chaletPromo = promotions.find((p) => p.slug === "chalet-october");
  const chalet =
    chaletPromo?.discount && (!chaletPromo.until || todayTashkent() <= chaletPromo.until)
      ? { title: chaletPromo.title, d: discountMath(chaletPromo.discount) }
      : null;
  // «от»: база — будничная ночь, в пятницу и субботу ночь дороже.
  const chaletHint = chalet
    ? {
        ru: `Ночь от ${money(chalet.d.price)} сум вместо ${money(chalet.d.base)} · при ${chalet.d.guests} гостях — ${money(chalet.d.perPerson)} с человека`,
        uz: `Bir keça ${money(chalet.d.price)} sömdan, ${money(chalet.d.base)} örniga · ${chalet.d.guests} kişiga — kişi boşiga ${money(chalet.d.perPerson)}`,
        en: `A night from ${money(chalet.d.price)} UZS instead of ${money(chalet.d.base)} · ${money(chalet.d.perPerson)} per person for ${chalet.d.guests}`,
      }[locale]
    : "";
  // Строка «Заезд Вс, Пн или Вт · 3 ночи на двоих — 3 000 000 сум» под
  // карточкой «2+1» снята (оператор, 30.09.2026: «убери этот текст»). Условия
  // заезда — в блоке акций, куда ведёт карточка.
  const heroPromo = {
    title: { ru: "Третья ночь в подарок", uz: "Uçinçi keça sovğa", en: "Third night free" }[locale],
    /*
     * «Ночь от 1 000 000 сум» — формулировка самого оператора: так он продаёт
     * акцию в рекламе. Цифра считается из тарифа (две ночи из трёх), а не
     * вписана текстом: поменяется цена — поменяется и подпись.
     */
    hint: {
      ru: `Ночь от ${money(promoCheapestNight())} сум`,
      uz: `Bir keça ${money(promoCheapestNight())} sömdan`,
      en: `A night from ${money(promoCheapestNight())} UZS`,
    }[locale],
    slug: lead.slug,
  };
  const dict = dictionaries[locale];
  // Новогодний экран лежит в разметке рядом с обычным, а выбирает дата в
  // браузере (data-newyear на <html>). После праздников из разметки уходит.
  const newYear = todayTashkent() <= NEW_YEAR_GREETING_UNTIL;

  return (
    <>
    {newYear && (
      <NewYearHero
        locale={locale}
        promo={winterLeadCard}
        links={[
          ...ctas.map((c) => ({ href: localizePath(locale, c.href), icon: <Icon name={c.icon} className="h-5 w-5" />, label: c.label, hint: c.hint })),
          {
            href: localizePath(locale, "/restaurant"),
            icon: <RestIcon name="cloche" className="h-5 w-5" />,
            label: restaurantCopy[locale].navLabel,
            hint: restaurantShort[locale],
          },
        ]}
      />
    )}
    <section
      // bg-[#0f1928]: solid dark base (matches the gradient navy, season-proof —
      // not --ink, which flips to light in winter) so the white title is always
      // legible while the hero photo is still downloading. No more blank/cream flash.
      // items-center, not items-end: the whole composition sits in the middle of
      // the screen. Safe with min-h (not h): when the stack is taller than the
      // viewport the section grows instead of centring and clipping the top.
      className="hero-std relative isolate flex min-h-[100svh] items-center overflow-hidden -mt-[4.5rem] bg-[#0f1928]"
      aria-label={locale === "uz" ? "Boş ekran" : locale === "en" ? "Welcome" : "Главный экран"}
      // Marks this section for the scroll engine: it publishes --hero-shift /
      // --hero-fade / --hero-media here as the hero leaves the viewport.
      data-hero-fx
    >
      {/* Dynamic photo slideshow — rotates summer photos, switches to winter in Dec–Mar */}
      <HeroSlideshow />

      {/* Cinematic scrim — stronger through the title band so the white
          headline stays legible on any slide (bright sky included). On wide
          screens the shade sits under the text on the left instead, so the lit
          cabins along the bottom stay visible (29.12.2026). */}
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(6,12,23,0.55)_0%,rgba(10,20,40,0.24)_22%,rgba(10,17,28,0.42)_48%,rgba(10,17,28,0.7)_72%,rgba(11,20,36,0.96)_100%)] lg:bg-[linear-gradient(90deg,rgba(8,14,26,0.66)_0%,rgba(8,14,26,0.42)_32%,transparent_56%),linear-gradient(180deg,rgba(6,12,23,0.5)_0%,rgba(10,20,40,0.16)_22%,rgba(10,17,28,0.2)_62%,rgba(10,17,28,0.36)_84%,rgba(11,20,36,0.96)_100%)]" />
      {/* Северное сияние над кадром и заснеженный край внизу — переход в ночь
          страницы («Ночь в горах», 02.12.2026). */}
      <div aria-hidden="true" className="ny-aurora" />
      <NightSparkles />
      <SnowRidge />

      {/* pb-36 on phones. The concierge launcher is fixed at bottom-[4.5rem]
          (72px) and stands ~56px tall, so it occupies the last ~128px of the
          viewport; anything less than that here leaves it sitting on top of the
          widget's submit button.

          From sm up the padding is symmetric, which is what actually centres the
          block: -mt-[4.5rem] only cancels the 4.5rem the header occupies in
          flow, so the section already starts at the top of the screen and needs
          no correction. (An earlier attempt added 4.5rem to the top for a header
          offset that does not exist — and because a centred box splits a padding
          difference in half, it landed the block 36px low and pushed the hero
          13px past the fold at 1280x720.) */}
      <div className="hero-content relative z-[4] mx-auto w-full max-w-7xl px-4 pb-36 pt-28 sm:px-6 sm:pb-24 sm:pt-24 lg:pb-24 lg:pt-24 lg:px-8">

        {/* Title, chips and lead form ONE column beside the booking stack.
            The title used to span the full width above this grid, so the hero
            was h1 + max(lead, booking) tall — 1095px against a 770px laptop
            viewport, with a 455px void between the title and the lead because
            the short lead was bottom-aligned to the tall booking column. Beside
            it instead, the hero is max(left, right) and the title sits with the
            text it belongs to. */}
        <div className="grid items-center gap-8 lg:grid-cols-[1fr_minmax(0,26rem)] lg:gap-12">
          {/* min-w-0 on both columns: a grid item defaults to min-width:auto and
              refuses to shrink below its content, so on a 390px phone the
              booking card was rendering 389px wide inside a 358px track and its
              right edge was being clipped by the hero's overflow-hidden. The
              desktop template guards this with minmax(0,…); the mobile
              single-column fallback did not. */}
          <div className="hero-title-col min-w-0">
            {/* Heading — split display: last word in italic gold, oversized */}
            {/* Буквы поднимаются по одной (framer-motion, «Ночь в горах»):
                сначала первое слово, за ним золотое второе. */}
            <h1
              className="hero-title font-serif font-bold text-white"
              style={{ textShadow: "0 2px 30px rgba(0,0,0,0.35)" }}
            >
              <SplitReveal text={dict.home.title.split(" ").slice(0, -1).join(" ")} by="char" immediate delay={0.15} />
              <br />
              <em className="hero-gold text-[var(--sun)]">
                <SplitReveal text={dict.home.title.split(" ").at(-1) ?? ""} by="char" immediate delay={0.5} />
              </em>
            </h1>

            {/* What you actually book here, in three words each. The hero used
                to say "day visit, topchans" — this is the stay-led replacement,
                and it sits above the lead so the format registers before the
                prose does. */}
            <ul
              className="motion-rise mt-6 flex flex-wrap items-center gap-x-3 gap-y-2 sm:gap-x-4"
              style={{ animationDelay: "160ms" }}
            >
              {/* Пока бассейн закрыт, первый экран о нём молчит: обещание в
                  тексте хуже фотографии — его читают все и запоминают. Вернётся
                  вместе с флагом poolClosure. */}
              {(poolClosure.closed ? dict.home.heroChips : dict.home.heroChipsPool).map((chip, i) => (
                <li key={chip} className="flex items-center gap-3 sm:gap-4">
                  {i > 0 && <span aria-hidden className="h-1 w-1 rounded-full bg-[var(--sun)]/70" />}
                  <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/75 sm:text-xs">
                    {chip}
                  </span>
                </li>
              ))}
            </ul>

            <p
              className="motion-rise mt-7 min-w-0 max-w-md text-[1.1rem] leading-[1.7] text-white/85"
              style={{ animationDelay: "200ms" }}
            >
              {dict.home.lead}
            </p>
          </div>

          {/* RIGHT — booking search box, plus a way past it. The widget searches
              stays; the pool is the one thing sold without a night, and it had
              no route out of the first screen. Plain <a>, not the router link,
              so /bron loads fresh and Exely's embed script runs. */}
          <div className="motion-rise w-full min-w-0 max-w-xl lg:max-w-none" style={{ animationDelay: "240ms" }}>
            {/* Above the date picker, not below it. The widget searches stays;
                the pool is what the homepage leads on now, so it takes the
                first position and the larger footprint. Solid gold, because a
                translucent card over a photograph of water is the one
                treatment guaranteed to go unnoticed. */}
            {/*
                Золотая кнопка бассейна снята: бассейн закрыт оператором
                27.08.2026 (src/content/pool-closure.ts). Она вела прямо к форме
                заявки, которой теперь нет, — а это первый экран сайта.

                Возвращается вместе с флагом: closed: false.
            */}
            {!poolClosure.closed && (
              <a
                href={localizePath(locale, "/nomera/pool#pool-request")}
                className="btn-press group mb-3 flex w-full items-center gap-4 rounded-2xl bg-gradient-to-b from-[var(--sun)] to-[var(--sun-dark)] px-5 py-5 text-[var(--on-accent)] shadow-[0_18px_44px_-12px_rgba(220,140,0,0.9)] transition-all duration-300 hover:brightness-[1.05] sm:px-6 sm:py-6"
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--on-accent)]/12 sm:h-14 sm:w-14">
                  <Icon name="pool" className="h-7 w-7 sm:h-8 sm:w-8" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[1.2rem] font-extrabold leading-tight sm:text-[1.4rem]">
                    {dict.home.heroPoolCta}
                  </span>
                  <span className="mt-1 block text-[0.8rem] font-semibold leading-snug opacity-75 sm:text-[0.88rem]">
                    {poolHint(live, locale)}
                  </span>
                </span>
                <span
                  aria-hidden
                  className="shrink-0 text-2xl font-bold transition-transform duration-300 group-hover:translate-x-1"
                >
                  →
                </span>
              </a>
            )}

            {/*
                Акция на первом экране — в той позиции, где стояла золотая
                кнопка бассейна. Пока бассейн закрыт, это место пустует, а
                предложение, ради которого гость и приходит из сторис, лежало
                на пять экранов ниже: до него доскроллили единицы.

                Ведёт не сразу в бронирование, а к секции акций экраном ниже:
                у «2+1» есть условия (только 3 ночи: Вс→Ср, Пн→Чт или Вт→Пт), и
                гость должен увидеть их до того, как выберет выходные.
            */}
            {showPromo && (
            <a
              data-hero-promo
              href="#offers"
              className="btn-press group mb-3 flex items-center gap-3 rounded-2xl bg-gradient-to-b from-[var(--sun)] to-[var(--sun-dark)] px-4 py-3.5 text-[var(--on-accent)] shadow-[0_10px_30px_rgba(0,0,0,.28)] transition-shadow duration-300 hover:shadow-[0_14px_38px_rgba(0,0,0,.36)] sm:px-5 sm:py-4"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-black/12 text-[0.82rem] font-black leading-none sm:h-12 sm:w-12 sm:text-[0.92rem]">
                −33%
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[0.95rem] font-extrabold leading-tight sm:text-[1.1rem]">
                  {heroPromo.title}
                </span>
                <span className="mt-0.5 block text-[0.72rem] font-semibold leading-snug opacity-75 sm:text-[0.82rem]">
                  {heroPromo.hint}
                </span>
              </span>
              <span
                aria-hidden
                className="shrink-0 text-2xl font-bold transition-transform duration-300 group-hover:translate-x-1"
              >
                →
              </span>
            </a>
            )}
            {winterLeadCard && (
              <a
                data-hero-promo
                href="#offers"
                className="btn-press group mb-3 flex items-center gap-3 rounded-2xl bg-gradient-to-b from-[var(--sun)] to-[var(--sun-dark)] px-4 py-3.5 text-[var(--on-accent)] shadow-[0_10px_30px_rgba(0,0,0,.28)] transition-shadow duration-300 hover:shadow-[0_14px_38px_rgba(0,0,0,.36)] sm:px-5 sm:py-4"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-black/12 text-[0.78rem] font-black leading-none tabular-nums sm:h-12 sm:w-12 sm:text-[0.86rem]">
                  {winterLeadCard.badge}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[0.95rem] font-extrabold leading-tight sm:text-[1.1rem]">
                    {winterLeadCard.title}
                  </span>
                  <span className="mt-0.5 block text-[0.72rem] font-semibold leading-snug opacity-75 sm:text-[0.82rem]">
                    {winterLeadCard.hint}
                  </span>
                </span>
                <span
                  aria-hidden
                  className="shrink-0 text-2xl font-bold transition-transform duration-300 group-hover:translate-x-1"
                >
                  →
                </span>
              </a>
            )}
            {chalet && (
              <a
                data-hero-promo
                href="#offers"
                className="btn-press group mb-3 flex items-center gap-3 rounded-2xl bg-gradient-to-b from-[var(--sun)] to-[var(--sun-dark)] px-4 py-3.5 text-[var(--on-accent)] shadow-[0_10px_30px_rgba(0,0,0,.28)] transition-shadow duration-300 hover:shadow-[0_14px_38px_rgba(0,0,0,.36)] sm:px-5 sm:py-4"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-black/12 text-[0.82rem] font-black leading-none sm:h-12 sm:w-12 sm:text-[0.92rem]">
                  −{chalet.d.percent}%
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[0.95rem] font-extrabold leading-tight sm:text-[1.1rem]">
                    {chalet.title[locale]}
                  </span>
                  <span className="mt-0.5 block text-[0.72rem] font-semibold leading-snug opacity-75 sm:text-[0.82rem]">
                    {chaletHint}
                  </span>
                </span>
                <span
                  aria-hidden
                  className="shrink-0 text-2xl font-bold transition-transform duration-300 group-hover:translate-x-1"
                >
                  →
                </span>
              </a>
            )}

            {/* Topchan and tubing, side by side under the pool. Glass over the
                photograph rather than gold: three solid gold blocks would fight
                each other and the pool would stop reading as the lead. */}
            {/* Одна кнопка (топчаны закрыты) — во всю ширину, а не половинкой с пустотой рядом. */}
            <div className={`mb-3 grid gap-2 sm:gap-3 ${ctas.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
              {ctas.map((cta) => (
                <a
                  key={cta.href}
                  href={localizePath(locale, cta.href)}
                  className="btn-press group flex items-center gap-2.5 rounded-2xl border border-white/20 bg-[#0e1c34]/60 px-3 py-3.5 text-white backdrop-blur-md transition-all duration-300 hover:border-white/35 hover:bg-[#0e1c34]/75 sm:gap-3 sm:px-4 sm:py-4"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15 sm:h-11 sm:w-11">
                    <Icon name={cta.icon} className="h-[1.15rem] w-[1.15rem] sm:h-6 sm:w-6" />
                  </span>
                  {/* Wrapping, not truncating. At 360px "Тюбинг горка" and
                      "2 или 4 спуска" both hit the ellipsis, and a CTA that
                      ends in "Тюбин…" tells a guest nothing. */}
                  <span className="min-w-0 flex-1">
                    <span className="block text-[0.9rem] font-extrabold leading-tight sm:text-[1.05rem]">
                      {cta.label}
                    </span>
                    <span className="mt-0.5 block whitespace-nowrap text-[0.7rem] font-semibold leading-snug text-white/70 sm:text-[0.78rem]">
                      {cta.hint}
                    </span>
                  </span>
                  {/* Стрелка — только у кнопки во всю ширину: в половинке она
                      отнимала место у названия и цены. */}
                  {ctas.length === 1 ? (
                    <span
                      aria-hidden
                      className="hidden shrink-0 text-lg font-bold transition-transform duration-300 group-hover:translate-x-1 sm:block"
                    >
                      →
                    </span>
                  ) : null}
                </a>
              ))}

              {/* Ресторан — во всю ширину под парой дневных услуг. Ссылка есть
                  всегда, даже пока раздел скрыт из меню сайта: владелец попросил
                  вход с главной (28.09.2026). Тёплый огненный круг — цвет самого
                  раздела, чтобы кнопка читалась как вход в ресторан, а не третья
                  дневная услуга. */}
              <a
                data-hero-restaurant
                href={localizePath(locale, "/restaurant")}
                className="btn-press group col-span-full flex items-center gap-2.5 rounded-2xl border border-[#ffa53d]/45 bg-[#2a1208]/70 px-3.5 py-3 text-white backdrop-blur-md transition-all duration-300 hover:border-[#ffa53d]/70 hover:bg-[#2a1208]/80 sm:gap-3 sm:px-5 sm:py-3.5"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#ffa53d] via-[#ff6a2b] to-[#d6352b] shadow-[0_6px_18px_-6px_rgba(255,106,43,0.9)] sm:h-11 sm:w-11">
                  <RestIcon name="cloche" className="h-[1.15rem] w-[1.15rem] sm:h-6 sm:w-6" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[0.9rem] font-extrabold leading-tight sm:text-[1.05rem]">
                    {restaurantCopy[locale].navLabel}
                  </span>
                  <span className="mt-0.5 block text-[0.7rem] font-semibold leading-snug text-white/70 sm:text-[0.78rem]">
                    {restaurantHint[locale]}
                  </span>
                </span>
                <span
                  aria-hidden
                  className="shrink-0 text-lg font-bold text-[#ffb35c] transition-transform duration-300 group-hover:translate-x-1"
                >
                  →
                </span>
              </a>
            </div>

            <BookingWidget locale={locale} variant="hero" />
          </div>
        </div>
      </div>

      {/* Scroll cue — hairline with a light running down it, and a real
          control: clicking hands off to the smooth-scroll engine. */}
      {/* Centred with flexbox, not -translate-x-1/2. The scroll-out rule that
          used to override the -50% is gone now, but flex centring needs no
          transform at all — it cannot be overridden by one either. */}
      <div
        className="absolute inset-x-0 bottom-7 flex justify-center motion-rise"
        style={{ animationDelay: "600ms" }}
      >
        <HeroScrollCue locale={locale} />
      </div>
    </section>
    </>
  );
}
