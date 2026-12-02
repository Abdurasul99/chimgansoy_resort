import { activePromotions } from "@/lib/promo-nights";
import { dictionaries } from "@/content/translations";
import type { Locale } from "@/i18n/config";
import { WinterCoupon } from "@/components/new-year/WinterOffers";
import { SectionHeader } from "@/components/ui/SectionHeader";

type Props = { locale: Locale };

/**
 * Действующие акции на главной.
 *
 * Стоят выше отзывов и галереи: акция отвечает на вопрос «почему сейчас».
 * С 02.12.2026 («Ночь в горах», полный редизайн) карточки — те же, что на
 * зимнем экране (WinterCoupon): матовое ночное стекло, золото, стикер. До
 * этого здесь был свой светлый купон; держать два рисунка одной акции —
 * значит дважды чинить каждую правку. Ссылки несут utm_medium=offers и slug
 * акции в utm_content — в заявке видно, что сработало.
 */
export function OffersSection({ locale }: Props) {
  const dict = dictionaries[locale];
  const active = activePromotions();
  if (!active.length) return null;

  return (
    <section className="relative px-4 py-20 sm:px-6 lg:px-8" id="offers">
      <div className="mx-auto max-w-7xl">
        <SectionHeader eyebrow={dict.home.offersEyebrow} title={dict.home.offersTitle} italic />
        <div className="mt-10 grid gap-5">
          {active.map((p) => (
            <WinterCoupon key={p.slug} promo={p} locale={locale} medium="offers" />
          ))}
        </div>
      </div>
    </section>
  );
}
