import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Script from "next/script";
import "../globals.css";
import "../fonts.css";
import "@/components/scenes/base.css";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ScrollObserver } from "@/components/ui/ScrollObserver";
import { SmoothScroll } from "@/components/ui/SmoothScroll";
import { FaqPanel } from "@/components/ui/FaqPanel";
import { AnalyticsEvents } from "@/components/ui/AnalyticsEvents";
import { LogoIntro } from "@/components/ui/LogoIntro";
import { SeasonSnow } from "@/components/motion/SeasonSnow";
import { YandexMetrica } from "@/components/ui/YandexMetrica";
import { HideOnBron } from "@/components/ui/HideOnBron";
import { HideOnPartners, PartnersHeader } from "@/components/layout/PartnersChrome";
import { restaurantListed } from "@/lib/restaurant/live";
import { restaurantCopy } from "@/content/restaurant";
import { poolClosure } from "@/content/pool-closure";
import { imageRetryScript } from "@/lib/image-retry";
import { lazyBackgroundsScript } from "@/lib/lazy-backgrounds";
import { winterPaletteScript } from "@/lib/winter-palette";
import { newYearScript } from "@/lib/new-year-greeting";
import { dictionaries } from "@/content/translations";
import { isLocale, locales, type Locale } from "@/i18n/config";
import { localizedUrl, originForLocale } from "@/i18n/domains";
import { SANS_CLASS, SANS_PRELOAD, SERIF_CLASS, SERIF_PRELOAD, preloadFonts } from "@/lib/site-fonts";

/*
 * Manrope (текст) и Cormorant 600/700 с настоящим курсивом (золотое слово
 * героя, редакционные акценты) — с нашего сервера, см. src/app/fonts.css:
 * next/font/google 14.12.2026 перестал собираться на сервере.
 */

/**
 * GA4 measurement id.
 *
 * Env-first with the current property as the fallback, so it behaves like the
 * Metrica counter: swapping properties is one variable in Vercel rather than a
 * code change, and the site still reports if the variable is ever cleared by
 * accident. The format is checked because the value is interpolated straight
 * into a <script> — an id is `G-` plus uppercase alphanumerics, nothing else.
 *
 * Значение берётся ТОЛЬКО из потока данных в интерфейсе GA, кнопкой
 * «копировать». До 23.08.2026 здесь и в Vercel стояло G-9P44JZ0828 — с цифрой
 * 8 на конце вместо буквы B. Сайт исправно слал события в несуществующий
 * ресурс, GA три недели показывал «данные не получены», и ни одна из двух
 * систем не могла об этом сказать: для gtag любой синтаксически верный id
 * выглядит рабочим. Один символ, переписанный глазами.
 */
const GA4_RAW = process.env.NEXT_PUBLIC_GA4_ID?.trim() || "G-9P44JZ082B";
const GA4_ID = /^G-[A-Z0-9]{6,15}$/.test(GA4_RAW) ? GA4_RAW : "";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

type LayoutProps = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: LayoutProps): Promise<Metadata> {
  const { locale } = await params;

  if (!isLocale(locale)) {
    return {};
  }

  const siteUrl = originForLocale(locale);

  return {
    title: {
      default: "CHIMGAN DARBAZA",
      template: "%s | CHIMGAN DARBAZA",
    },
    description: dictionaries[locale].brandLine,
    applicationName: "CHIMGAN DARBAZA",
    metadataBase: new URL(siteUrl),
    robots: { index: true, follow: true },
    openGraph: {
      siteName: "CHIMGAN DARBAZA",
      type: "website",
      locale: locale === "uz" ? "uz_UZ" : locale === "en" ? "en_US" : "ru_RU",
    },
  };
}

export default async function LocaleLayout({ children, params }: LayoutProps) {
  const { locale } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  // Те же шесть файлов, что предзагружал next/font: latin и cyrillic.
  preloadFonts([...SANS_PRELOAD, ...SERIF_PRELOAD]);

  // Ресторан в меню сайта — только когда владелец открыл раздел. Чтение из
  // кэша с тегом: переключатель в панели сбрасывает его сразу.
  const listed = await restaurantListed();

  const schemaJson = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "LodgingBusiness",
    // Один и тот же курорт на всех страницах и языках — на него ссылаются домики.
    "@id": `${originForLocale(locale)}/#resort`,
    name: "CHIMGAN DARBAZA Resort",
    url: localizedUrl(locale, "/"),
    telephone: "+998701760011",
    sameAs: [
      "https://www.instagram.com/chimgandarbaza/",
      "https://t.me/chimgandarbaza",
      "https://wa.me/998701760011",
    ],
    // These must be live URLs — the previous single entry pointed at
    // /images/resort/hero.jpg, which 404s, so the richest signal Google had
    // about this place resolved to nothing. Three real photos instead.
    image: [
      // hero-lawn.jpg has a tower crane in the sky — a poor first impression to
      // hand Google and the social-share preview. The cropped banner and the
      // finished interiors carry no construction artefacts.
      `${originForLocale(locale)}/images/resort/hero/hero-aframe-interior.jpg`,
      `${originForLocale(locale)}/images/resort/rooms/chalet-lounge.jpg`,
      `${originForLocale(locale)}/images/resort/rooms/aframe-room.jpg`,
    ],
    address: {
      "@type": "PostalAddress",
      addressCountry: "UZ",
      addressRegion: "Tashkent",
      addressLocality: "Chimgan",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: 41.518880,
      longitude: 69.990573,
    },
    priceRange: "$$",
    // Facts mirror src/lib/venue-facts.ts, which is also what the AI concierge
    // is briefed from — one story for crawlers and for guests.
    numberOfRooms: 20,
    checkinTime: "15:00",
    checkoutTime: "12:00",
    amenityFeature: [
      ...(poolClosure.closed ? [] : [{ "@type": "LocationFeatureSpecification", name: "Swimming pool", value: true }]),
      { "@type": "LocationFeatureSpecification", name: "Free WiFi", value: true },
      { "@type": "LocationFeatureSpecification", name: "Air conditioning", value: true },
      { "@type": "LocationFeatureSpecification", name: "Free parking", value: true },
      { "@type": "LocationFeatureSpecification", name: "Restaurant", value: true },
      { "@type": "LocationFeatureSpecification", name: "BBQ facilities", value: true },
      { "@type": "LocationFeatureSpecification", name: "Children's playground", value: true },
      { "@type": "LocationFeatureSpecification", name: "Mountain view", value: true },
    ],
  });

  return (
    <html
      lang={locale}
      // site-night — палитра «Ночь в горах» (globals.css); на партнёрских
      // страницах её снимает скрипт из src/lib/winter-palette.ts.
      className={`${SANS_CLASS} ${SERIF_CLASS} site-night`}
      // The pre-hydration intro-gate script sets data-intro on <html> before
      // React hydrates. Without this, React 19 sees an attribute mismatch on
      // <html> and re-renders the whole tree on the client — which swaps out the
      // DOM nodes the scroll-reveal observer is watching, leaving sections stuck
      // at opacity:0 (blank). suppressHydrationWarning makes React accept it.
      suppressHydrationWarning
    >
      <head>
        {/* Pre-hydration intro gate: hides the page shell on home paths BEFORE
            React loads so the logo intro is always the first thing seen.
            Plain inline <script> (not next/script) — must run synchronously
            during HTML parsing, before first paint. The 4s failsafe unhides
            the site if the JS bundle ever fails to load.
            Once per browser session (27.11.2026): the gate holds the home page
            blank until the JS bundle arrives and then for 3.2 s of intro, so a
            reload or a second visit from the same tab read as "the site is
            slow". The first visit of a session still gets the intro. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var d=document.documentElement;var p=location.pathname.replace(/\\/+$/,"")||"/";var h=/^\\/(ru|uz|en)$/.test(p);var rm=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;var seen=false;try{seen=sessionStorage.getItem("cd-intro-seen")==="1";if(h&&!rm&&!seen)sessionStorage.setItem("cd-intro-seen","1")}catch(e){}if(h&&!rm&&!seen){d.setAttribute("data-intro","pending");setTimeout(function(){if(d.getAttribute("data-intro")==="pending"){d.removeAttribute("data-intro")}},4000);setTimeout(function(){if(d.getAttribute("data-intro")){d.removeAttribute("data-intro")}},6000)}}catch(e){}})();`,
          }}
        />
        {/* Фоновые фото — только рядом с экраном: src/lib/lazy-backgrounds.ts.
            Здесь, в <head>, чтобы правило «фон выключен» стояло до первой
            отрисовки — иначе браузер успеет запросить все кадры страницы. */}
        <script dangerouslySetInnerHTML={{ __html: lazyBackgroundsScript }} />
        {/* Сеть моргнула — фото пробуем загрузить ещё раз: src/lib/image-retry.ts. */}
        <script dangerouslySetInnerHTML={{ __html: imageRetryScript }} />
        {/* Зимняя палитра (снег вместо бежевого) с 1.12 по 10.01 — src/lib/winter-palette.ts.
            До первой отрисовки, иначе мелькнёт кремовый фон. */}
        <script dangerouslySetInnerHTML={{ __html: winterPaletteScript }} />
        {/* Новогодний первый экран — тоже до первой отрисовки. */}
        <script dangerouslySetInnerHTML={{ __html: newYearScript }} />
        {/* Resource hints — establish connections to external domains early */}
        <link rel="preconnect" href="https://www.googletagmanager.com" crossOrigin="" />
        <link rel="dns-prefetch" href="https://cbu.uz" />
        <link rel="dns-prefetch" href="https://maps.googleapis.com" />

        {/* ── Exely Booking Engine — head loader (hotel 514200). Loads the
            Exely integration and auto-embeds the search form into
            #be-search-form and the booking engine into #be-booking-form.
            The context lang is set per locale (ru/uz/en match Exely's codes). */}
        <meta name="google-site-verification" content="8dVDfmmZ_xQLLonKp7OAXJL5jV_SWm_pdwZciODsKRk" />
        {/* Yandex.Webmaster — the Search Console equivalent for Yandex, which
            is where a large share of Uzbek search traffic comes from. Absent
            until NEXT_PUBLIC_YANDEX_VERIFICATION is set, so it never ships an
            empty tag. Value is the content="..." string Yandex shows under
            "Meta tag" when adding the site. */}
        {process.env.NEXT_PUBLIC_YANDEX_VERIFICATION && (
          <meta
            name="yandex-verification"
            content={process.env.NEXT_PUBLIC_YANDEX_VERIFICATION}
          />
        )}
        <link rel="dns-prefetch" href="https://ibe.hopenapi.com" />
        <link rel="dns-prefetch" href="https://uz-ibe.hopenapi.com" />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){var p=location.pathname;if(p.charAt(p.length-1)==="/")p=p.slice(0,-1);if(p.slice(-5)!=="/bron")return;!function(e,n){var t="bookingengine",o="integration",i=e[t]=e[t]||{},a=i[o]=i[o]||{},r="__cq",c="__loader",d="getElementsByTagName";if(n=n||[],a[r]=a[r]?a[r].concat(n):n,!a[c]){a[c]=!0;var l=e.document,g=l[d]("head")[0]||l[d]("body")[0];!function n(i){if(0!==i.length){var a=l.createElement("script");a.type="text/javascript",a.async=!0,a.src="https://"+i[0]+"/integration/loader.js",a.onerror=a.onload=function(n,i){return function(){e[t]&&e[t][o]&&e[t][o].loaded||(g.removeChild(n),i())}}(a,(function(){n(i.slice(1,i.length))})),g.appendChild(a)}}(["uz-ibe.hopenapi.com","ibe.hopenapi.com","ibe.behopenapi.com"])}}(window,[["setContext","BE-INT-chimgandarbaza-uz_2026-06-24","${locale}"],["embed","booking-form",{container:"be-booking-form"}]]);})();`,
          }}
        />

        {/* Обычный <script>, не next/script: тот вставлял разметку только после
            гидратации, и в HTML от сервера LodgingBusiness не было — боты без
            JavaScript (Яндекс и др.) не видели название, адрес и координаты
            курорта (найдено 17.11.2026). «<» экранирован — текст не закроет тег. */}
        <script
          id="schema-org"
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: schemaJson.replace(/</g, "\\u003c") }}
        />
      </head>
      <body suppressHydrationWarning>
        <a href="#main" className="skip-link">
          {locale === "uz" ? "Asosiy qismga ötiş" : locale === "en" ? "Skip to content" : "К содержимому"}
        </a>
        {/* Reading-progress rail — pure CSS off --scroll-progress, so it costs
            one composited scaleX per frame and works with or without Lenis. */}
        <div className="scroll-progress" aria-hidden="true" />
        {/* Снег по всему сайту в зимний сезон («Ночь в горах», 02.12.2026). */}
        <SeasonSnow />
        {/* Tick rail on the right edge — same --scroll-progress, no extra JS.
            Hidden on /bron so nothing floats over the Exely booking cart. */}
        <HideOnBron>
          <HideOnPartners>
          <div className="scroll-ticks" aria-hidden="true">
            {Array.from({ length: 22 }, (_, i) => (
              <span
                key={i}
                className={`scroll-ticks__tick${i % 5 === 0 ? " scroll-ticks__tick--major" : ""}`}
              />
            ))}
            <span className="scroll-ticks__cursor" />
          </div>
          </HideOnPartners>
        </HideOnBron>
        {/* Партнёрский раздел (B2B) — без гостевой шапки, подвала и консьержа,
            со своей шапкой: components/layout/PartnersChrome.tsx. */}
        <HideOnPartners>
          <Header
            locale={locale as Locale}
            restaurant={
              listed
                ? { href: "/restaurant", label: { ru: restaurantCopy.ru.navLabel, uz: restaurantCopy.uz.navLabel, en: restaurantCopy.en.navLabel } }
                : null
            }
          />
        </HideOnPartners>
        <PartnersHeader />
        <main id="main">{children}</main>
        {/* Footer + FAQ widget hidden on /bron (Exely: no distractions on the
            booking page; the floating widget also overlaps the cart on mobile). */}
        <HideOnBron>
          <HideOnPartners>
            <Footer locale={locale as Locale} />
          </HideOnPartners>
        </HideOnBron>
        <SmoothScroll />
        <ScrollObserver />
        <HideOnBron>
          <HideOnPartners>
            <FaqPanel key={locale} locale={locale} />
          </HideOnPartners>
        </HideOnBron>
        <AnalyticsEvents />
        <LogoIntro locale={locale as Locale} />
        {/* GA4 — afterInteractive, not lazyOnload.
            lazyOnload waits for window.load, which on a page this photo-heavy
            lands seconds in; every visitor who bounced before that was simply
            never counted, and bounce-heavy traffic is exactly what you need to
            see. afterInteractive still runs after hydration, so it costs no
            LCP — gtag.js is async and off the critical path either way.

            ONE tag per page, per Google's own instruction in the setup dialog.
            The property moved on 2026-08-04 from G-S7FS7C573H to the operator's
            own — the old one was created by someone else and they had no access
            to it, which is why they could not read their own traffic. History
            stays in the old property; it is not merged and cannot be. */}
        {GA4_ID && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${GA4_ID}`}
              strategy="afterInteractive"
            />
            <Script id="ga4-init" strategy="afterInteractive">{`
              window.dataLayer=window.dataLayer||[];
              function gtag(){dataLayer.push(arguments);}
              gtag('js',new Date());
              gtag('config','${GA4_ID}',{send_page_view:true});
            `}</Script>
          </>
        )}
        {/* Yandex.Metrica — renders nothing until the counter id is set.
            Yandex is a real share of search in Uzbekistan and GA4 alone
            leaves that half of the picture dark. */}
        <YandexMetrica />
      </body>
    </html>
  );
}
