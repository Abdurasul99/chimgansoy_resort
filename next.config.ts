import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Enable HTTP response compression at the Node layer (nginx also gzips, but
  // this catches cases where the upstream isn't proxied through nginx).
  compress: true,

  // Trim observable surface area: drop "X-Powered-By: Next.js" header (saves
  // ~30 bytes per response + closes a fingerprinting vector).
  poweredByHeader: false,

  experimental: {
    // Фото блюд и шапки ресторана загружаются через server action. Лимит по
    // умолчанию — 1 МБ, а снимок с телефона больше; браузер панели сначала
    // уменьшает фото сам, этот запас — на случай, когда уменьшить не вышло.
    serverActions: { bodySizeLimit: "12mb" },
  },

  images: {
    // Modern formats — browsers that don't support AVIF fall back to WebP, then JPEG.
    // Cuts hero/room photo bytes by 30-50% vs the source JPEGs.
    formats: ["image/avif", "image/webp"],
    // 60 — качество сайта (src/lib/images.ts). 75 остаётся для страниц, которые
    // браузер гостя взял из кэша: в них прежние адреса картинок.
    qualities: [60, 75],
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
  },

  // Ресторан — одна страница: меню и фото. Отдельное «Меню» (до 28.09.2026),
  // оформление заказа, бронь стола и статус заказа (до 12.10.2026) больше не
  // существуют; старые ссылки (QR, сторис, закладки) ведут на неё. Временный
  // редирект: постоянный браузер запомнил бы навсегда, и вернуть страницу было
  // бы нельзя.
  async redirects() {
    const restaurant = ["menu", "checkout", "tables", "order/:token*"].map((page) => ({
      source: `/:locale(ru|uz|en)/restaurant/${page}`,
      destination: "/:locale/restaurant",
      permanent: false,
    }));
    // Партнёрский раздел: владелец разослал адреса с опечатками и под другими
    // именами (11.11.2026) — /parters, /cabinetpartners. Они ведут на
    // /partners (адрес без языка язык получает в proxy.ts, как любой другой).
    // /adminparters — его же опечатка в адресе админки партнёров, она живёт на
    // этом домене (владелец: «реализуй его на chimgandarbaza»).
    const partners = ["parters", "partner", "cabinetpartners"].map((alias) => ({
      source: `/:locale(ru|uz|en)/${alias}`,
      destination: "/:locale/partners",
      permanent: false,
    }));
    const partnersAdmin = {
      source: "/:locale(ru|uz|en)/adminparters",
      destination: "/:locale/adminpartners",
      permanent: false,
    };
    // Зимний экран /novyi-god (27.11–02.12.2026) снят по просьбе владельца:
    // после редизайна «Ночь в горах» он ничем не отличался от сайта. Старые
    // ссылки ведут на главную.
    const winterScreen = { source: "/:locale(ru|uz|en)/novyi-god", destination: "/:locale", permanent: false };
    return [...restaurant, ...partners, partnersAdmin, winterScreen];
  },

  // Long-lived browser cache for hashed static assets — they're content-addressed
  // so safe to cache for a year. Public images get a week; HTML pages stay
  // revalidate-on-request (default Next.js behavior). Nginx still has the final
  // say in front of us, this is the default fallback.
  async headers() {
    // Security headers applied site-wide via the catch-all `(.*)`. These follow
    // OWASP "Secure Headers" 2024 recommendations + Vercel's already-set HSTS.
    const SECURITY_HEADERS = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      {
        key: "Strict-Transport-Security",
        value: "max-age=63072000; includeSubDomains; preload",
      },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      {
        key: "Permissions-Policy",
        // Lock down browser features we don't use. Camera/microphone/geolocation
        // are explicitly denied; opens up only what the site actually needs.
        value:
          "camera=(), microphone=(), geolocation=(), payment=(), usb=(), magnetometer=(), gyroscope=(), accelerometer=()",
      },
      { key: "X-DNS-Prefetch-Control", value: "on" },
    ];

    return [
      {
        // Apply security headers to every route. Cache-Control overrides below
        // are layered on top via more-specific source patterns.
        source: "/(.*)",
        headers: SECURITY_HEADERS,
      },
      {
        source: "/_next/static/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        // Шрифты сайта (src/app/fonts.css). Имя файла не меняется — новые
        // файлы кладутся в новую папку (/fonts/v2/), поэтому immutable.
        source: "/fonts/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/images/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }],
      },
      {
        source: "/icon.svg",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400" }],
      },
      {
        // Партнёрский раздел — только по прямой ссылке. Заголовок, а не только
        // <meta>: его видят и поисковики, и превью мессенджеров, даже если
        // разметку они не разбирают.
        source: "/:locale(ru|uz|en)/partners/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        source: "/:locale(ru|uz|en)/partners",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        // Админка партнёров: форма пароля на публичном домене не должна
        // попадать в поиск. Персональные страницы ещё и не кэшируются чужими
        // прокси — там цены конкретной компании.
        source: "/:locale(ru|uz|en)/adminpartners/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "private, no-store" },
        ],
      },
      {
        source: "/:locale(ru|uz|en)/adminpartners",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "private, no-store" },
        ],
      },
      {
        source: "/:locale(ru|uz|en)/partners/o/:key",
        headers: [{ key: "Cache-Control", value: "private, no-store" }],
      },
    ];
  },
};

export default nextConfig;
