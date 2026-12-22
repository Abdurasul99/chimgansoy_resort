"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { isPartnersHost } from "@/lib/partners-host";
import { PARTNER_CONTACTS as C } from "@/content/partners-offer";

/**
 * Партнёрский раздел живёт без гостевой обвязки.
 *
 * Владелец, 11.11.2026: «сегмент B2B никак не пересекается с B2C». На
 * /partners, /partners/o/<ключ> и /adminpartners нет гостевой шапки с
 * «Забронировать», подвала с формой отдыха и ИИ-консьержа — вместо них своя
 * шапка. С 19.11.2026 (макет Codex): тёмная шапка и подвал с цветным логотипом,
 * контакты команды партнёрств (не гостевой номер). Обёртки — клиентские: путь
 * известен только здесь.
 */
const PARTNERS_PATH = /^\/(ru|uz|en)\/(partners|adminpartners)(\/|$)/;

export function isPartnersPath(pathname: string, shortRoutes = false): boolean {
  return PARTNERS_PATH.test(pathname) || (shortRoutes && /^\/ru(?:\/detail)?\/?$/.test(pathname));
}

/**
 * Адрес partners.… узнаём в браузере, а не через headers() в layout: чтение
 * заголовков там переводило весь гостевой сайт со статики на сборку страницы
 * при каждом запросе. На сервере nginx уже подставил полный путь /ru/partners,
 * поэтому раздел узнаётся и без имени хоста, и разметка совпадает.
 */
function onPartnersHost(): boolean {
  return typeof window !== "undefined" && isPartnersHost(window.location.hostname);
}

const noop = () => () => {};

/** Короткие ссылки — сразу после гидратации: на сервере имя хоста неизвестно. */
function useShortRoutes(): boolean {
  return useSyncExternalStore(noop, onPartnersHost, () => false);
}

export function HideOnPartners({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (isPartnersPath(pathname, onPartnersHost())) return null;
  return <>{children}</>;
}

const LANGS = ["ru", "uz", "en"] as const;
const DARK = "#1f2a33";

/** Навигация партнёрского раздела — одна и та же в шапке и подвале. */
function b2bNav(locale: string, shortRoutes: boolean) {
  const l = shortRoutes && locale === "ru" ? "/ru/" : `/${locale}/partners`;
  const detail = shortRoutes && locale === "ru" ? "/ru/detail" : `${l}/detail`;
  return [
    { href: `/${locale}/partners/project`, label: "О проекте" },
    { href: l, label: "Главная" },
    { href: `${detail}#map`, label: "Зоны размещения" },
    { href: `${detail}#formats`, label: "Форматы и цены" },
    { href: `/${locale}/partners/events`, label: "Мероприятия" },
  ];
}

function NavItem({ href, className, children }: { href: string; className: string; children: string }) {
  if (href.startsWith("#")) return <a href={href} className={className}>{children}</a>;
  return <Link href={href} className={className}>{children}</Link>;
}

function parts(pathname: string) {
  const [, current = "ru", ...rest] = pathname.split("/");
  return { current, rest, admin: rest[0] === "adminpartners", offerPage: rest[1] === "o" };
}

function Logo({ href, className = "" }: { href: string; className?: string }) {
  return (
    <Link href={href} aria-label="CHIMGAN DARBAZA — партнёрам, в начало" className={`block shrink-0 ${className}`}>
      <Image src="/images/partners/logo.webp" alt="CHIMGAN DARBAZA" width={360} height={224} className="h-11 w-auto sm:h-12" priority />
    </Link>
  );
}

export function PartnersHeader() {
  const pathname = usePathname();
  const shortRoutes = useShortRoutes();
  if (!isPartnersPath(pathname, onPartnersHost())) return null;
  const { current, rest, admin, offerPage } = parts(pathname);

  if (admin) {
    return (
      <header className="sticky top-0 z-50 border-b border-[var(--line)] bg-[var(--glass-bg-strong)] text-[var(--ink)] backdrop-blur print:hidden">
        <div className="mx-auto flex h-[4.5rem] max-w-6xl items-center px-4 sm:px-6">
          <Link href="/ru/adminpartners" className="leading-tight">
            <span className="block font-serif text-lg font-bold">CHIMGAN DARBAZA</span>
            <span className="block text-[11px] font-bold uppercase tracking-[0.2em] text-[var(--sun-dark)]">Админка партнёров</span>
          </Link>
        </div>
      </header>
    );
  }

  return (
    <header className="relative z-50 text-white md:sticky md:top-0 print:hidden" style={{ background: DARK }}>
      <div className="mx-auto flex h-[4.5rem] max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Logo href={shortRoutes && current === "ru" ? "/ru/" : `/${current}/partners`} />
        {!offerPage && (
          <nav aria-label="Разделы для партнёров" className="hidden items-center lg:gap-1 md:flex">
            {b2bNav(current, shortRoutes).map((n) => (
              <NavItem key={n.href} href={n.href} className="whitespace-nowrap rounded-full px-1.5 py-2 text-xs font-semibold lg:px-3 lg:text-sm text-white/75 transition hover:bg-white/10 hover:text-white">{n.label}</NavItem>
            ))}
          </nav>
        )}
        <div className="flex shrink-0 items-center gap-3">
          {offerPage ? (
            <nav aria-label="Language" className="flex gap-1 text-xs font-bold">
              {LANGS.map((l) => (
                <Link
                  key={l}
                  href={`/${l}/${rest.join("/")}`}
                  aria-current={l === current ? "true" : undefined}
                  className={`rounded-full px-2.5 py-1.5 uppercase ${l === current ? "bg-white text-[#1f2a33]" : "text-white/60 hover:text-white"}`}
                >
                  {l}
                </Link>
              ))}
            </nav>
          ) : (
            <NavItem href={rest[1] === "instagram" ? (shortRoutes ? "/ru/detail#contacts" : `/${current}/partners/detail#contacts`) : "#contacts"} className="rounded-full bg-[var(--sun)] px-4 py-2.5 text-sm font-bold text-[var(--on-accent)] transition hover:bg-[var(--sun-dark)] hover:text-white sm:px-5">
              Связаться
            </NavItem>
          )}
        </div>
      </div>
      {/* Навигация на телефоне — вторая строка, чтобы ничего не пряталось. */}
      {!offerPage && (
        <nav aria-label="Разделы для партнёров" className="flex flex-wrap justify-center gap-1 border-t border-white/10 px-2 py-1.5 md:hidden">
          {b2bNav(current, shortRoutes).map((n) => (
            <NavItem key={n.href} href={n.href} className="whitespace-nowrap rounded-full px-1.5 py-1.5 text-xs sm:text-sm font-semibold text-white/80">{n.label}</NavItem>
          ))}
        </nav>
      )}
    </header>
  );
}

export function PartnersFooter() {
  const pathname = usePathname();
  const shortRoutes = useShortRoutes();
  if (!isPartnersPath(pathname, onPartnersHost())) return null;
  const { current, admin, offerPage } = parts(pathname);
  if (admin) return null;
  const linkCls = "text-white/75 transition hover:text-[var(--sun)]";
  const contactsHref = offerPage ? `/${current}/partners#contacts` : "#contacts";

  return (
    <footer className="text-white print:hidden" style={{ background: DARK }}>
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-4 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          <Logo href={shortRoutes && current === "ru" ? "/ru/" : `/${current}/partners`} />
          <p className="mt-4 max-w-xs text-sm leading-6 text-white/65">Горный курорт на высоте 1700 м в Чимгане. 13 локаций для брендов круглый год.</p>
          <a href={contactsHref} className="mt-5 inline-flex rounded-full bg-[var(--sun)] px-5 py-2.5 text-sm font-bold text-[var(--on-accent)] transition hover:bg-[var(--sun-dark)] hover:text-white">
            Обсудить размещение →
          </a>
        </div>

        <nav aria-label="Разделы в подвале">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-white/45">Разделы</p>
          <ul className="mt-4 space-y-2.5 text-sm">
            {b2bNav(current, shortRoutes).map((n) => (
              <li key={n.href}>
                <NavItem href={n.href} className={linkCls}>
                  {n.label}
                </NavItem>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-white/45">Контакты</p>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <a href={C.tel} className="text-base font-bold text-white hover:text-[var(--sun)]">
                {C.phoneLabel}
              </a>
            </li>
            <li>
              <a href={`mailto:${C.email}`} className={linkCls}>
                {C.email}
              </a>
            </li>
            <li className="flex flex-wrap gap-x-4 gap-y-1 pt-1">
              <a href={C.telegram} target="_blank" rel="noopener noreferrer" className={linkCls}>
                Telegram
              </a>
              <a href={C.whatsapp} target="_blank" rel="noopener noreferrer" className={linkCls}>
                WhatsApp
              </a>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-white/45">Где мы</p>
          <ul className="mt-4 space-y-2.5 text-sm text-white/75">
            <li>{C.address}</li>
            <li>{C.hours}</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-6xl px-4 py-5 text-xs text-white/45 sm:px-6">
          © {new Date().getFullYear()} CHIMGAN DARBAZA · Материалы для партнёров. Ставки без НДС, монтажа и печати.
        </p>
      </div>
    </footer>
  );
}
