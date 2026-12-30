import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ServicesGrid } from "@/components/sections/ServicesGrid";
import { BookingDrawer } from "@/components/sections/BookingDrawer";
import { PoolRequestForm } from "@/components/sections/PoolRequestForm";
import { MediaArchive } from "@/components/sections/MediaArchive";
import { VideoReel } from "@/components/sections/VideoReel";
import { chaletVideos, glampingVideos } from "@/content/videos";
import { getRoomPrices, priceChip } from "@/lib/room-price";
import { getRoom as getLiveRoom } from "@/lib/rooms-live";
import { serviceCards } from "@/lib/service-cards";
import { BookingTermsNotice } from "@/components/sections/BookingTermsNotice";
import { StayRequestForm } from "@/components/sections/StayRequestForm";
import { getPricing } from "@/lib/pricing-live";
import type { LivePricing } from "@/lib/pricing-resolve";
import { Icon } from "@/components/ui/Icon";
import { rooms, EXELY_ROOM_TYPE, INCLUDED_LABEL, includedPerks } from "@/content/rooms";
import { RoomGallery } from "@/components/sections/RoomGallery";
import { StickyFormCta } from "@/components/ui/StickyFormCta";
import { resortImages } from "@/content/images";
import { cabinOccupancy, extraGuestPricing, lateCheckOutNote, stayRules, touristTax } from "@/content/pricing";
import { dictionaries } from "@/content/translations";
import { getLocaleParam, getRoom } from "@/lib/content";
import { buildMetadata } from "@/lib/metadata";
import { BreadcrumbJsonLd, RoomJsonLd } from "@/components/seo/JsonLd";
import { mainNavigation } from "@/content/navigation";
import { list, text } from "@/lib/localize";
import { clock } from "@/components/ui/Clock";
import { imageStyle } from "@/lib/images";
import { localizePath } from "@/i18n/routing";
import { poolClosure } from "@/content/pool-closure";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { seasonImage } from "@/lib/winter-photos";

/**
 * Revalidated every six hours because the «от …» chip is a LIVE price.
 *
 * Without this the page is fully static and the price is whatever the booking
 * engine happened to answer during the build. Exely returns an empty offer list
 * often enough — sold out, or simply slow — and when that lands on a build, every
 * room page ships «Цена при бронировании» and stays that way until somebody
 * redeploys. The operator saw exactly that on the chalet page on 2026-08-06.
 *
 * Fifteen minutes, not six hours: page revalidation reads the six-hour data
 * cache in lib/room-price.ts, so a short window costs no extra outbound
 * requests — it only decides how long a bad build stays visible. Six hours of
 * «Цена при бронировании» on a page the engine is happily quoting is too long.
 */
export const revalidate = 900;

/** 400000 -> "400 000" with a non-breaking separator, as elsewhere on the site. */
function group(n: number): string {
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0");
}

type PageProps = {
  params: Promise<{ locale: string; slug: string }>;
};

/** Та же надпись, что в карточке сбоку: ведёт к форме ниже на странице. */
const oneClickCta: Record<string, string> = {
  ru: "Забронировать в один клик",
  uz: "Bir bosişda bron qiliş",
  en: "Book in one click",
};

const poolCta: Record<string, string> = {
  ru: "Забронировать бассейн",
  uz: "Basseynni bron qiliş",
  en: "Book the pool",
};

/** rooms.ts still says "цена при бронировании" for the pool, which was true
 *  while the engine priced it. It has a fixed tariff now, so the hero chip
 *  shows the real number. */
function poolPriceChip(live: LivePricing, locale: string): string {
  const from = group(live.pool.adult.weekday);
  return (
    {
      ru: `от ${from} сум с человека`,
      uz: `kişi boşiga ${from} sömdan`,
      en: `from ${from} UZS per person`,
    }[locale] ?? `от ${from} сум`
  );
}

/**
 * The pool photo archive under the request form.
 *
 * Deliberately wider than `room.gallery`, which the page already renders lower
 * down as a two-up grid — this is the "show me the place" set a guest wants
 * right after seeing the price. It now carries the whole August-2026 pool
 * shoot: eleven photographs where there used to be four renderings.
 */
const POOL_ARCHIVE = [
  "poolPanorama",
  "poolLogoTall",
  "poolCabanasValley",
  "poolWideChalets",
  "poolStepsTall",
  "poolLoungers",
  "poolCabanasSky",
  "poolWater",
  "poolCurveTall",
  "poolCabanas",
  "poolDeckChalets",
  "galTerritoryPanorama",
] as const;

// Only built, bookable rooms get a detail page. Anything marked
// `available: false` in content/rooms.ts is skipped here and 404s in the page
// itself (roomOr404), rather than advertising something a guest cannot book.
//
// НЕ `dynamicParams = false`. С ним в Next 16 любое сохранение в панели —
// услуги, домики, новости, цены — делает revalidatePath("/", "layout"), и после
// этого /nomera/glamping, /cottage и /pool отвечали 404 (Internal:
// NoFallbackError) до перезапуска сайта: 30.09.2026 — больше двух часов после
// правки галереи, 12.10.2026 — сразу после скрытия услуги. Неизвестный адрес
// по-прежнему 404 — его отдаёт getRoom().
export function generateStaticParams() {
  return rooms.filter((room) => room.available !== false).map((room) => ({ slug: room.slug }));
}

/** Домик из rooms.ts или 404 — и для неизвестного адреса, и для выключенного домика. */
function roomOr404(slug: string) {
  const room = getRoom(slug);
  if (room.available === false) notFound();
  return room;
}

/** Заголовки для поиска: что ищут («глэмпинг Чимган»), а не одно название. Бренд допишет layout. */
const SEO_TITLE: Record<string, Record<"ru" | "uz" | "en", string>> = {
  glamping: {
    ru: "Глэмпинг A-frame в Чимгане: цены и бронь",
    uz: "Çimyonda A-frame glemping: narxlar va bron",
    en: "A-frame glamping in Chimgan: rates and booking",
  },
  cottage: {
    ru: "Шале в Чимгане: две спальни и кухня",
    uz: "Çimyonda şale: ikki yotoqxona va oşxona",
    en: "Chalet in Chimgan: two bedrooms and a kitchen",
  },
  yurt: {
    ru: "Юрта в Чимгане с террасой и видом на закат",
    uz: "Çimyonda terrasali yurta, quyoş botişi manzarasi",
    en: "Yurt in Chimgan with a terrace and sunset view",
  },
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const locale = await getLocaleParam(params);
  const room = roomOr404(slug);

  const meta = buildMetadata(
    locale,
    {
      title: SEO_TITLE[room.slug] ?? {
        ru: `${text(room.title, "ru")} CHIMGAN DARBAZA`,
        uz: `${text(room.title, "uz")} CHIMGAN DARBAZA`,
        en: `${text(room.title, "en")} at CHIMGAN DARBAZA`,
      },
      description: room.shortDescription,
    },
    `/nomera/${room.slug}`,
  );
  // Rooms are live and bookable — indexable.
  return meta;
}

export default async function RoomDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const locale = await getLocaleParam(params);
  const room = roomOr404(slug);
  const dict = dictionaries[locale];
  // The pool is booked by request form, not through the booking engine.
  const isPool = room.slug === "pool";
  /**
   * The stay rules a guest needs while they are still deciding: the hours, what
   * an extra person costs, and the two things that surprise people at the door
   * — the tourist levy and the passport check.
   *
   * Empty for the pool, which is a day ticket: it has no beds, no check-in hour
   * and no levy, so the whole block is dropped rather than shown half-blank.
   *
   * money() is not imported here; the figures are grouped inline with the same
   * non-breaking separator the rest of the site uses, so they cannot wrap as
   * "1" / "000 000" in the narrow column this sits in.
   */
  const livePricing = await getPricing();
  // Блок «связанные услуги» рисуется из того же списка, что и каталог.
  const cards = await serviceCards(locale);
  // Operator edits for this page: lists, gallery, price line.
  const live = await getLiveRoom(room.slug);
  // Resolved once: either the operator's selection or the code's gallery,
  // already turned into renderable frames by lib/rooms-live.ts.
  const galleryFrames = live?.gallery ?? [];
  const isCabin = room.slug === "glamping" || room.slug === "cottage" || room.slug === "yurt";
  const { adult, childFrom, childTo, adultFromAge, freeThroughAge, guestVisitCottage } = extraGuestPricing;
  // Base occupancy leads the list, because it is the number the rate covers —
  // the one a guest needs before they can work out whether they owe anything.
  const occ = isCabin ? cabinOccupancy[room.slug as keyof typeof cabinOccupancy] : null;
  const stayNotes: string[] = !isCabin || !occ
    ? []
    : {
        ru: [
          `Стандартное размещение — ${occ.base} гостя, максимум ${occ.max}. Места сверх стандарта — за доплату.`,
          `Заезд с ${stayRules.checkIn}, выезд до ${stayRules.checkOut}. ${lateCheckOutNote.ru} Ранний заезд — по загрузке и за доплату.`,
          // Пока бассейн закрыт (pool-closure.ts), его условий здесь нет.
          ...(poolClosure.closed ? [] : [`Бассейн: до заезда, ожидая заселения, — бесплатно при подтверждённой броне; после выезда — ${group(livePricing.pool.afterCheckOut)} сум за день. Предупредите администратора заранее.`]),
          `Дополнительное место за ночь — ${group(livePricing.extraGuest.adult)} сум за гостя от ${adultFromAge} лет и ${group(livePricing.extraGuest.child)} сум за ребёнка ${childFrom}–${childTo} лет. Дети 0–${freeThroughAge} лет — бесплатно.`,
          ...(room.slug === "cottage"
            ? [`Гостевой визит в шале (без ночёвки) — ${group(livePricing.extraGuest.guestVisitCottage)} сум.`]
            : []),
          `Туристский сбор с иностранных граждан и лиц без гражданства — ${group(livePricing.touristTax.nonResident)} сум за ночь с человека по ставке на дату заезда. Вносится при заселении, отдельно от стоимости проживания. Для граждан и резидентов Узбекистана сбор уже включён в стоимость проживания; дети до 16 лет освобождены по закону.`,
          "При заселении нужны паспорта всех проживающих.",
        ],
        uz: [
          `Standart siğim — ${occ.base} mehmon, maksimum ${occ.max}. Standartdan ortiq örinlar — qöşimça tölov evaziga.`,
          `Kiriş ${stayRules.checkIn} dan, çiqiş ${stayRules.checkOut} gaça. ${lateCheckOutNote.uz} Erta kiriş — bandlikka qarab va qöşimça tölov evaziga.`,
          ...(poolClosure.closed ? [] : [`Basseyn: kirişdan oldin, joylaşişni kutib turganda — tasdiqlangan bron bilan bepul; çiqişdan keyin — bir kun uçun ${group(livePricing.pool.afterCheckOut)} söm. Administratorni oldindan ogohlantiring.`]),
          `Bir keçaga qöşimça örin — ${adultFromAge} yoş va undan katta mehmon uçun ${group(livePricing.extraGuest.adult)} söm, ${childFrom}–${childTo} yoşdagi bola uçun ${group(livePricing.extraGuest.child)} söm. 0–${freeThroughAge} yoşdagi bolalar — bepul.`,
          ...(room.slug === "cottage"
            ? [`Şalega mehmon taşrifi (tunab qolmasdan) — ${group(livePricing.extraGuest.guestVisitCottage)} söm.`]
            : []),
          `Çet el fuqarolari va fuqaroligi bölmagan şaxslar uçun turistik yiğim — kiriş sanasidagi stavka böyiça bir keça uçun har bir kişidan ${group(livePricing.touristTax.nonResident)} söm. Joylaşiş paytida, yaşaş narxidan alohida tölanadi. Özbekiston fuqarolari va rezidentlari uçun yiğim yaşaş narxiga allaqaçon kiritilgan; 16 yoşgaça bolalar qonun böyiça ozod qilingan.`,
          "Joylaşiş paytida barça yaşovçilarning pasporti kerak böladi.",
        ],
        en: [
          `The rate covers ${occ.base} guests; the cabin holds up to ${occ.max}. Places beyond the standard are charged.`,
          `Check-in from ${stayRules.checkIn}, check-out by ${stayRules.checkOut}. ${lateCheckOutNote.en} Early check-in depends on occupancy and is charged.`,
          ...(poolClosure.closed ? [] : [`The pool: free while you wait to check in if your booking is confirmed; after check-out, ${group(livePricing.pool.afterCheckOut)} UZS for the day. Let the administrator know in advance.`]),
          `An extra place per night — ${group(livePricing.extraGuest.adult)} UZS for a guest aged ${adultFromAge} and over, ${group(livePricing.extraGuest.child)} UZS for a child aged ${childFrom}–${childTo}. Children aged 0–${freeThroughAge} stay free.`,
          ...(room.slug === "cottage"
            ? [`A guest visit to a chalet (no overnight stay) — ${group(livePricing.extraGuest.guestVisitCottage)} UZS.`]
            : []),
          `The tourist levy for foreign nationals and stateless persons is ${group(livePricing.touristTax.nonResident)} UZS per person per night at the rate in force on the arrival date. It is collected at check-in, separately from the room rate. For citizens and residents of Uzbekistan it is already included in the room rate; children under 16 are exempt by law.`,
          "Passports of every guest are required at check-in.",
        ],
      }[locale];

  // Live rate for this room, or null when the engine gave nothing.
  const livePrice = priceChip((await getRoomPrices())[room.slug], locale);
  // Each room shows its own footage; the pool has none yet.
  const roomVideos = room.slug === "cottage" ? chaletVideos : room.slug === "glamping" ? glampingVideos : [];

  /**
   * Шапка по сезону: глэмпинг и шале зимой — под снегом, как первый экран
   * главной. Галерея ниже не меняется: по ней гость выбирает домик, там только
   * съёмка. У юрты и бассейна зимнего кадра нет.
   */
  const hero =
    room.slug === "glamping"
      ? seasonImage("winterAframesPeak", room.image)
      : room.slug === "cottage"
        ? seasonImage("winterChalets", room.image)
        : resortImages[room.image];

  return (
    <>
      <BreadcrumbJsonLd
        locale={locale}
        items={[
          { name: text(mainNavigation[0].label, locale), path: "/" },
          { name: dict.pages.rooms.title, path: "/nomera" },
          { name: text(room.title, locale), path: `/nomera/${room.slug}` },
        ]}
      />
      {occ && (
        <RoomJsonLd
          locale={locale}
          name={text(room.title, locale)}
          description={text(room.shortDescription, locale)}
          path={`/nomera/${room.slug}`}
          image={resortImages[room.image].localSrc}
          occupancy={occ}
        />
      )}
      {/* ── Cinematic full-viewport hero ──────────────── */}
      {/* Shorter on the pool page: its request form sits in the next section
          and an 80vh hero pushed the form a full screen below the fold, so a
          guest opening the page saw a photo and nothing to act on. */}
      <section
        className={`relative isolate flex items-end overflow-hidden bg-[#0f1928] -mt-[4.5rem] ${
          isPool
            ? "min-h-[52vh] sm:min-h-[54vh] lg:min-h-[56vh]"
            : "min-h-[65vh] sm:min-h-[75vh] lg:min-h-[80vh]"
        }`}
        aria-label={text(room.title, locale)}
      >
        <div
          className="absolute inset-0 -z-20 scale-[1.02] bg-cover bg-center"
          style={imageStyle(hero)}
          role="img"
          aria-label={text(hero.alt, locale)}
        />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(0deg,rgba(9,16,29,0.97)_0%,rgba(9,16,29,0.55)_50%,rgba(9,16,29,0.12)_100%)]" />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(9,16,29,0.60)_0%,transparent_65%)]" />

        <div className="mx-auto w-full max-w-7xl px-4 pb-10 pt-24 sm:pb-14 sm:pt-32 sm:px-6 lg:pb-20 lg:pt-40 lg:px-8">
          <div className="motion-rise">
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-white/40">CHIMGAN DARBAZA</p>
            <p className="mt-2 text-sm font-semibold text-[var(--accent)]">{text(room.eyebrow, locale)}</p>
            <h1 className="display-lg mt-2 font-serif font-bold text-white">
              {text(room.title, locale)}
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-white/65">
              {text(room.shortDescription, locale)}
            </p>

            {/* Quick stats */}
            <div className="mt-8 flex flex-wrap gap-3">
              <span className="rounded-full border border-white/16 bg-white/8 px-4 py-2 text-sm font-semibold text-white/70 backdrop-blur-sm">
                {text(room.capacity, locale)}
              </span>
              <span className="rounded-full border border-white/16 bg-white/8 px-4 py-2 text-sm font-semibold text-white/70 backdrop-blur-sm">
                {text(room.size, locale)}
              </span>
              {/* The live "от …" rate from the booking engine, the same source
                  as the cards on the homepage. room.priceFrom ("Цена при
                  бронировании") is the fallback for an unreachable engine — a
                  guest who has opened the room page and still cannot see a
                  number is being asked to enquire about the price of a cabin,
                  which is not how anyone books a weekend. */}
              <span className="rounded-full border border-[var(--accent)]/30 bg-[var(--accent)]/12 px-4 py-2 text-sm font-semibold text-[var(--accent)] backdrop-blur-sm">
                {isPool ? poolPriceChip(livePricing, locale) : live?.priceNote ?? livePrice ?? text(room.priceFrom, locale)}
              </span>
            </div>

            {/* The pool's form sits in the next section, which is just past the
                fold on a laptop. This puts the action itself in the first
                screen and scrolls to the form. */}
            {isPool && !poolClosure.closed && (
              <a
                href="#pool-request"
                className="btn-press mt-8 inline-flex items-center gap-3 rounded-full bg-gradient-to-b from-[var(--sun)] to-[var(--sun-dark)] px-8 py-5 text-lg font-extrabold text-[var(--on-accent)] shadow-[0_14px_34px_-10px_rgba(0,0,0,0.6)] transition-all duration-300 hover:brightness-[1.04] sm:text-xl"
              >
                <svg aria-hidden className="h-6 w-6 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2 16c1.5 0 1.5 1.2 3 1.2S6.5 16 8 16s1.5 1.2 3 1.2S12.5 16 14 16s1.5 1.2 3 1.2S18.5 16 20 16M2 20c1.5 0 1.5 1.2 3 1.2S6.5 20 8 20s1.5 1.2 3 1.2S12.5 20 14 20s1.5 1.2 3 1.2S18.5 20 20 20M8 14V5a2 2 0 1 1 4 0M16 14V5a2 2 0 1 1 4 0" />
                </svg>
                {poolCta[locale]}
                <span aria-hidden className="text-2xl leading-none">↓</span>
              </a>
            )}
          </div>
        </div>
      </section>

      {/* ── Pool request form ─────────────────────────────
          Straight under the hero, full width, so it is the first thing on the
          page after the photo — and wide enough for the tariff to sit as two
          cards and the fields as a comfortable two-column grid. ── */}
      {isPool && poolClosure.closed && (
        <section id="pool-request" className="scroll-mt-24 bg-[var(--surface)] px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="mx-auto max-w-3xl rounded-3xl border border-[color:var(--line)] bg-[var(--surface-warm)] p-8 text-center sm:p-12">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--muted)]">
              {poolClosure.since}
            </p>
            <h2 className="mt-3 text-2xl font-extrabold text-[var(--ink)] sm:text-3xl">
              {text(poolClosure.title, locale)}
            </h2>
            <p className="mt-4 text-sm leading-7 text-[var(--muted)] sm:text-base">
              {text(poolClosure.text, locale)}
            </p>
            <p className="mt-3 text-sm font-semibold leading-7 text-[var(--ink)]">
              {text(poolClosure.alternative, locale)}
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <ButtonLink href={localizePath(locale, "/restaurant")} variant="primary">
                {text({ ru: "Ресторан", uz: "Restoran", en: "Restaurant" }, locale)}
              </ButtonLink>
              <ButtonLink href={localizePath(locale, "/tubing")} variant="ghost">
                {text({ ru: "Тюбинг-горка", uz: "Tyubing tepaligi", en: "Tubing hill" }, locale)}
              </ButtonLink>
            </div>
          </div>
        </section>
      )}

      {isPool && !poolClosure.closed && (
        <section id="pool-request" className="scroll-mt-24 bg-[var(--surface)] px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="mx-auto max-w-3xl">
            <PoolRequestForm locale={locale} pricing={await getPricing()} />
            {/* Under the form, not above it: a guest who has just read a price
                wants to see what they are paying for. */}
            <div className="mt-12">
              {/* Everything this page has already shown above: the hero photo,
                  the room's own gallery further down, and the picnic-zone frame
                  the services grid uses. Before this filter the pool page
                  printed five photographs twice on one scroll. */}
              <MediaArchive
                locale={locale}
                images={POOL_ARCHIVE}
                exclude={[room.image, ...room.gallery, "galTerritoryPanorama"]}
              />
            </div>
          </div>
        </section>
      )}

      {/* ── Main content + sticky booking panel ──────── */}
      <section className="px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className={`grid grid-cols-1 gap-16 lg:items-start [&>*]:min-w-0 ${isPool ? "" : "lg:grid-cols-[1fr_380px]"}`}>

            {/* Left — content */}
            <div>
              {/* Description */}
              <div className="motion-reveal">
                <p className="text-[10px] font-bold uppercase tracking-widest text-[var(--accent-ink)]">
                  {locale === "ru" ? "Об апартаментах" : locale === "uz" ? "Uyça haqida" : "About the room"}
                </p>
                <p className="mt-4 text-lg leading-8 text-[var(--muted)]">{text(room.description, locale)}</p>
              </div>

              {/* What the rate covers — same chips as the catalogue card, so a
                  guest who noticed the pool inclusion there sees it confirmed. */}
              {includedPerks(room).length > 0 && (
                <div className="mt-10 rounded-2xl border border-[color:var(--line)] bg-[var(--surface-warm)] px-5 py-4 motion-reveal" data-delay="50">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--muted)]">
                    {text(INCLUDED_LABEL, locale)}
                  </p>
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {includedPerks(room).map((perk, i) => (
                      <li
                        key={text(perk.label, locale)}
                        className={`perk-chip${perk.highlight ? " perk-chip--hero" : ""}`}
                        style={{ animationDelay: `${i * 70}ms` }}
                      >
                        {perk.highlight ? (
                          <Icon name="pool" className="h-3.5 w-3.5 shrink-0" />
                        ) : (
                          <Icon name="check" className="h-3 w-3 shrink-0 text-[var(--green)]" />
                        )}
                        {clock(text(perk.label, locale))}
                      </li>
                    ))}
                  </ul>

                  {/* The stay rules, under what the rate covers — because this
                      is the moment a guest works out whether their party fits
                      and what the night will actually cost. Everything here is
                      something that would otherwise be discovered at the door:
                      the extra place, the levy, the passports. */}
                  {stayNotes.length > 0 && (
                    <ul className="mt-4 space-y-2 border-t border-[color:var(--line)] pt-3">
                      {stayNotes.map((note) => (
                        <li key={note} className="flex gap-2.5 text-sm leading-6 text-[var(--muted)]">
                          <Icon name="check" className="mt-1.5 h-3 w-3 shrink-0 text-[var(--green)]" />
                          <span>{clock(note)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {/* Заявка — ещё не бронь. Ставится сразу после условий проживания:
                  гость дочитал, сколько будет стоить ночь, и следующее, что ему
                  нужно знать, — что домик закрепляется за ним только оплатой. */}
              <BookingTermsNotice locale={locale} className="mt-6" />

              {/* Форма заявки прямо здесь: кнопка с карточки ведёт сюда, а не в
                  движок. Якорь zayavka — на него указывает RoomCatalog. */}
              {room.slug !== "pool" && (
                <>
                  <StickyFormCta targetId="zayavka" label={oneClickCta[locale]} />
                  <div id="zayavka" className="mt-10 scroll-mt-28">
                    <StayRequestForm locale={locale} room={room.slug} maxGuests={occ?.max ?? 8} />
                  </div>
                </>
              )}

              {/* Amenities + Features */}
              <div className="mt-12 grid grid-cols-1 gap-10 sm:grid-cols-2 motion-reveal" data-delay="100">
                <div>
                  <h2 className="font-serif text-2xl font-semibold text-[var(--ink)]">{dict.detailLabels.amenities}</h2>
                  <ul className="mt-5 space-y-3">
                    {(live?.amenities(locale) ?? list(room.amenities, locale)).map((item) => (
                      <li key={item} className="flex items-center gap-3 text-sm text-[var(--muted)]">
                        <Icon name="check" className="h-4 w-4 shrink-0 text-[var(--green)]" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h2 className="font-serif text-2xl font-semibold text-[var(--ink)]">{dict.detailLabels.features}</h2>
                  <ul className="mt-5 space-y-3">
                    {(live?.features(locale) ?? list(room.features, locale)).map((item) => (
                      <li key={item} className="flex items-start gap-3 text-sm text-[var(--muted)]">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" />
                        {/* Одним элементом: clock() режет строку на части, и в
                            flex каждая становилась отдельной колонкой — текст
                            переставал переноситься и вылезал за экран. */}
                        <span className="min-w-0">{clock(item)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Gallery */}
              <div className="mt-14 motion-reveal" data-delay="150">
                <p className="mb-5 text-[10px] font-bold uppercase tracking-widest text-[var(--muted)]">
                  {locale === "ru" ? "Фотографии" : locale === "uz" ? "Fotosuratlar" : "Gallery"}
                </p>
                {/* Frames, not registry keys: the gallery may mix the studio
                    set with photographs the operator uploaded. Две колонки на
                    телефоне и открытие во весь экран — см. RoomGallery. */}
                <RoomGallery frames={galleryFrames} locale={locale} />
              </div>

              {/* The chalet walkthrough, under its photographs.
                  Same rail the tubing page uses, so it inherits the work that
                  made those load: each card plays a 400px silent preview and
                  only fetches the full clip when it is opened. */}
              {roomVideos.length > 0 && (
                <div className="mt-14 motion-reveal" data-delay="180">
                  <VideoReel locale={locale} clips={roomVideos} />
                </div>
              )}

              {/* Mobile CTA. Stays go to the Exely engine; the pool jumps to
                  its own request form further down this page. */}
              <div className="mt-10 lg:hidden">
                <a
                  href={isPool ? "#pool-request" : "#zayavka"}
                  className="btn-press flex items-center justify-center gap-2 rounded-full bg-[var(--accent)] py-5 text-lg font-bold text-[var(--on-accent)] shadow-[0_10px_30px_-8px_rgba(220,140,0,0.7)] transition-all duration-300 hover:bg-[var(--accent-strong)]"
                >
                  {isPool ? poolCta[locale] : oneClickCta[locale]}
                  <span aria-hidden>→</span>
                </a>
              </div>
            </div>

            {/* Right column — the sticky booking panel, stays only. The pool's
                form used to live here and was strangled by the 380px track:
                truncated placeholders, tariff labels wrapping onto two lines.
                It has its own full-width section above now. */}
            {!isPool && (
              <div className="hidden lg:block">
                <div className="sticky top-24">
                  <BookingDrawer
                    locale={locale}
                    roomTitle={text(room.title, locale)}
                    roomSlug={room.slug}
                    // The sticky panel is the last thing a guest reads before
                    // pressing "Забронировать", and it was the one surface still
                    // saying "Цена при бронировании" after the hero chip and the
                    // cards had learned the real rate.
                    priceFrom={live?.priceNote ?? livePrice ?? text(room.priceFrom, locale)}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </section>


      {/* ── Related services ──────────────────────────── */}
      <section className="bg-[var(--paper)] px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 motion-reveal">
            <p className="text-[10px] font-bold uppercase tracking-widest text-[var(--accent-ink)]">CHIMGAN DARBAZA</p>
            <h2 className="mt-2 font-serif text-4xl font-semibold text-[var(--ink)]">{dict.detailLabels.relatedServices}</h2>
          </div>
          <ServicesGrid
            locale={locale}
            slugs={room.relatedServices}
            items={cards}
            showFilters={false}
          />
        </div>
      </section>
    </>
  );
}
