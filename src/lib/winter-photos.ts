import { resortImages } from "@/content/images";
import { WINTER_DEFAULT_FROM, WINTER_PHOTOS_UNTIL } from "@/content/season";
import { topchanClosure } from "@/content/topchan-closure";
import type { ImageAsset } from "@/content/types";
import { todayTashkent } from "@/lib/promo-nights";

type Key = keyof typeof resortImages;

/** Лежит ли сейчас снег: шапки страниц зимние с 1 декабря по конец февраля. */
export function snowSeason(today = todayTashkent()): boolean {
  return today >= WINTER_DEFAULT_FROM && today <= WINTER_PHOTOS_UNTIL;
}

/**
 * Кадр шапки по сезону: зимой — вечер под снегом, как первый экран главной,
 * весной сам возвращается летний снимок. Ничего вручную менять не надо.
 */
export function seasonImage(winter: Key, summer: Key, today?: string): ImageAsset {
  return resortImages[snowSeason(today) ? winter : summer];
}

/**
 * Летние снимки топчанов на главной: их нет, пока топчаны закрыты, и зимой —
 * зелёная лужайка рядом с заснеженным первым экраном читается как старый сайт.
 */
export const hideTopchanPhotos = (): boolean => topchanClosure.closed || snowSeason();
