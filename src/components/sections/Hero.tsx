import { dictionaries } from "@/content/translations";
import { resolvePricing, type LivePricing } from "@/lib/pricing-resolve";
import { money } from "@/lib/venue-facts";
import type { Locale } from "@/i18n/config";
import { localizePath } from "@/i18n/routing";
import { Icon } from "@/components/ui/Icon";
import { poolClosure } from "@/content/pool-closure";
import { activitySlugs, type ActivitySlug } from "@/content/activity-slugs";
import { resortImages } from "@/content/images";
import { topchanClosure } from "@/content/topchan-closure";
import { fromPrice, minPrice, servicePrice } from "@/lib/activity-price";
import { snowSeason } from "@/lib/winter-photos";
import { activePromotions, promoBookable, promoCheapestNight, todayTashkent } from "@/lib/promo-nights";
import { PHONE_FULL, responsiveImg } from "@/lib/images";
import { heroScenes, heroView } from "@/lib/home-scenes";
import { HeroScenes, type HeroPill } from "@/components/scenes/HeroScenes";
import { NewYearHero } from "@/components/new-year/NewYearHero";
import { NEW_YEAR_GREETING_UNTIL } from "@/content/season";
import { restaurantCopy } from "@/content/restaurant";
import { RestIcon } from "@/components/restaurant/RestIcon";

/** Подпись под кнопкой ресторана в новогоднем экране: там четыре кнопки в ряду. */
const restaurantShort: Record<Locale, string> = { ru: "Меню и фото", uz: "Menyu va suratlar", en: "Menu and photos" };

type HeroProps = {
  locale: Locale;
  /** Live tariff; defaults to the code's constants for a standalone render. */
  pricing?: LivePricing;
  /** Активности, показанные гостям (не скрытые в /admin/uslugi). */
  activities?: readonly ActivitySlug[];
};

/**
 * Быстрые ссылки новогоднего экрана: активности (весной — топчан) и тюбинг.
 * Цены — из живого тарифа, поэтому «от» верно, что бы ни поставили в панели.
 */
function dayCtas(
  live: LivePricing,
  locale: Locale,
  activities: readonly ActivitySlug[],
): { href: string; icon: "topchan" | "snowflake" | "sled"; label: string; hint: string }[] {
  const ride = Math.min(...live.tubing.packages.map((p) => p.price));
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
    .filter((c) => !c.closed)
    .map((c) => ({ href: c.href, icon: c.icon, label: c.label, hint: c.hint }));
}

/**
 * Ведущая акция первого экрана — ссылкой на блок акций ниже: там условия.
 * «2+1», пока на неё можно заехать, иначе — новогодний пакет, после 31.12
 * раннее бронирование. Заголовок и числа — из promotions.ts, не вписаны.
 */
function leadPromo(locale: Locale): HeroPill | null {
  if (promoBookable()) {
    const night = money(promoCheapestNight());
    return {
      href: "#offers",
      badge: "−33%",
      title: { ru: "Третья ночь в подарок", uz: "Uçinçi keça sovğa", en: "Third night free" }[locale],
      hint: { ru: `Ночь от ${night} сум`, uz: `Bir keça ${night} sömdan`, en: `A night from ${night} UZS` }[locale],
    };
  }
  const p = activePromotions().find((x) => x.slug === "new-year-package" || x.slug === "early-booking");
  if (!p) return null;
  if (!p.packagePrices) {
    return {
      href: "#offers",
      badge: p.sticker?.label ?? "",
      title: p.title[locale],
      hint: (p.tiers ?? []).map((t) => `${t.value} ${t.when[locale]}`).join(" · "),
    };
  }
  // Неразрывные пробелы: на телефоне цена рвалась на «7» и «000 000».
  const from = money(Math.min(...p.packagePrices.map((r) => Math.round(r.amount / r.guests)))).replace(/ /g, "\u00a0");
  return {
    href: "#offers",
    badge: "31.12",
    title: p.title[locale],
    hint: {
      ru: `2 ночи с программой · от ${from} сум с гостя`,
      uz: `Dasturli 2 keça · har bir mehmonga ${from} sömdan`,
      en: `2 nights with a programme · from ${from} UZS per guest`,
    }[locale],
  };
}

/** Снимок новогоднего экрана — три размера, условия как в new-year.css. */
const RIDGE = [
  ["aframe-winter-1400", "(max-width: 639px)"],
  ["aframe-winter-2000-v2", "(min-width: 640px) and (max-width: 2199px) and (max-resolution: 1.49dppx), (min-width: 640px) and (max-width: 1023px)"],
  ["aframe-winter-3000-v2", "(min-width: 1024px) and (min-resolution: 1.5dppx), (min-width: 2200px)"],
] as const;

/**
 * Первый экран главной: вечерние кадры, лозунг и две кнопки (30.12.2026, по
 * витрине chimgan-darbaza.netlify.app). До 2 января поверх стоит новогодний
 * экран — он в той же разметке, а выбирает дата в браузере (data-newyear на
 * <html>, new-year.css прячет .hero-std).
 */
export function Hero({ locale, pricing, activities = activitySlugs }: HeroProps) {
  const live = pricing ?? resolvePricing();
  const promo = leadPromo(locale);
  const newYear = todayTashkent() <= NEW_YEAR_GREETING_UNTIL;

  const pills: HeroPill[] = promo ? [promo] : [];
  if (!poolClosure.closed) {
    const from = money(live.pool.adult.weekday);
    pills.unshift({
      href: localizePath(locale, "/nomera/pool#pool-request"),
      badge: { ru: "Бассейн", uz: "Basseyn", en: "Pool" }[locale],
      title: dictionaries[locale].home.heroPoolCta,
      hint: { ru: `Тариф на целый день · от ${from} сум`, uz: `Kun böyi tarif · ${from} sömdan`, en: `Full-day pass · from ${from} UZS` }[locale],
    });
  }

  const first = heroScenes()[0];
  const wide = responsiveImg(resortImages[first.image].localSrc, "100vw");
  const tall = first.phone ? responsiveImg(first.phone, PHONE_FULL) : wide;

  return (
    <>
      {/*
        Первый кадр — с высшим приоритетом, тот же вариант, что выберет srcset.
        Пока наверху новогодний экран, обычный скрыт, и предзагружать нечего:
        до 30.12.2026 браузер качал его кадр зря и писал об этом в консоль
        («preloaded … but not used»). Новогодний хребет — фон из CSS, браузер
        узнаёт о нём последним, после стилей и разметки; адреса и условия здесь
        те же, что в new-year.css.
      */}
      {!newYear && (
        <>
          <link rel="preload" as="image" href={tall.src} imageSrcSet={tall.srcSet} imageSizes={tall.sizes} media="(max-width: 639px)" fetchPriority="high" />
          <link rel="preload" as="image" href={wide.src} imageSrcSet={wide.srcSet} imageSizes={wide.sizes} media="(min-width: 640px)" fetchPriority="high" />
        </>
      )}
      {newYear &&
        RIDGE.map(([file, media]) => (
          <link key={file} rel="preload" as="image" type="image/avif" href={`/images/resort/new-year/${file}.avif`} media={media} fetchPriority="high" />
        ))}
      {newYear && (
        <NewYearHero
          locale={locale}
          promo={promo}
          links={[
            ...dayCtas(live, locale, activities).map((c) => ({
              href: localizePath(locale, c.href),
              icon: <Icon name={c.icon} className="h-5 w-5" />,
              label: c.label,
              hint: c.hint,
            })),
            {
              href: localizePath(locale, "/restaurant"),
              icon: <RestIcon name="cloche" className="h-5 w-5" />,
              label: restaurantCopy[locale].navLabel,
              hint: restaurantShort[locale],
            },
          ]}
        />
      )}
      <HeroScenes view={heroView(locale, activities)} pills={pills} eager={!newYear} />
    </>
  );
}
