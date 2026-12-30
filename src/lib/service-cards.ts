import { cache } from "react";
import { getActivity, illustrationNote } from "@/content/activities";
import { resortImages } from "@/content/images";
import type { Locale } from "@/i18n/config";
import { servicePrice } from "@/lib/activity-price";
import { text } from "@/lib/localize";
import { getPricing } from "@/lib/pricing-live";
import type { LivePricing } from "@/lib/pricing-resolve";
import { getServices, type LiveService } from "@/lib/services-live";
import { readOverrides, type ServiceCategory } from "@/lib/site-overrides";
import { snowSeason } from "@/lib/winter-photos";

/**
 * Одна карточка услуги, уже решённая под язык.
 *
 * Сетки — клиентские компоненты: у них есть фильтр по разделу и они не могут ни
 * читать хранилище, ни вызывать text(). Раньше они брали список услуг прямо из
 * кода, и поэтому услуга, созданная оператором в панели, не появлялась на сайте
 * нигде — она лежала в хранилище, её показывала только сама админка.
 *
 * Теперь сервер отдаёт им готовый список: услуги из кода и услуги оператора в
 * одном виде, в одном порядке. Что откуда пришло, сетке знать незачем.
 */
export type ServiceCard = {
  slug: string;
  /** Адрес без языка: у услуги может быть своя страница вне /services. */
  href: string;
  title: string;
  shortDescription: string;
  category: ServiceCategory;
  /** Строка цены: от оператора, если он её задал, иначе из живого тарифа. */
  priceNote?: string;
  /** Подпись «Иллюстрация» — у активностей, где техника на кадре нарисована. */
  photoNote?: string;
  /** Фон карточки: путь из кода или адрес загруженного фото. */
  frame: { src: string; localSrc?: string; position?: string };
  alt: string;
};

/** Фото по умолчанию для своей услуги: оператор мог его не выбрать. */
const FALLBACK_IMAGE = "poolWideChalets" as const;

/** Горка и топчан: зимой кадр под снегом, в сезон — летний снимок. */
const BY_SEASON: Record<string, { winter: keyof typeof resortImages; summer: keyof typeof resortImages }> = {
  tubing: { winter: "winterTubing", summer: "tubingTwoLanes" },
  topchan: { winter: "winterTopchanCard", summer: "galTopchanPeaks" },
};

/**
 * Картинка услуги.
 *
 * У своей услуги в поле image лежит либо ключ реестра, либо адрес загруженного
 * файла. Адрес принимаем только из нашего же хранилища — иначе сохранённый
 * документ мог бы указать сайт на чужой сервер.
 */
function frameFor(service: LiveService, locale: Locale) {
  const season = service.isCustom ? undefined : BY_SEASON[service.slug];
  const key = season
    ? season[snowSeason() ? "winter" : "summer"]
    : service.isCustom
      ? service.custom?.image
      : service.base?.image;

  if (key && key in resortImages) {
    const image = resortImages[key as keyof typeof resortImages];
    return { frame: image, alt: text(image.alt, locale) };
  }

  // Картинка из нашего хранилища. С 15.09.2026 это путь /blob/ на своём
  // сервере; прежние адреса Vercel Blob всё ещё встречаются в сохранённых
  // данных оператора, поэтому принимаются оба, пока те не вымоются.
  const ownStore =
    !!key &&
    (key.startsWith("/blob/") ||
      (key.startsWith("https://") && key.includes(".public.blob.vercel-storage.com/")));

  if (ownStore) {
    return { frame: { src: key }, alt: service.custom?.title ?? "" };
  }

  const fallback = resortImages[FALLBACK_IMAGE];
  return { frame: fallback, alt: text(fallback.alt, locale) };
}

/** Короткое описание своей услуги: отдельное поле, иначе начало основного. */
function shortOf(service: LiveService, locale: Locale): string {
  if (!service.isCustom) return text(service.base!.shortDescription, locale);
  const custom = service.custom!;
  if (custom.shortDescription) return custom.shortDescription;
  return custom.description.length > 140
    ? `${custom.description.slice(0, 137).trimEnd()}…`
    : custom.description;
}

function toCard(service: LiveService, locale: Locale, pricing: LivePricing): ServiceCard {
  const { frame, alt } = frameFor(service, locale);
  return {
    slug: service.slug,
    // href из кода ведёт на собственную страницу услуги (бассейн, тюбинг);
    // у остальных — страница в каталоге.
    href: service.base?.href ?? `/services/${service.slug}`,
    title: service.isCustom ? service.custom!.title : text(service.base!.title, locale),
    shortDescription: shortOf(service, locale),
    category: service.isCustom ? service.custom?.category ?? "relax" : service.base!.category,
    priceNote: service.priceNote ?? servicePrice(service.slug, pricing, locale),
    photoNote: getActivity(service.slug) ? text(illustrationNote, locale) : undefined,
    frame,
    alt,
  };
}

/** Все видимые услуги в порядке, заданном оператором. */
export const serviceCards = cache(async (locale: Locale): Promise<ServiceCard[]> => {
  const [live, pricing] = await Promise.all([getServices(), getPricing()]);
  return live.map((s) => toCard(s, locale, pricing));
});

/**
 * Карточки для главной.
 *
 * Порядок и состав задаёт оператор: галочка «на главной» и номер. Услуга,
 * снятая с главной, остаётся в каталоге и на своей странице — это разные
 * решения, и панель разделяет их двумя разными переключателями.
 */
export const homeServiceCards = cache(async (locale: Locale): Promise<ServiceCard[]> => {
  const [all, pricing] = await Promise.all([getServices(), getPricing()]);
  return all.filter((s) => s.showOnHome).map((s) => toCard(s, locale, pricing));
});

/** Одна услуга для её собственной страницы, или null. */
export async function serviceCard(slug: string, locale: Locale): Promise<ServiceCard | null> {
  const found = (await getServices()).find((s) => s.slug === slug);
  return found ? toCard(found, locale, await getPricing()) : null;
}

/** Полное описание своей услуги — для её страницы. */
export async function customServiceBody(slug: string): Promise<string | null> {
  const data = await readOverrides();
  const found = data.customServices.find((c) => c.slug === slug && !c.hidden);
  return found?.description ?? null;
}
