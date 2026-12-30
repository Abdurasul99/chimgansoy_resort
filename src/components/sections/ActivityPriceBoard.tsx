import { activities } from "@/content/activities";
import { topchanPricing } from "@/content/pricing";
import type { Locale } from "@/i18n/config";
import { localizePath } from "@/i18n/routing";
import { CURRENCY, minutesLabel } from "@/lib/activity-price";
import { text } from "@/lib/localize";
import type { LivePricing } from "@/lib/pricing-resolve";
import { money, ridesRu } from "@/lib/tariff";

type L = Record<Locale, string>;

const COPY = {
  title: { ru: "Прайс на активности", uz: "Faol dam oliş narxlari", en: "Activity prices" } as L,
  lead: {
    ru: "Одна цена всю неделю, в будни и в выходные.",
    uz: "Butun hafta bir xil narx: iş kunlari ham, dam oliş kunlari ham.",
    en: "One price all week, weekdays and weekends alike.",
  } as L,
  topchan: { ru: "Топчан", uz: "Topçan", en: "Topchan" } as L,
  topchanNote: { ru: "Оплата аренды не возвращается", uz: "Ijara tölovi qaytarilmaydi", en: "The rental payment is non-refundable" } as L,
  upTo: {
    ru: `до ${topchanPricing.capacity} человек`,
    uz: `${topchanPricing.capacity} kişigaça`,
    en: `up to ${topchanPricing.capacity} people`,
  } as L,
  tubing: { ru: "Тюбинг-горка", uz: "Tyubing tepaligi", en: "Tubing hill" } as L,
  tubingNote: {
    ru: "Гостям домиков первый спуск бесплатно",
    uz: "Uyça mehmonlariga birinçi uçiş bepul",
    en: "Cabin guests get the first ride free",
  } as L,
};

const ridesLabel = (n: number, locale: Locale) =>
  locale === "ru" ? `${n} ${ridesRu(n)}` : locale === "uz" ? `${n} marta uçiş` : `${n} rides`;

/**
 * Прайс активностей одной таблицей: строка — услуга, рядом все её цены.
 *
 * Цены живые (админка → «Цены»). Строка показывается, только если услуга
 * видна гостям: скрытая в /admin/uslugi уходит и отсюда.
 */
export function ActivityPriceBoard({
  locale,
  pricing,
  visible,
}: {
  locale: Locale;
  pricing: LivePricing;
  /** Слаги услуг, которые сейчас показаны на сайте. */
  visible: string[];
}) {
  const rows = [
    ...activities.map((a) => ({
      slug: a.slug as string,
      href: `/services/${a.slug}`,
      title: text(a.title, locale),
      note: text(a.priceNote, locale),
      prices: pricing.activities[a.slug].map((x) => ({ label: minutesLabel(x.minutes, locale), price: x.price })),
    })),
    {
      slug: "tubing",
      href: "/tubing",
      title: COPY.tubing[locale],
      note: COPY.tubingNote[locale],
      prices: pricing.tubing.packages.map((p) => ({ label: ridesLabel(p.rides, locale), price: p.price })),
    },
    {
      slug: "topchan",
      href: "/topchan",
      title: COPY.topchan[locale],
      note: COPY.topchanNote[locale],
      prices: [{ label: COPY.upTo[locale], price: pricing.topchan.weekday }],
    },
  ].filter((r) => visible.includes(r.slug));

  if (!rows.length) return null;

  return (
    <div className="rounded-3xl border border-[color:var(--line)] bg-[var(--paper)] p-6 shadow-[var(--shadow-card)] sm:p-8">
      <h2 className="font-serif text-2xl font-semibold leading-tight text-[var(--ink)] sm:text-3xl">{COPY.title[locale]}</h2>
      <p className="mt-2 text-sm leading-6 text-[var(--muted)]">{COPY.lead[locale]}</p>
      <ul className="mt-4 divide-y divide-[color:var(--line)]">
        {rows.map((r) => (
          <li
            key={r.slug}
            className="grid grid-cols-1 gap-x-6 gap-y-3 py-4 last:pb-0 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
          >
            <div>
              <a
                href={localizePath(locale, r.href)}
                className="text-base font-bold text-[var(--ink)] underline decoration-[var(--accent-ink)]/40 underline-offset-4 hover:text-[var(--accent-ink)]"
              >
                {r.title}
              </a>
              <p className="mt-1 text-xs leading-5 text-[var(--muted)]">{r.note}</p>
            </div>
            {/* Три равные колонки: цены разных услуг стоят друг под другом. */}
            <dl className="grid grid-cols-[repeat(auto-fill,minmax(6.25rem,1fr))] gap-y-2.5 sm:w-[21rem] sm:grid-cols-3">
              {r.prices.map((p) => (
                <div key={p.label}>
                  <dt className="text-xs text-[var(--muted)]">{p.label}</dt>
                  <dd className="mt-0.5 whitespace-nowrap text-base font-bold text-[var(--accent-ink)]">
                    {money(p.price)} <span className="text-xs text-[var(--muted)]">{CURRENCY[locale]}</span>
                  </dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </div>
  );
}
