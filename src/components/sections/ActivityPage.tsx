import { illustrationNote, type Activity } from "@/content/activities";
import { resortImages } from "@/content/images";
import type { Locale } from "@/i18n/config";
import { ActivityRequestForm } from "@/components/sections/ActivityRequestForm";
import { ActivitySafety } from "@/components/sections/ActivitySafety";
import { PageHero } from "@/components/sections/PageHero";
import { ServicesGrid } from "@/components/sections/ServicesGrid";
import { Icon } from "@/components/ui/Icon";
import { ImageFrame } from "@/components/ui/ImageFrame";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { list, text } from "@/lib/localize";
import { getPricing } from "@/lib/pricing-live";
import { serviceCards } from "@/lib/service-cards";

const OTHER: Record<Locale, string> = {
  ru: "Чем ещё заняться",
  uz: "Yana nima qiliş mumkin",
  en: "More to do here",
};

/**
 * Страница одной активности: багги, «Снежок», санки.
 *
 * Как у топчана и тюбинга, форма стоит сразу под шапкой: гость пришёл с
 * карточки и уже знает, за чем. На широком экране рядом с ней фото, описание и
 * правила; на телефоне сначала форма, потом чтение.
 */
export async function ActivityPage({ locale, activity }: { locale: Locale; activity: Activity }) {
  const [pricing, cards] = await Promise.all([getPricing(), serviceCards(locale)]);
  const others = cards.filter((c) => c.slug !== activity.slug && c.category === "activity").map((c) => c.slug);

  return (
    <>
      <PageHero
        locale={locale}
        eyebrow={text(activity.bestFor, locale)}
        title={text(activity.title, locale)}
        lead={text(activity.lead, locale)}
        image={resortImages[activity.image]}
      />

      <section className="px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-start lg:gap-12">
          <div id="request" className="scroll-mt-24">
            <ActivityRequestForm
              locale={locale}
              activity={activity.slug}
              eyebrow={text(activity.title, locale)}
              tariff={pricing.activities[activity.slug]}
              parking={{ weekday: pricing.parking, weekend: pricing.parkingWeekend }}
            />
          </div>

          <div className="min-w-0 space-y-8">
            <figure>
              <ImageFrame image={resortImages[activity.cardImage]} locale={locale} className="aspect-[3/2]" />
              <figcaption className="mt-2 text-xs leading-5 text-[var(--muted)]">{text(illustrationNote, locale)}</figcaption>
            </figure>
            <div>
              <p className="text-base leading-7 text-[var(--ink)]">{text(activity.description, locale)}</p>
              <ul className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {list(activity.highlights, locale).map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm leading-6 text-[var(--muted)]">
                    <Icon name="check" className="mt-1 h-4 w-4 shrink-0 text-[var(--accent-ink)]" />
                    <span className="min-w-0">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <ActivitySafety locale={locale} />
          </div>
        </div>
      </section>

      {others.length ? (
        <section className="bg-[var(--surface)] px-4 py-14 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <SectionHeader title={OTHER[locale]} />
            <div className="mt-8">
              <ServicesGrid locale={locale} items={cards} slugs={others} showFilters={false} />
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}
