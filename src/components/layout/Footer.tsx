import Link from "next/link";
import { contacts } from "@/content/contacts";
import { footerNavigation } from "@/content/navigation";
import { dictionaries } from "@/content/translations";
import type { Locale } from "@/i18n/config";
import { localizePath } from "@/i18n/routing";
import { text } from "@/lib/localize";
import { hiddenServiceSlugs } from "@/lib/services-live";
import { ContactForm } from "@/components/layout/ContactForm";
import { RevealTitle } from "@/components/scenes/Reveal";

type FooterProps = {
  locale: Locale;
};

/**
 * Was https://chimgan-uslugi.vercel.app — a separate deployment meant to hold
 * the services catalogue with its own admin panel.
 *
 * Repointed at this site's own /services on 2026-08-04. That deployment has no
 * database (none was ever provisioned on the team — the Vercel storage API
 * lists exactly one store, and it is this site's blob archive), so its
 * catalogue renders "Каталог пока недоступен", its news page renders "Пока
 * новостей нет", and it contains no request form at all: the form lives inside
 * a service card, and no service card ever renders. This block promised
 * "цены и заявка" and delivered an empty page on a vercel.app address.
 *
 * /services here is real, populated and localised, and the admin panel is
 * moving to /admin on this site — which is the reason the other deployment
 * exists at all.
 */
const SERVICES_PATH = "/services";
const SERVICES_LABEL = {
  ru: "Услуги на территории",
  uz: "Hududdagi xizmatlar",
  en: "Services on the grounds",
};
const SERVICES_HINT = {
  ru: "Аренда, активности и сервисы — цены и заявка",
  uz: "Ijara, faol dam oliş va xizmatlar — narxlar va ariza",
  en: "Rentals, activities and services — prices and requests",
};

const PLACE: Record<Locale, string> = {
  ru: "Горный курорт, Узбекистан",
  uz: "Toğ kurorti, Özbekiston",
  en: "Mountain resort, Uzbekistan",
};
const BYE: Record<Locale, string> = { ru: "До встречи\nв горах", uz: "Toğlarda\nkörişguniça", en: "See you\nin the mountains" };

export async function Footer({ locale }: FooterProps) {
  const dict = dictionaries[locale];
  // Услуга, выключенная в /admin/uslugi, не должна оставаться ссылкой в подвале:
  // её страница уже не отвечает, и гость упирается в тупик на каждой странице
  // сайта сразу. Подвал — единственное место, где эти адреса записаны руками.
  const hidden = await hiddenServiceSlugs();
  // «Кухня и меню» (/services/restaurant) в подвале всегда ведёт в ресторан.
  // Раньше подмена шла только после открытия ресторана в админке, а пока он «скрыт», строка вела на выключенную услугу — и её
  // вычёркивал фильтр ниже: ресторана в подвале не было вовсе, хотя главная
  // уже зовёт в него крупной кнопкой (оператор, 30.09.2026: «линк ресторана не
  // работает»).
  const groups = footerNavigation.map((g) =>
    g.links.some((l) => l.href === "/services/restaurant")
      ? {
          ...g,
          links: g.links.flatMap((l) =>
            l.href === "/services/restaurant"
              ? [{ href: "/restaurant", label: { ru: "Ресторан и меню", uz: "Restoran va menyu", en: "Restaurant & menu" } }]
              : [l],
          ),
        }
      : g,
  );
  const isHidden = (href: string) => {
    const slug = href.startsWith("/services/") ? href.slice("/services/".length) : null;
    return slug !== null && hidden.includes(slug);
  };

  return (
    // Подвал — глубже фона страницы, прощание крупно, как заголовки сцен (30.12.2026).
    <footer className="relative overflow-hidden bg-[#04070d]">
      {/* Кадр кончается, день тоже: мягкий свет сверху вместо силуэта гор. */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[70%] bg-[radial-gradient(60%_60%_at_50%_0%,rgba(255,210,122,0.1),transparent_70%)]"
        aria-hidden="true"
      />

      <div className="relative border-b border-[var(--line)] px-4 pb-16 pt-24 sm:px-6 sm:pt-32 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="sc-kicker">
                <b>CHIMGAN DARBAZA</b> {PLACE[locale]}
              </p>
              <div className="mt-5">
                <RevealTitle as="p" text={BYE[locale]} className="sc-title sc-title--bye" />
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              <a
                href={`tel:${contacts.phone.replaceAll(" ", "")}`}
                className="btn-press glass-btn inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-full px-6 py-3 text-sm font-bold transition-all duration-300"
              >
                {contacts.phone}
              </a>
              <a
                href={contacts.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-press glass-btn inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-full px-6 py-3 text-sm font-bold transition-all duration-300"
              >
                WhatsApp
              </a>
              <a
                href={contacts.telegramBot}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-press glass-btn inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-full px-6 py-3 text-sm font-bold transition-all duration-300"
              >
                Telegram
              </a>
              <a
                href={contacts.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-press glass-btn inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-full px-6 py-3 text-sm font-bold transition-all duration-300"
              >
                Instagram
              </a>
            </div>
          </div>
        </div>
      </div>

      <div className="px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl grid gap-12 lg:grid-cols-[1fr_1.8fr]">
          <div className="space-y-6">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-[var(--muted)]">
                {locale === "ru" ? "Контакты" : locale === "uz" ? "Aloqa" : "Contact"}
              </p>
              <div className="mt-4 space-y-2 text-sm text-[var(--muted)]">
                <p>{text(contacts.address, locale)}</p>
                <a href={`tel:${contacts.phone.replaceAll(" ", "")}`} className="flex min-h-10 items-center transition-colors hover:text-[var(--sun)] sm:block sm:min-h-0">
                  {contacts.phone}
                </a>
                <a href={`mailto:${contacts.email}`} className="flex min-h-10 items-center transition-colors hover:text-[var(--sun)] sm:block sm:min-h-0">
                  {contacts.email}
                </a>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6 sm:grid-cols-2 lg:grid-cols-2">
              {groups.map((group) => (
                <div key={text(group.title, locale)}>
                  <h3 className="text-[10px] font-bold uppercase tracking-widest text-[var(--muted)]">{text(group.title, locale)}</h3>
                  <ul className="mt-2 sm:mt-4 sm:space-y-2.5">
                    {group.links.filter((item) => !isHidden(item.href)).map((item) => (
                      <li key={item.href}>
                        <Link
                          href={localizePath(locale, item.href)}
                          prefetch={false}
                          className="inline-flex min-h-10 items-center text-sm text-[var(--muted)] transition-colors hover:text-[var(--sun)] sm:inline sm:min-h-0"
                        >
                          {text(item.label, locale)}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            {/* Internal now, so <Link> and not a plain <a> — see the note on
                SERVICES_PATH for why it stopped pointing off-site. */}
            <Link
              href={localizePath(locale, SERVICES_PATH)}
              prefetch={false}
              className="mt-8 flex items-center justify-between gap-4 rounded-2xl border border-[var(--sun)]/30 bg-[var(--sun)]/10 px-5 py-4 transition-colors hover:border-[var(--sun)]/60 hover:bg-[var(--sun)]/15"
            >
              <span className="min-w-0">
                <span className="block text-sm font-bold text-white">
                  {text(SERVICES_LABEL, locale)}
                </span>
                <span className="mt-0.5 block text-xs text-white/70">
                  {text(SERVICES_HINT, locale)}
                </span>
              </span>
              <span aria-hidden className="shrink-0 text-lg text-[var(--sun)]">
                →
              </span>
            </Link>
          </div>

          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-[var(--muted)]">{dict.footer.formTitle}</p>
            <p className="mt-3 text-sm leading-6 text-[var(--muted)]">{dict.footer.formLead}</p>
            <div className="mt-6">
              <ContactForm dict={dict.footer} locale={locale} />
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-[var(--line)] px-4 py-5 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-[var(--muted)]">
            © 2026 CHIMGAN DARBAZA. {dict.footer.legalNote}
          </p>
          <p className="text-xs text-[var(--muted)]">chimgandarbaza.uz</p>
        </div>
      </div>
    </footer>
  );
}
