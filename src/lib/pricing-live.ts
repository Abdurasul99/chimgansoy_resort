import { cache } from "react";
import { activitySlugs } from "@/content/activity-slugs";
import { resolvePricing, type LivePricing } from "@/lib/pricing-resolve";
import { readOverrides, type OverrideData } from "@/lib/site-overrides";

export type { LivePricing } from "@/lib/pricing-resolve";
export { resolvePricing, isWeekendBand } from "@/lib/pricing-resolve";

/**
 * Resolved pricing for this request.
 *
 * Split from pricing-resolve.ts because THIS half reaches Blob: the request
 * forms are client components and must import the pure resolver, or the whole
 * @vercel/blob client ends up in the browser bundle.
 *
 * cache() deduplicates within one render — a page that shows the tariff in
 * three places reads Blob once. Across requests readOverrides() has its own
 * tagged cache, invalidated when the operator saves.
 */
export const getPricing = cache(async (): Promise<LivePricing> => {
  const overrides: OverrideData = await readOverrides();
  const live = resolvePricing(overrides.prices);
  /*
   * Активность, скрытая в /admin/uslugi, остаётся без тарифа: консьерж, первый
   * экран и карточки читают цены отсюда и перестают её предлагать сами.
   */
  for (const slug of activitySlugs) {
    if (overrides.services[slug]?.hidden) live.activities[slug] = [];
  }
  return live;
});
