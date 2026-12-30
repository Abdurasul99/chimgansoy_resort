import type { Metadata } from "next";
import { PageHero } from "@/components/sections/PageHero";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { policies } from "@/content/policies";
import { dictionaries } from "@/content/translations";
import { getLocaleParam, getPolicy } from "@/lib/content";
import { buildMetadata } from "@/lib/metadata";
import { list, text } from "@/lib/localize";
import { clock } from "@/components/ui/Clock";
import { localizePath } from "@/i18n/routing";
import { seasonImage } from "@/lib/winter-photos";

/** Раз в час: шапка сама меняется с зимней на летнюю (lib/winter-photos.ts). */
export const revalidate = 3600;

type PageProps = {
  params: Promise<{ locale: string; slug: string }>;
};

export function generateStaticParams() {
  return policies.map((policy) => ({ slug: policy.slug }));
}

/**
 * Заголовки для поиска у документов, которые есть только на русском
 * (policies-legal.ts собирает build-legal.js, руками его не правим). Без них у
 * трёх языковых версий были одинаковые title и description — Яндекс.Вебмастер
 * 22.12.2026 показал их как дубли. Сам текст документа не меняется.
 */
const LEGAL_SEO: Record<string, { title: { uz: string; en: string }; description: { uz: string; en: string } }> = {
  "payment-refund": {
    title: { uz: "Qaytariş va bekor qiliş siyosati", en: "Cancellation and refund policy" },
    description: {
      uz: "CHIMGAN DARBAZA toğ kurortida bronni özgartiriş, bekor qiliş va pulni qaytariş tartibi. Hujjat rus tilida.",
      en: "How bookings at the CHIMGAN DARBAZA mountain resort are changed, cancelled and refunded. Document in Russian.",
    },
  },
  "privacy-policy": {
    title: { uz: "Maxfiylik siyosati", en: "Privacy policy" },
    description: {
      uz: "Sayt foydalanuvçilari va CHIMGAN DARBAZA mehmonlarining şaxsiy ma'lumotlarini qayta işlaş va himoya qiliş tartibi. Hujjat rus tilida.",
      en: "How personal data of website users and CHIMGAN DARBAZA guests is processed and protected. Document in Russian.",
    },
  },
  "public-offer": {
    title: { uz: "Ommaviy oferta", en: "Public offer agreement" },
    description: {
      uz: "CHIMGAN DARBAZA toğ kurortida yaşaş va kunlik dam oliş xizmatlarini körsatiş şartlari. Hujjat rus tilida.",
      en: "Terms for accommodation and day-visit services at the CHIMGAN DARBAZA mountain resort. Document in Russian.",
    },
  },
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const locale = await getLocaleParam(params);
  const policy = getPolicy(slug);

  const meta = buildMetadata(locale, {
    title: { ...policy.title, ...LEGAL_SEO[policy.slug]?.title },
    description: { ...policy.description, ...LEGAL_SEO[policy.slug]?.description },
  }, `/legal/${policy.slug}`);
  // Real legal documents are marked indexable; remaining placeholder pages
  // (thin content) stay out of the index until their final copy lands.
  return { ...meta, robots: { index: policy.indexable ?? false, follow: true } };
}

export default async function LegalPage({ params }: PageProps) {
  const { slug } = await params;
  const locale = await getLocaleParam(params);
  const policy = getPolicy(slug);
  const dict = dictionaries[locale];

  return (
    <>
      <PageHero
        locale={locale}
        title={text(policy.title, locale)}
        lead={text(policy.description, locale)}
        image={seasonImage("winterChimgan", "mountainRidge")}
        eyebrow="CHIMGAN DARBAZA"
        size="compact"
      />

      <section className="px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl rounded-2xl border border-[color:var(--line)] bg-[var(--paper)] p-6 shadow-[var(--shadow-card)] sm:p-8">
          {policy.document && (
            <figure className="mb-10">
              {/*
                Скан под <picture>, а не <Image>: файл лежит в public и не
                нуждается в перегенерации, а запасной jpeg нужен ровно для тех
                браузеров, где webp не открывается.

                loading="lazy" сознательно НЕ ставится: на этой странице скан —
                главное содержимое, ради него её и открывают.
              */}
              <picture>
                {policy.document.previewFallback && (
                  <source srcSet={policy.document.preview} type="image/webp" />
                )}
                <img
                  src={policy.document.previewFallback ?? policy.document.preview}
                  alt={text(policy.document.caption, locale)}
                  width={policy.document.width}
                  height={policy.document.height}
                  className="w-full rounded-xl border border-[color:var(--line)] bg-white shadow-[var(--shadow-card)]"
                />
              </picture>
              <figcaption className="mt-3 text-center text-xs leading-6 text-[var(--muted)]">
                {text(policy.document.caption, locale)}
              </figcaption>
              <div className="mt-5 text-center">
                <ButtonLink href={policy.document.file} variant="secondary" external>
                  {text(policy.document.download, locale)}
                </ButtonLink>
              </div>
            </figure>
          )}
          {policy.sections.map((section, index) => (
            <section key={text(section.title, locale)} className={index === policy.sections.length - 1 ? "" : "mb-10"}>
              <h2 className="font-serif text-2xl font-semibold text-[var(--ink)] [overflow-wrap:anywhere] sm:text-3xl">{text(section.title, locale)}</h2>
              {/* Заголовок приложения без своих абзацев — без пустого списка. */}
              {list(section.items, locale).length > 0 && (
                <ul className="mt-5 space-y-3 text-sm leading-7 text-[var(--muted)]">
                  {list(section.items, locale).map((item) => (
                    <li key={item}>{clock(item)}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}
          <div className="mt-10">
            <ButtonLink href={localizePath(locale, "/contact")} variant="primary">
              {dict.pages.contact.title}
            </ButtonLink>
          </div>
        </div>
      </section>
    </>
  );
}
