import type { Metadata } from "next";
import { PageHero } from "@/components/sections/PageHero";
import { BookingWidget } from "@/components/sections/BookingWidget";
import { ServicesGrid } from "@/components/sections/ServicesGrid";
import { ActivityPriceBoard } from "@/components/sections/ActivityPriceBoard";
import { ActivitySafety } from "@/components/sections/ActivitySafety";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { activitySlugs } from "@/content/activity-slugs";
import { dictionaries } from "@/content/translations";
import { pageSeo } from "@/content/seo";
import { getLocaleParam } from "@/lib/content";
import { serviceCards } from "@/lib/service-cards";
import { buildMetadata } from "@/lib/metadata";
import { getPricing } from "@/lib/pricing-live";
import { seasonImage } from "@/lib/winter-photos";

type PageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const locale = await getLocaleParam(params);
  return buildMetadata(locale, pageSeo.services, "/services");
}

/**
 * Каталог рисуется на каждый запрос.
 *
 * Он целиком состоит из того, чем оператор управляет в /admin/uslugi, а
 * кешированная страница до его правок не доходила: проверено на проде — услуга,
 * созданная в панели, появлялась здесь только после следующего деплоя, сколько
 * бы ни прошло времени. Страница лёгкая и не самая посещаемая; предсказуемость
 * панели тут дороже сэкономленного рендера.
 */
export const dynamic = "force-dynamic";


export default async function ServicesPage({ params }: PageProps) {
  const locale = await getLocaleParam(params);
  /**
   * Каталог целиком приходит из данных: услуги из кода и услуги, созданные
   * оператором, в одном списке и в заданном им порядке. Выключенные сюда не
   * попадают, а их адреса уводят в этот же каталог.
   */
  const [cards, pricing] = await Promise.all([serviceCards(locale), getPricing()]);
  const visible = cards.map((c) => c.slug);
  const dict = dictionaries[locale];

  return (
    <>
      <PageHero
        locale={locale}
        title={dict.pages.services.title}
        lead={dict.pages.services.lead}
        // Was aframeLawnWide — a tower crane stands in the sky above the third
        // cabin's roofline, at the top of the page that lists what we offer.
        // Зимой — санки под Чимганом, весной сам возвращается летний кадр.
        image={seasonImage("winterSanki", "poolWideChalets")}
        eyebrow="CHIMGAN DARBAZA"
      />

      {/* Search widget — dates/guests -> Exely engine on /bron (Exely SEO tip) */}
      <BookingWidget locale={locale} />

      <section className="px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <SectionHeader title={dict.home.thingsTitle} text={dict.home.thingsText} />
          <div className="mt-8">
            <ServicesGrid locale={locale} items={cards} />
          </div>
        </div>
      </section>

      {activitySlugs.some((s) => visible.includes(s)) ? (
        <section className="px-4 pb-16 sm:px-6 lg:px-8">
          <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
            <ActivityPriceBoard locale={locale} pricing={pricing} visible={visible} />
            <ActivitySafety locale={locale} />
          </div>
        </section>
      ) : null}
    </>
  );
}
