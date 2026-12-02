"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect, useSyncExternalStore } from "react";
import { contacts } from "@/content/contacts";
import { NEW_YEAR_PATH, newYearButtonOn } from "@/content/new-year";
import { NewYearLink } from "@/components/new-year/NewYearLink";
import { mainNavigation } from "@/content/navigation";
import type { NavigationItem } from "@/content/types";
import { dictionaries } from "@/content/translations";
import { locales, type Locale } from "@/i18n/config";
import { localizePath, switchLocalePath } from "@/i18n/routing";
import { text } from "@/lib/localize";
import { lock, unlock } from "@/lib/scroll-lock";
import { onScrollFrame } from "@/lib/scroll-engine";
import { topchanClosure } from "@/content/topchan-closure";

type HeaderProps = {
  locale: Locale;
  /**
   * Ресторан в меню сайта — только когда владелец показал раздел гостям.
   * Решает сервер по настройкам; сам список пунктов живёт в navigation.ts и о
   * ресторане не знает.
   */
  restaurant?: NavigationItem | null;
  /**
   * Кнопка «Новый год» (экран /novyi-god). Решает сервер по дате; после
   * гидратации браузер сверяет дату сам — страница могла собраться раньше.
   */
  newYear?: boolean;
};

const noSubscribe = () => () => {};

/**
 * Day products are sold by request form on their own page, not through the
 * rooms engine — a topchan has no check-in date and tubing has no nights.
 *
 * The header CTA used to send every visitor to /bron regardless. A guest
 * reading about the tubing hill pressed the one gold button on the screen and
 * landed in an Exely availability search asking which cabin they wanted
 * (operator, 2026-08-06: «он бронит по системе номеров, а нужно чтобы по
 * системе тюбинга или бассейна»). On these pages the button now scrolls to the
 * form that actually sells the thing being read about.
 */
// Бассейн закрыт (pool-closure.ts) и убран из меню — подсвечивать нечего.
// Топчаны закрыты (topchan-closure.ts) — их страница без формы, якорь вёл бы в пустоту.
const DAY_PRODUCT_PATHS = (topchanClosure.closed ? ["/tubing"] : ["/topchan", "/tubing"]) as readonly ("/topchan" | "/tubing")[];

/**
 * Страницы услуг, которые продаются формой дневного продукта. С них кнопка
 * тоже ведёт в эту форму, а не в каталог домиков: с /services/picnic-zone
 * гость попадал в бронь номеров (оператор, 30.09.2026). Та же карта, что
 * DAY_BOOKING на странице услуги.
 */
const SERVICE_DAY_PRODUCT: Record<string, (typeof DAY_PRODUCT_PATHS)[number]> = {
  ...(topchanClosure.closed ? {} : { "/services/picnic-zone": "/topchan", "/services/outdoor-cooking": "/topchan" }),
  "/services/tubing": "/tubing",
};

/**
 * Своя надпись, а не общая dict.bookNow.
 *
 * Тот же ключ стоит на кнопках внутри страниц домиков и услуг, где он ведёт в
 * форму этой страницы; «в один клик» там было бы обещанием, которого кнопка не
 * даёт. В шапке она ведёт в каталог, откуда путь до формы действительно один.
 */
const HEADER_CTA: Record<string, string> = {
  ru: "Забронировать в один клик",
  uz: "Bir bosishda bron qilish",
  en: "Book in one click",
};

export function Header({ locale, restaurant = null, newYear = false }: HeaderProps) {
  const pathname = usePathname();
  // Сервер отдаёт решение на момент сборки страницы; браузер прячет кнопку,
  // если праздники уже прошли. useSyncExternalStore — без расхождения разметки
  // при гидратации: сначала серверное значение, потом своё.
  const showNewYear = useSyncExternalStore(noSubscribe, () => newYear && newYearButtonOn(), () => newYear);
  // Ресторан встаёт после «Услуг»: это тоже то, за чем приезжают на территорию.
  const nav = restaurant
    ? mainNavigation.flatMap((item) => (item.href === "/services" ? [item, restaurant] : [item]))
    : mainNavigation;
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const dict = dictionaries[locale];

  // The request form on every day-product page is anchored #request.
  const dayProduct =
    DAY_PRODUCT_PATHS.find((p) => pathname.endsWith(localizePath(locale, p))) ??
    Object.entries(SERVICE_DAY_PRODUCT).find(([p]) => pathname.endsWith(localizePath(locale, p)))?.[1];
  /**
   * На страницах домиков и услуг — к форме заявки; везде остальное — в каталог
   * домиков.
   *
   * Раньше кнопка вела на /bron, где стоял движок Exely. Движок оператор
   * попросил скрыть, и /bron превратилась в почти пустую страницу: единственная
   * золотая кнопка в шапке вела гостя в тупик. Каталог домиков — то место, где
   * гость выбирает, и откуда уходит в форму «забронировать в один клик».
   */
  const bookHref = dayProduct
    ? `${localizePath(locale, dayProduct)}#request`
    : localizePath(locale, "/nomera");
  // Якорь для плавной прокрутки нужен только там, где форма на этой же
  // странице. Каталогу домиков он ни к чему — прыгать не к чему.
  const bookReload = !dayProduct;
  const cta = { href: bookHref, label: HEADER_CTA[locale] ?? dict.bookNow, short: dict.bookNow, reload: bookReload };

  // Scrolling down past the hero tucks the bar away; any upward move brings it
  // straight back. Reads from the shared scroll loop rather than adding a second
  // scroll listener, and never hides while the mobile drawer is open.
  useEffect(() => {
    let lastY = window.scrollY;
    return onScrollFrame(({ y }) => {
      setScrolled(y > 48);
      const delta = y - lastY;
      // 6px of slack absorbs sub-pixel jitter from the inertial easing.
      if (Math.abs(delta) > 6) {
        setHidden(delta > 0 && y > 320);
        lastY = y;
      } else if (y <= 320) {
        setHidden(false);
      }
    });
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    lock();
    // Escape закрывает меню — как любое полноэкранное окно (WCAG 2.1.2).
    // До 17.11.2026 с клавиатуры и экранного диктора меню закрывалось
    // только поиском кнопки «Закрыть».
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      unlock();
    };
  }, [isOpen]);

  // Прозрачная шапка — над фото первого экрана главной и ресторана. Ресторан
  // с 24.11.2026 тёмный, в стиле его Instagram (владелец): после прокрутки
  // шапка там не белая, а тёмное стекло — белая полоса над тёмной страницей
  // резала бы её пополам. Буквы и логотип на ней светлые, как над фото.
  // Новогодний экран — ночное небо, шапка над ним такая же, как над рестораном.
  // С 02.12.2026 весь сайт — «Ночь в горах» (тёмный): шапка везде тёмное
  // стекло со светлым логотипом. Ресторан — со своим ореховым стеклом.
  const restaurantPage = /\/restaurant$/.test(pathname);
  const darkPage = true;
  const isHeroPage = pathname.split("/").length <= 2 || restaurantPage || pathname.endsWith(NEW_YEAR_PATH);
  const isHeaderOnHero = isHeroPage && !scrolled;
  const onDark = isHeaderOnHero || darkPage;
  // The burger lives in the bar, so the bar has to stay put while the drawer is
  // open. Derived rather than pushed into state via an effect.
  const isHidden = hidden && !isOpen;

  // Липкие панели страниц (лента разделов меню ресторана) встают под шапку,
  // пока она видна, и поднимаются к краю, когда шапка уехала. Атрибут
  // меняется только при переключении, а не на каждом кадре прокрутки.
  useEffect(() => {
    document.documentElement.dataset.header = isHidden ? "hidden" : "shown";
  }, [isHidden]);
  const languageOptions = [locale, ...locales.filter((item) => item !== locale)];
  // Soft text shadow for header text sitting on the hero photo — extra legibility
  // insurance on top of the scrim, on the brightest parts of the image.
  const heroShadow = isHeaderOnHero ? " [text-shadow:0_1px_6px_rgba(0,0,0,0.55)]" : "";

  return (
    <>
      <header
        className={`sticky top-0 z-50 ${isHeaderOnHero ? "bg-transparent" : restaurantPage ? "glass-nav-dark" : "glass-nav-night"}`}
        style={{
          // `translate` rather than a transform utility, so the slide is a cheap
          // composited move that can't be clobbered by Tailwind transforms.
          translate: isHidden ? "0 -100%" : "0 0",
          transition:
            "translate 420ms var(--ease-premium), background 500ms ease, box-shadow 500ms ease",
        }}
      >
        {/* Legibility scrim — a soft top-down shade behind the header so the white
            nav/lang text stays readable over bright hero photos (sky/snow).
            Only over the hero; pointer-events-none so it never blocks clicks. */}
        {isHeaderOnHero && (
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/60 via-black/30 to-transparent"
            aria-hidden="true"
          />
        )}
        <div className="relative z-10 mx-auto flex h-[4.5rem] max-w-7xl items-center justify-between gap-3 px-4 sm:gap-6 sm:px-6 lg:px-8">
          {/* Logo */}
          <Link
            href={localizePath(locale)}
            className="group min-w-0 shrink-0"
            onClick={() => setIsOpen(false)}
            prefetch={false}
          >
            {/* Два логотипа друг на друге. Над фото — белые буквы и горы:
                тёмно-серые (#323941) на тёмном кадре читались как пятно, и
                название комплекса на первом экране было почти не видно. На
                светлой стеклянной шапке после прокрутки — обычный тёмный.
                Смена — через прозрачность, без перезагрузки картинки. */}
            <div className="px-1 py-1 sm:px-2">
              <div className="relative h-[55px] w-[88px] min-[380px]:h-[62px] min-[380px]:w-[100px] lg:h-[70px] lg:w-[112px]">
                <img
                  src="/images/resort/chimgan_darbaza.svg"
                  alt="CHIMGAN DARBAZA Resort"
                  className={`logo-img absolute inset-0 block h-auto w-full transition-opacity duration-500 ${
                    onDark ? "opacity-0" : "opacity-100"
                  }`}
                />
                <img
                  src="/images/resort/chimgan_darbaza_light.svg"
                  alt=""
                  aria-hidden="true"
                  className={`logo-img logo-img-light absolute inset-0 block h-auto w-full transition-opacity duration-500 ${
                    onDark ? "opacity-100" : "opacity-0"
                  }`}
                />
              </div>
            </div>
          </Link>

          {/* Desktop nav */}
          {/* С кнопкой «Новый год» промежутки уже: шапка ограничена 1280 px, и
              с рестораном в меню даже круглая иконка переносила пункты на две
              строки (замер на живом сайте, 27.11.2026). */}
          <nav
            className={`hidden items-center lg:flex ${showNewYear ? "gap-4 xl:gap-5" : "gap-8"}`}
            aria-label="Main navigation"
          >
            {nav.map((item) => {
              const href = localizePath(locale, item.href);
              const isActive = pathname === href || (item.href !== "/" && pathname.startsWith(href));
              return (
                <Link
                  key={item.href}
                  href={href}
                  prefetch={false}
                  className={`nav-link text-[13px] font-semibold tracking-wide transition-colors duration-300 ${
                    onDark
                      ? isActive
                        ? "text-white active"
                        : "text-white/85 hover:text-white"
                      : isActive
                        ? "text-[var(--accent-ink)] active"
                        : "text-[var(--ink)] hover:text-[var(--sun)]"
                  }${heroShadow}`}
                >
                  {text(item.label, locale)}
                </Link>
              );
            })}
          </nav>

          {/* Desktop controls */}
          <div className="hidden items-center gap-2 lg:flex xl:gap-3">
            {/* Season toggle.
                Hidden between 1024 and 1279px. At exactly 1024 — iPad
                landscape — this cluster came to 390px against a 1024px
                viewport and pushed the page 18px wide, in Russian only, where
                «Забронировать» is the longest of the three labels. The toggle
                is the one decorative item here; the language switcher and the
                booking button both have to stay. */}
            {/* Новый год (27.11.2026) — на месте бывшего переключателя сезона.
                Надпись «Новый год» — от 1360 px, уже — круглая иконка: надпись
                (~120 px) в шапку 1280 px с рестораном в меню не помещается. */}
            {showNewYear && (
              <>
                <NewYearLink locale={locale} variant="pill" className="hidden min-[1360px]:inline-flex" />
                <NewYearLink locale={locale} variant="icon" className="inline-flex min-[1360px]:hidden" />
              </>
            )}

            {/* Language switcher */}
            <div className="flex items-center gap-1" aria-label="Language switcher">
              {languageOptions.map((item, i) => (
                <span key={item} className="flex items-center gap-1">
                  {i > 0 && (
                    <span className={`text-[10px] ${onDark ? "text-white/50" : "text-[var(--muted)]/40"}`}>{"\u00B7"}</span>
                  )}
                  {/* Full navigation — the Exely widget must reload in the new language */}
                  {/* min-h-11 + px: the label is 19×20 px of text, which is
                      well under the ~44 px a thumb needs. Padding grows the tap
                      target without moving the type, so RU/UZ/EN stop being a
                      three-way coin toss on a phone. */}
                  <a
                    href={switchLocalePath(pathname, item)}
                    aria-current={item === locale ? "true" : undefined}
                    className={`inline-flex min-h-11 items-center px-1.5 text-[11px] font-bold uppercase tracking-widest transition-colors duration-300 ${
                      item === locale
                        ? onDark ? "text-white" : "text-[var(--ink)]"
                        : onDark ? "text-white/75 hover:text-white" : "text-[var(--muted)] hover:text-[var(--ink)]"
                    }${heroShadow}`}
                  >
                    {item.toUpperCase()}
                  </a>
                </span>
              ))}
            </div>

            {/* На странице услуги — к её форме; иначе в каталог домиков, где
                гость выбирает домик и уходит в «забронировать в один клик». */}
            <a
              href={cta.href}
              {...(cta.reload ? {} : { "data-anchor": "request" })}
              className="btn-press btn-glow-primary inline-flex h-10 items-center justify-center rounded-full px-5 text-[13px] font-bold"
            >
              {cta.label}
            </a>
          </div>

          {/*
            Кнопка брони на телефоне.
            Была только в выпадающем меню — гость на телефоне видел логотип,
            бургер и ни одной кнопки, ради которой пришёл. Надпись короткая:
            «Забронировать в один клик» на экране в 360 точек не помещается
            рядом с логотипом, а перенос в две строки ломает высоту шапки.
          */}
          <a
            href={cta.href}
            {...(cta.reload ? {} : { "data-anchor": "request" })}
            className="btn-press ml-auto inline-flex h-10 shrink-0 items-center justify-center whitespace-nowrap rounded-full bg-[var(--sun)] px-3.5 text-[12px] font-bold text-[var(--on-accent)] shadow-[0_8px_20px_-8px_rgba(220,140,0,0.8)] min-[380px]:px-4 min-[380px]:text-[13px] lg:hidden"
          >
            {/* На телефоне — короткая подпись («Забронировать»), с планшета — полная. */}
            <span className="sm:hidden">{cta.short}</span>
            <span className="hidden sm:inline">{cta.label}</span>
          </a>

          {/* Новый год на телефоне — круглая иконка между бронью и «☰». На
              экране уже 360 px она выталкивала бы «☰» за край (см. правила
              мобильной шапки), там вход — первой строкой в меню. */}
          {showNewYear && (
            <NewYearLink locale={locale} variant="icon" className="hidden min-[360px]:inline-flex lg:hidden" />
          )}

          {/* Mobile burger */}
          <button
            type="button"
            className={`-mr-2 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors duration-300 lg:hidden ${
              onDark ? "text-white" : "text-[var(--ink)]"
            }`}
            aria-expanded={isOpen}
            aria-label={isOpen ? dict.close : dict.menu}
            onClick={() => setIsOpen((v) => !v)}
          >
            <span className="sr-only">{isOpen ? dict.close : dict.menu}</span>
            <svg
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.8}
            >
              {isOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>
        {/* Гирлянда вдоль нижнего края шапки — только в зимний сезон (CSS по
            data-season, «Ночь в горах»). На зимнем экране своя, у ресторана свой стиль. */}
        {!restaurantPage && !pathname.endsWith(NEW_YEAR_PATH) ? <span aria-hidden="true" className="header-garland" /> : null}
      </header>

      {/* Full-screen mobile overlay */}
      <div
        className={`fixed inset-0 z-40 flex flex-col bg-[var(--paper)] transition-all duration-500 lg:hidden ${
          isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        aria-hidden={!isOpen}
      >
        <div className="flex h-[4.5rem] items-center justify-between px-4 sm:px-6 border-b border-[var(--line)]">
          <div className="relative" style={{ width: "100px", height: "62px" }}>
            <img
              src="/images/resort/chimgan_darbaza.svg"
              alt="CHIMGAN DARBAZA Resort"
              className="logo-img"
              style={{ display: "block", width: "100px", height: "auto" }}
            />
          </div>
          <button
            type="button"
            className="flex h-10 w-10 items-center justify-center rounded-full text-[var(--muted)] hover:text-[var(--ink)] transition-colors"
            onClick={() => setIsOpen(false)}
            aria-label={dict.close}
          >
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <nav className="flex flex-1 flex-col justify-center px-6" aria-label="Mobile navigation">
          <ul className="space-y-1">
            {nav.map((item, i) => {
              const href = localizePath(locale, item.href);
              const isActive = pathname === href || (item.href !== "/" && pathname.startsWith(href));
              return (
                <li
                  key={item.href}
                  className={`transition-all duration-500 ${isOpen ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-4"}`}
                  style={{ transitionDelay: isOpen ? `${i * 60 + 80}ms` : "0ms" }}
                >
                  <Link
                    href={href}
                    className={`block py-3 font-serif text-4xl font-semibold leading-none tracking-tight transition-colors ${
                      isActive ? "text-[var(--sun)]" : "text-[var(--ink)] hover:text-[var(--sun)]"
                    }`}
                    onClick={() => setIsOpen(false)}
                  >
                    {text(item.label, locale)}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="px-6 pb-10 space-y-4">
          {showNewYear && (
            <NewYearLink locale={locale} variant="drawer" onNavigate={() => setIsOpen(false)} />
          )}
          <a
            href={bookHref}
            className="btn-press flex items-center justify-center rounded-full bg-[var(--sun)] py-4 text-base font-bold text-[var(--on-accent)] transition-all duration-300 hover:bg-[var(--sun-dark)]"
            onClick={() => setIsOpen(false)}
          >
            {dict.bookNow}
          </a>
          <div className="flex items-center justify-between">
            <a
              href={`tel:${contacts.phone.replaceAll(" ", "")}`}
              className="inline-flex min-h-11 items-center text-sm font-semibold text-[var(--muted)] hover:text-[var(--ink)] transition-colors"
            >
              {contacts.phone}
            </a>
            <div className="flex items-center gap-3">
              {languageOptions.map((item) => (
                <a
                  key={item}
                  href={switchLocalePath(pathname, item)}
                  aria-current={item === locale ? "true" : undefined}
                  className={`inline-flex min-h-11 min-w-11 items-center justify-center text-sm font-bold uppercase transition-colors ${
                    item === locale ? "text-[var(--ink)]" : "text-[var(--muted)] hover:text-[var(--ink)]"
                  }`}
                  onClick={() => setIsOpen(false)}
                >
                  {item.toUpperCase()}
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

