import { primaryOrigin } from "@/i18n/domains";

export const dynamic = "force-static";

/**
 * robots.txt — маршрутом, а не robots.ts: тип Next не знает Clean-param.
 *
 * /admin — панель. Она за паролем в любом случае; запрет лишь убирает форму
 * входа из поиска.
 *
 * Clean-param понимает Яндекс (Google пропускает незнакомую строку): адреса
 * /bron?room-type=…, ?checkin=…, ?utm_… — это та же страница. 21.12.2026
 * /ru/bron?room-type=5075761 попал в поиск Яндекса отдельной страницей.
 */
export function GET() {
  const body = [
    "User-agent: *",
    "Allow: /",
    "Disallow: /admin",
    "Disallow: /admin/",
    "Clean-param: room-type&checkin&checkout&guests",
    "Clean-param: utm_source&utm_medium&utm_campaign&utm_content&utm_term&fbclid&gclid&yclid&igsh",
    "",
    `Sitemap: ${primaryOrigin}/sitemap.xml`,
    "",
  ].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
