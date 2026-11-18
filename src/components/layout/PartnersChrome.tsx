"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { contacts } from "@/content/contacts";

/**
 * Партнёрский раздел живёт без гостевой обвязки.
 *
 * Владелец, 11.11.2026: «сегмент B2B никак не пересекается с B2C». На
 * /partners, /partners/o/<ключ> и /adminpartners нет гостевой шапки с
 * «Забронировать», подвала с формой отдыха и ИИ-консьержа — вместо них своя
 * светлая шапка в палитре сайта (с 14.11.2026; до того была тёмной). Обёртки — клиентские, как HideOnBron: путь известен только
 * здесь, а сами шапка и подвал рендерятся на сервере и приходят готовыми.
 */
const PARTNERS_PATH = /^\/(ru|uz|en)\/(partners|adminpartners)(\/|$)/;

export function isPartnersPath(pathname: string): boolean {
  return PARTNERS_PATH.test(pathname);
}

export function HideOnPartners({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (isPartnersPath(pathname)) return null;
  return <>{children}</>;
}

const LANGS = ["ru", "uz", "en"] as const;

/** Навигация партнёрского раздела — одна и та же в шапке и подвале. */
function b2bNav(locale: string) {
  const l = `/${locale}/partners`;
  return [
    { href: `${l}#numbers`, label: "О площадке" },
    { href: `${l}#industries`, label: "Отрасли" },
    { href: `${l}/detail#map`, label: "Карта точек" },
    { href: `${l}/detail#formats`, label: "Форматы" },
  ];
}

const HOURS = "Ежедневно 08:00–21:00";

export function PartnersFooter() {
  const pathname = usePathname();
  if (!isPartnersPath(pathname)) return null;
  const [, current = "ru", ...rest] = pathname.split("/");
  if (rest[0] === "adminpartners") return null;
  const tel = `tel:${contacts.phone.replace(/\s/g, "")}`;
  const linkCls = "text-white/75 transition hover:text-[var(--sun)]";
  // На персональных страницах /partners/o/<ключ> своей формы нет — ведём на лендинг.
  const req = rest[1] === "o" ? `/${current}/partners#request` : "#request";

  return (
    <footer className="text-white print:hidden" style={{ background: "#1f2a33" }}>
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-4 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          <p className="font-serif text-2xl font-bold tracking-wide">CHIMGAN DARBAZA</p>
          <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.2em] text-[var(--sun)]">Партнёрства и развитие</p>
          <p className="mt-4 max-w-xs text-sm leading-6 text-white/65">
            Всесезонный горный курорт на высоте 1700 м в Чимгане. Место, где бренд сопровождает гостя весь день.
          </p>
          <a href={req} className="mt-6 inline-flex rounded-full bg-[var(--sun)] px-5 py-2.5 text-sm font-bold text-[var(--on-accent)] transition hover:bg-[var(--sun-dark)] hover:text-white">
            Обсудить партнёрство →
          </a>
        </div>

        <nav aria-label="Разделы">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-white/45">Разделы</p>
          <ul className="mt-4 space-y-2.5 text-sm">
            {b2bNav(current).map((n) => (
              <li key={n.href}>
                <Link href={n.href} className={linkCls}>{n.label}</Link>
              </li>
            ))}
            <li>
              <a href={req} className={linkCls}>Заявка</a>
            </li>
          </ul>
        </nav>

        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-white/45">Контакты</p>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><a href={tel} className="text-base font-bold text-white hover:text-[var(--sun)]">{contacts.phone}</a></li>
            <li><a href={`mailto:${contacts.email}`} className={linkCls}>{contacts.email}</a></li>
            <li className="flex flex-wrap gap-x-4 gap-y-1 pt-1">
              <a href={contacts.telegram} target="_blank" rel="noopener noreferrer" className={linkCls}>Telegram</a>
              <a href={contacts.whatsapp} target="_blank" rel="noopener noreferrer" className={linkCls}>WhatsApp</a>
              <a href={contacts.instagram} target="_blank" rel="noopener noreferrer" className={linkCls}>Instagram</a>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-white/45">Где мы</p>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li className="text-white/75">{contacts.address.ru}</li>
            <li className="text-white/75">{HOURS}</li>
            <li className="flex flex-wrap gap-x-4 gap-y-1 pt-1">
              <a href={contacts.yandexMapsUrl} target="_blank" rel="noopener noreferrer" className={linkCls}>Яндекс Карты</a>
              <a href={contacts.googleMapsUrl} target="_blank" rel="noopener noreferrer" className={linkCls}>Google Maps</a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-6xl px-4 py-5 text-xs text-white/45 sm:px-6">
          © {new Date().getFullYear()} CHIMGAN DARBAZA RESORT · Материалы для партнёров. Цифры — оценки курорта.
        </p>
      </div>
    </footer>
  );
}

export function PartnersHeader() {
  const pathname = usePathname();
  if (!isPartnersPath(pathname)) return null;
  const [, current = "ru", ...rest] = pathname.split("/");
  // Общая страница /partners — портал со своей шапкой (навигация, Board Memo,
  // AI-экспорт); две шапки друг над другом не нужны.
  if (rest.length === 1 && rest[0] === "partners") return null;
  const admin = rest[0] === "adminpartners";
  const tail = rest.join("/");
  const label = { ru: "Партнёрам", uz: "Hamkorlar uchun", en: "For partners" }[current as "ru"] ?? "Партнёрам";
  // Лендинг и рабочая панель пока только на русском: переключатель языка там
  // вёл бы на ту же русскую страницу, поэтому вместо него — кнопка к расчёту.
  const b2b = rest[0] === "partners" && (rest.length === 1 || rest[1] === "" || rest[1] === "detail");

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--line)] bg-[var(--glass-bg-strong)] text-[var(--ink)] backdrop-blur print:hidden">
      <div className="mx-auto flex h-[4.5rem] max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href={admin ? "/ru/adminpartners" : `/${current}/partners`} className="min-w-0 leading-tight">
          <span className="block truncate font-serif text-lg font-bold tracking-wide sm:text-xl">
            CHIMGAN DARBAZA<span className="hidden sm:inline"> RESORT</span>
          </span>
          <span className="block text-[11px] font-bold uppercase tracking-[0.2em] text-[var(--sun-dark)]">
            {admin ? "Админка партнёров" : label}
          </span>
        </Link>
        {b2b && (
          <nav aria-label="Разделы партнёрам" className="hidden items-center gap-1 lg:flex">
            {b2bNav(current).map((n) => (
              <Link key={n.href} href={n.href} className="rounded-full px-3 py-2 text-sm font-semibold text-[var(--ink)]/70 transition hover:bg-[var(--surface-warm)] hover:text-[var(--ink)]">
                {n.label}
              </Link>
            ))}
          </nav>
        )}
        <div className="flex shrink-0 items-center gap-3 sm:gap-4">
          <a href={`tel:${contacts.phone.replace(/\s/g, "")}`} className="hidden text-sm font-semibold text-[var(--ink)]/75 hover:text-[var(--ink)] md:block" aria-label={`Позвонить: ${contacts.phone}`}>
            {contacts.phone}
          </a>
          {b2b ? (
            <a
              href="#request"
              className="rounded-full bg-[var(--sun)] px-4 py-2.5 text-sm font-bold text-[var(--on-accent)] transition hover:bg-[var(--sun-dark)] hover:text-white sm:px-5"
            >
              <span className="sm:hidden">Заявка</span>
              <span className="hidden sm:inline">Обсудить партнёрство</span>
            </a>
          ) : (
            !admin && (
              <nav aria-label="Language" className="flex gap-1 text-xs font-bold">
                {LANGS.map((l) => (
                  <Link
                    key={l}
                    href={`/${l}/${tail}`}
                    aria-current={l === current ? "true" : undefined}
                    className={`rounded-full px-2.5 py-1.5 uppercase ${l === current ? "bg-[var(--ink)] text-white" : "text-[var(--ink)]/55 hover:text-[var(--ink)]"}`}
                  >
                    {l}
                  </Link>
                ))}
              </nav>
            )
          )}
        </div>
      </div>
    </header>
  );
}
