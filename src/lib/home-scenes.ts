import { illustrationNote } from "@/content/activities";
import { bookingTermsCopy } from "@/content/booking-terms";
import { resortImages } from "@/content/images";
import { cabinOccupancy, stayRules } from "@/content/pricing";
import { getRoom } from "@/lib/content";
import {
  bookingCopy,
  dayCopy,
  DAY_STOPS,
  heroCopy,
  HERO_SCENES_SUMMER,
  HERO_SCENES_WINTER,
  manifest,
  STAY_SCENES,
  stayCopy,
  type ImageKey,
  type StaySlug,
} from "@/content/scenes";
import { topchanClosure } from "@/content/topchan-closure";
import type { ActivitySlug } from "@/content/activity-slugs";
import type { LocalizedString } from "@/content/types";
import type { Locale } from "@/i18n/config";
import { localizePath } from "@/i18n/routing";
import { CURRENCY, fromPrice, minPrice } from "@/lib/activity-price";
import { PHONE_FULL, optimizedSrc, responsiveImg } from "@/lib/images";
import { text } from "@/lib/localize";
import type { LivePricing } from "@/lib/pricing-resolve";
import { priceChip } from "@/lib/room-price";
import { money } from "@/lib/tariff";
import { snowSeason } from "@/lib/winter-photos";

/**
 * Данные сцен главной — готовыми строками на языке страницы.
 *
 * Сцены — клиентские компоненты (их ведёт прокрутка). Собирать данные здесь,
 * на сервере, значит не тащить в браузер тексты на трёх языках, реестр
 * фотографий и тариф целиком.
 */

export type Img = { src: string; srcSet?: string; sizes?: string; alt: string; position?: string };

function img(key: ImageKey, locale: Locale, sizes: string): Img {
  const a = resortImages[key] as { src: string; localSrc?: string; position?: string; alt: LocalizedString };
  return { ...responsiveImg(a.localSrc ?? a.src, sizes), alt: text(a.alt, locale), position: a.position };
}

type Source = { src: string; srcSet?: string; sizes?: string };

/**
 * Тот же снимок, вырезанный под вертикальный экран (scripts/make-stage-phone.js).
 * У вертикальных снимков вырезки нет — они и так подходят.
 */
function tall(key: ImageKey, sizes: string): Source | null {
  const a = resortImages[key] as { src: string; localSrc?: string };
  const name = (a.localSrc ?? a.src).split("/").pop()!.replace(/\.\w+$/, ".jpg");
  return STAGE_PHONE.has(name) ? responsiveImg(`/images/resort/stage-phone/${name}`, sizes) : null;
}

/** Файлы из public/images/resort/stage-phone — сверяет тест. */
export const STAGE_PHONE: ReadonlySet<string> = new Set([
  "door-aframe.jpg",
  "door-chalet.jpg",
  "aframe-two-peaks.jpg",
  "chalet-terrace-rail.jpg",
  "aframe-room.jpg",
  "chalet-lounge.jpg",
]);

/** Все поля набора — на одном языке. */
function pick<T extends Record<string, LocalizedString>>(copy: T, locale: Locale): Record<keyof T, string> {
  return Object.fromEntries(Object.entries(copy).map(([k, v]) => [k, v[locale]])) as Record<keyof T, string>;
}

/* ── Первый экран ─────────────────────────────────────────────────────── */

export function heroScenes(today?: string) {
  return snowSeason(today) ? HERO_SCENES_WINTER : HERO_SCENES_SUMMER;
}

export function heroView(locale: Locale, activities: readonly ActivitySlug[]) {
  const snow = snowSeason() && activities.length > 0;
  const copy = pick(heroCopy, locale);
  return {
    copy: { ...copy, sub: snow ? `${copy.sub} ${copy.subSnow}` : copy.sub },
    scenes: heroScenes().map((s) => ({
      ...img(s.image, locale, "100vw"),
      phone: s.phone ? responsiveImg(s.phone, PHONE_FULL) : null,
      pos: s.pos,
      posPhone: s.posPhone,
      time: s.time ?? null,
      label: s.label[locale],
    })),
  };
}
export type HeroView = ReturnType<typeof heroView>;

export const manifestText = (locale: Locale): string => manifest[locale];

/* ── Домики ───────────────────────────────────────────────────────────── */

const CARD_SIZES = "(max-width: 980px) 70vw, 33vw";

export function stayViews(locale: Locale, prices: Record<string, number>) {
  const winter = snowSeason();
  return STAY_SCENES.map((s, i) => {
    const room = getRoom(s.slug);
    const door = s.entry.kind === "door" ? (winter ? s.entry.winter : s.entry.summer) : null;
    return {
      slug: s.slug,
      num: String(i + 1).padStart(2, "0"),
      total: String(STAY_SCENES.length).padStart(2, "0"),
      name: s.name[locale],
      isNew: Boolean(s.isNew),
      eyebrow: text(room.eyebrow, locale),
      tagline: s.tagline[locale],
      hint: s.hint[locale],
      description: text(room.shortDescription, locale),
      size: text(room.size, locale),
      capacity: text(room.capacity, locale),
      maxGuests: cabinOccupancy[s.slug].max,
      amenities: s.amenities[locale],
      door: door
        ? { ...img(door.image, locale, "100vw"), phone: tall(door.image, PHONE_FULL), focus: door.focus, zoom: door.zoom }
        : null,
      inside: { ...img(s.inside, locale, "(max-width: 639px) 70vw, 100vw"), phone: tall(s.inside, PHONE_FULL) },
      // Карточка вертикальная: из лежачего кадра она показывала бы середину.
      card: {
        ...img(door ? door.image : s.inside, locale, CARD_SIZES),
        ...tall(door ? door.image : s.inside, CARD_SIZES),
      },
      thumbs: s.thumbs.map((t) => ({ ...img(t.image, locale, "100vw"), caption: t.caption[locale] })),
      price: priceChip(prices[s.slug], locale) ?? text(room.priceFrom, locale),
      page: localizePath(locale, `/nomera/${s.slug}`),
    };
  });
}
export type StayView = ReturnType<typeof stayViews>[number];

/** Что входит в цену любого домика — под удобствами в карточке главы. */
export function perkLine(locale: Locale): string {
  return {
    ru: `Завтрак ${stayRules.breakfast} и спуск с тюбинг-горки входят в цену`,
    uz: `Nonuşta ${stayRules.breakfast} va tyubing tepaligidan uçiş — narxda`,
    en: `Breakfast ${stayRules.breakfast} and a tubing ride are included`,
  }[locale];
}

export function stayText(locale: Locale) {
  return { ...pick(stayCopy, locale), perk: perkLine(locale), catalogue: localizePath(locale, "/nomera") };
}
export type StayText = ReturnType<typeof stayText>;

/* ── Один день в горах ────────────────────────────────────────────────── */

const MIN: Record<Locale, string> = { ru: "мин", uz: "daq", en: "min" };

/**
 * Рамка карточки задана высотой экрана (scenes.css), поэтому и ширина кадра —
 * от неё, с запасом на лежачие снимки. На телефоне — 828 px: больше на рамке
 * в пол-экрана глаз не различит.
 */
const STOP_SIZES: Record<(typeof DAY_STOPS)[number]["shape"], string> = {
  tall: "(max-width: 760px) 32vh, 75vh",
  video: "(max-width: 760px) 25vh, 42vh",
  square: "(max-width: 760px) 32vh, 62vh",
  wide: "(max-width: 760px) 32vh, 82vh",
};

export function dayView(locale: Locale, live: LivePricing, activities: readonly ActivitySlug[]) {
  const snow = snowSeason();
  const stops = DAY_STOPS.filter((d) => {
    if (d.activity) return activities.includes(d.activity) && live.activities[d.activity].length > 0;
    return !(d.id === "topchan" && topchanClosure.closed);
  }).map((d) => {
    const gold = d.activity
      ? live.activities[d.activity].map(
          (t, i, all) =>
            `${t.minutes}\u00a0${MIN[locale]} — ${money(t.price)}${i === all.length - 1 ? `\u00a0${CURRENCY[locale]}` : ""}`,
        )
      : d.price === "tubing"
        ? [fromPrice(Math.min(...live.tubing.packages.map((p) => p.price)), locale)]
        : d.price === "topchan"
          ? [fromPrice(Math.min(live.topchan.weekday, live.topchan.weekend), locale)]
          : [];
    return {
      id: d.id,
      phase: d.phase[locale],
      time: d.id === "breakfast" ? stayRules.breakfast : null,
      shape: d.shape,
      ...img(d.image, locale, STOP_SIZES[d.shape]),
      video: d.video ? { src: d.video, poster: optimizedSrc(resortImages[d.image].src, 640) } : null,
      title: d.title[locale],
      text: d.text[locale],
      chips: (d.chips ?? []).map((c) => c[locale]),
      gold,
      note: d.activity ? illustrationNote[locale] : null,
      link: d.link ? { href: localizePath(locale, d.link.href), label: d.link.label[locale] } : null,
    };
  });
  return { copy: pick(dayCopy, locale), stops, servicesHref: localizePath(locale, "/services"), snow };
}
export type DayView = ReturnType<typeof dayView>;

/** Самая низкая цена активностей — для быстрых ссылок первого экрана. */
export function activitiesFrom(locale: Locale, live: LivePricing, activities: readonly ActivitySlug[]): string {
  const all = activities.map((slug) => live.activities[slug]).filter((t) => t.length > 0);
  return all.length ? fromPrice(Math.min(...all.map(minPrice)), locale) : "";
}

/* ── Бронь ────────────────────────────────────────────────────────────── */

export function bookingView(locale: Locale, stays: StayView[]) {
  const terms = bookingTermsCopy[locale];
  return {
    copy: pick(bookingCopy, locale),
    rooms: stays.map((s) => ({
      slug: s.slug as StaySlug,
      name: s.name,
      price: s.price,
      maxGuests: s.maxGuests,
      base: cabinOccupancy[s.slug].base,
      photo: s.thumbs[0],
      page: s.page,
    })),
    bron: localizePath(locale, "/bron"),
    // Условия — теми же словами, что в блоке «Важно перед бронированием».
    terms: terms.bookingLines[0],
    refundHref: localizePath(locale, "/legal/payment-refund"),
    steps: terms.refundSteps.slice(0, 3).map((x) => `${x.when} — ${x.what.charAt(0).toLowerCase()}${x.what.slice(1)}`),
    times: {
      ru: `Заезд с ${stayRules.checkIn}, выезд до ${stayRules.checkOut}`,
      uz: `Kiriş ${stayRules.checkIn} dan, çiqiş ${stayRules.checkOut} gaça`,
      en: `Check-in from ${stayRules.checkIn}, check-out by ${stayRules.checkOut}`,
    }[locale],
  };
}
export type BookingView = ReturnType<typeof bookingView>;
