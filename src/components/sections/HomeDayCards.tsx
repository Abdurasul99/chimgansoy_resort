import type { Locale } from "@/i18n/config";
import { localizePath } from "@/i18n/routing";
import { resortImages } from "@/content/images";
import { dayProducts } from "@/content/day-products";
import { topchanPricing, tubingPricing } from "@/content/pricing";
import { dictionaries } from "@/content/translations";
import { imageStyle } from "@/lib/images";
import { text } from "@/lib/localize";
import { money } from "@/lib/tariff";
import type { LivePricing } from "@/lib/pricing-resolve";
import { getRestaurantSettings } from "@/lib/restaurant/live";
import { pickText } from "@/lib/restaurant/rules";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Icon } from "@/components/ui/Icon";
import { clock } from "@/components/ui/Clock";
import { getActivity, illustrationNote } from "@/content/activities";
import type { ActivitySlug } from "@/content/activity-slugs";
import { topchanClosure } from "@/content/topchan-closure";
import { CURRENCY as CUR, fromPrice as basePrice, minutesLabel } from "@/lib/activity-price";
import { snowSeason } from "@/lib/winter-photos";

/**
 * Ресторан, зимние активности, топчан и тюбинг — под карточками домиков.
 *
 * Оператор, 30.09.2026: «на примере бронирования шале и глэмпинг — под ним
 * 3 упрощённые плашки с call-to-action». Пикник-зона и тюбинг повторяют
 * карточку домика: фото с заголовком, пара фактов, золотая цена, плашка в
 * духе «Включено в стоимость» и две кнопки — «Подробнее» и бронь, каждая на
 * свою страницу.
 *
 * Ресторан — отдельным крупным баннером: он зарабатывает сам, а не только
 * кормит проживающих, и гость должен с первого взгляда понять, что туда
 * можно приехать просто поесть. Отсюда «Открыт для всех» на фото, в
 * подзаголовке и первой плашкой.
 *
 * Багги, «Снежок» и санки (владелец, 30.12.2026) — тройкой под рестораном:
 * фото, вся цена по времени и кнопка на форму. Скрытая в /admin/uslugi
 * активность отсюда уходит.
 *
 * Все цены и часы — из тарифов (pricing.ts / админка), в тексте их нет.
 */

type L = Record<Locale, string>;
type LL = Record<Locale, string[]>;

const COPY = {
  heading: {
    eyebrow: { ru: "Без ночёвки", uz: "Tunamasdan", en: "No overnight stay needed" } as L,
    title: { ru: "Ресторан и отдых на день", uz: "Restoran va bir kunlik dam oliş", en: "Restaurant and day visits" } as L,
  },
  restaurant: {
    badge: { ru: "Открыт для всех", uz: "Hamma uçun oçiq", en: "Open to everyone" } as L,
    eyebrow: { ru: "Ресторан · открыт для всех", uz: "Restoran · hamma uçun oçiq", en: "Restaurant · open to everyone" } as L,
    text: {
      ru: "Приезжайте просто пообедать или поужинать: ресторан открыт для всех гостей, а не только для тех, кто живёт в комплексе. Плов, шашлык и блюда на огне — с видом на горы Чимгана.",
      uz: "Şunçaki tuşlik yoki keçki ovqat uçun keling: restoran majmuada yaşovçilar uçungina emas, barça mehmonlar uçun oçiq. Palov, şaşlik va olovda pişgan taomlar — Çimyon toğlari manzarasi bilan.",
      en: "Come just for lunch or dinner: the restaurant is open to everyone, not only to guests staying with us. Plov, kebabs and dishes cooked over fire — with a view of the Chimgan mountains.",
    } as L,
    plaque: { ru: "Для всех гостей", uz: "Barça mehmonlar uçun", en: "For every guest" } as L,
    open: {
      ru: "Не только для проживающих",
      uz: "Faqat yaşovçilar uçun emas",
      en: "Not only for staying guests",
    } as L,
    facts: {
      ru: ["Плов и шашлык", "Блюда на мангале", "Вид на горы Чимгана"],
      uz: ["Palov va şaşlik", "Mangalda pişgan taomlar", "Çimyon toğlari manzarasi"],
      en: ["Plov and kebabs", "Dishes from the grill", "Chimgan mountain views"],
    } as LL,
    hours: { ru: "Ежедневно", uz: "Har kuni", en: "Daily" } as L,
    menu: { ru: "Меню и фото", uz: "Menyu va suratlar", en: "Menu and photos" } as L,
  },
  picnic: {
    eyebrow: { ru: "Отдых на день · без ночёвки", uz: "Bir kunlik dam oliş · tunamasdan", en: "A day out · no overnight stay" } as L,
    title: { ru: "Топчан в пикник-зоне", uz: "Piknik zonasidagi topçan", en: "A topchan in the picnic area" } as L,
    guests: {
      ru: `до ${topchanPricing.capacity} гостей на топчан`,
      uz: `topçanga ${topchanPricing.capacity} kişigaça`,
      en: `up to ${topchanPricing.capacity} guests per topchan`,
    } as L,
    plaque: { ru: "Что есть на месте", uz: "Joyida nimalar bor", en: "On site" } as L,
    facts: {
      ru: ["Топчан с курпачами", "Мангал и казан в аренду", "Дрова и уголь на месте", "Можно со своими продуктами", "Блюда из ресторана"],
      uz: ["Kurpaçali topçan", "Mangal va qozon ijaraga", "Ötin va kömir joyida", "Öz mahsulotlaringiz bilan keliş mumkin", "Restoran taomlari"],
      en: ["Topchan with kurpacha cushions", "Mangal and kazan to rent", "Firewood and charcoal on site", "Bring your own food", "Dishes from the restaurant"],
    } as LL,
    book: { ru: "Забронировать топчан", uz: "Topçan bron qiliş", en: "Book a topchan" } as L,
  },
  tubing: {
    eyebrow: { ru: "Активности · круглый год", uz: "Faol dam oliş · yil davomida", en: "Activities · all year" } as L,
    title: { ru: "Тюбинг-горка", uz: "Tyubing tepaligi", en: "Tubing hill" } as L,
    plaque: { ru: "Главное", uz: "Asosiysi", en: "Key facts" } as L,
    // Проживающим — один спуск на гостя (оператор, 17.08.2026): то же, что
    // «Тюбинг: спуск каждому гостю» в плашке домиков.
    guests: { ru: "Гостям домиков — спуск бесплатно", uz: "Uyça mehmonlariga bir marta uçiş bepul", en: "Cabin guests ride once free" } as L,
    facts: {
      ru: ["Трасса 160 м", "Автоматический подъём", "Подсветка вечером", "Ватрушка выдаётся на месте", "Спуск парами, детям — с 5 лет и от 110 см"],
      uz: ["160 m trassa", "Avtomatik kötargiç", "Keçqurun yoritiladi", "Tyubing joyida beriladi", "Juft bölib uçiladi, bolalar — 5 yoşdan va 110 sm dan"],
      en: ["160 m track", "Powered lift", "Lit in the evening", "Tube provided on site", "Rides in pairs, children from age 5 and 110 cm"],
    } as LL,
    book: { ru: "Купить билет", uz: "Çipta sotib oliş", en: "Buy a ticket" } as L,
  },
  activities: {
    title: { ru: "Активности на снегу", uz: "Qordagi faol dam oliş", en: "Snow activities" } as L,
    text: {
      ru: "Одна цена всю неделю. Перед катанием оператор проводит инструктаж.",
      uz: "Butun hafta bir xil narx. Sayrdan oldin operator yöriqnoma beradi.",
      en: "One price all week. The operator briefs you before every ride.",
    } as L,
    all: { ru: "Весь прайс и правила", uz: "Barça narxlar va qoidalar", en: "All prices and rules" } as L,
    book: { ru: "Оставить заявку", uz: "Ariza qoldiriş", en: "Send a request" } as L,
  },
  daily: { ru: "Ежедневно", uz: "Har kuni", en: "Daily" } as L,
};

/** Крупный план каждой активности — ключи прямо здесь, их читает scripts/check-home-photos.js. */
const ACTIVITY_PHOTO = {
  buggy: resortImages.winterBuggyCard,
  snezhok: resortImages.winterSnezhokCard,
  sanki: resortImages.winterSankiCard,
};

/** «от 300 000 сум / топчан» — как в карточках домиков. */
const fromPrice = (amount: number, locale: Locale, unit?: L): string =>
  `${basePrice(amount, locale)}${unit ? ` / ${unit[locale]}` : ""}`;

export async function HomeDayCards({
  locale,
  pricing,
  activities,
}: {
  locale: Locale;
  pricing: LivePricing;
  /** Активности, показанные гостям. */
  activities: readonly ActivitySlug[];
}) {
  const snow = snowSeason();
  const dict = dictionaries[locale];
  const settings = await getRestaurantSettings();
  const name = pickText(settings.name, locale);
  const topchan = dayProducts.find((p) => p.slug === "topchan");
  const tubing = dayProducts.find((p) => p.slug === "tubing");
  const r = COPY.restaurant;

  // Плашки ресторана — только правда о нём сейчас: часы — если заданы в
  // настройках. Заказов и брони стола на сайте нет (с 12.10.2026).
  const hours = settings.hoursOpen && settings.hoursClose ? `${r.hours[locale]} ${settings.hoursOpen}–${settings.hoursClose}` : "";
  const restaurantChips = [...r.facts[locale], ...(hours ? [hours] : [])];

  const minRide = Math.min(...pricing.tubing.packages.map((p) => p.price));
  const rides = pricing.tubing.packages.map((p) => p.rides).join(locale === "en" ? " or " : locale === "uz" ? " yoki " : " или ");
  const ridesLabel: L = { ru: `${rides} спуска`, uz: `${rides} marta uçiş`, en: `${rides} rides` };

  return (
    <div className="mt-14 sm:mt-20">
      <div className="motion-reveal mb-8 flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--accent-ink)]">
        <span>{COPY.heading.eyebrow[locale]}</span>
        <span className="h-px w-10 bg-[var(--accent-strong)]/40" />
      </div>
      <h3 className="motion-reveal-mask -mt-4 mb-8 font-serif text-[clamp(2rem,4.5vw,3.2rem)] font-semibold leading-[1.05] text-[var(--ink)]">
        {COPY.heading.title[locale]}
      </h3>

      {/* ── Ресторан — крупно, как самостоятельное место ── */}
      <article className="motion-reveal grid overflow-hidden rounded-3xl bg-[var(--mountain)] text-white shadow-[var(--shadow-card)] lg:grid-cols-[1.1fr_1fr]">
        <figure className="group relative min-h-[280px] overflow-hidden sm:min-h-[380px] lg:min-h-[520px]">
          <div
            className="absolute inset-0 bg-cover bg-center transition-transform duration-[1.2s] ease-out group-hover:scale-[1.04]"
            style={imageStyle(resortImages.galFoodServing)}
            role="img"
            aria-label={text(resortImages.galFoodServing.alt, locale)}
          />
          <div className="absolute inset-0 bg-[linear-gradient(0deg,rgba(9,16,29,0.55)_0%,transparent_45%)]" />
          <span className="absolute left-5 top-5 inline-flex items-center gap-2 rounded-full bg-[var(--sun)] px-4 py-2 text-sm font-extrabold text-[var(--on-accent)] shadow-[0_10px_24px_-8px_rgba(0,0,0,0.5)]">
            <Icon name="check" className="h-4 w-4" />
            {r.badge[locale]}
          </span>
        </figure>

        <div className="p-7 sm:p-10 lg:self-center">
          <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--sun)]">{r.eyebrow[locale]}</p>
          <h4 className="mt-3 font-serif text-4xl font-bold leading-tight sm:text-5xl">«{name}»</h4>
          <p className="mt-4 max-w-xl text-[15px] leading-7 text-white/75">{r.text[locale]}</p>

          <div className="mt-6 rounded-2xl border border-white/15 bg-white/[0.06] px-4 py-3.5">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/55">{r.plaque[locale]}</p>
            <ul className="mt-2.5 flex flex-wrap gap-1.5">
              <li className="inline-flex items-center gap-1.5 rounded-full border border-[var(--sun)]/60 bg-[var(--sun)]/20 px-3 py-1.5 text-[13px] font-bold text-[#ffcf73]">
                <Icon name="check" className="h-3.5 w-3.5 shrink-0" />
                {r.open[locale]}
              </li>
              {restaurantChips.map((c) => (
                <li key={c} className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.08] px-3 py-1.5 text-[13px] font-semibold text-white/90">
                  <Icon name="check" className="h-3 w-3 shrink-0 text-[var(--sun)]" />
                  <span className="min-w-0">{clock(c, "dark")}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
            <a
              href={localizePath(locale, "/restaurant")}
              className="btn-press inline-flex items-center justify-center gap-2.5 rounded-full bg-gradient-to-b from-[var(--sun)] to-[var(--sun-dark)] px-8 py-4 text-base font-extrabold text-[var(--on-accent)] shadow-[0_14px_34px_-10px_rgba(220,140,0,0.75)] transition-all duration-300 hover:brightness-[1.04] sm:text-lg"
            >
              {r.menu[locale]}
              <span aria-hidden className="text-xl leading-none">→</span>
            </a>
          </div>
        </div>
      </article>

      {activities.length ? (
        <div className="mt-14 sm:mt-16">
          <div className="motion-reveal flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
            <div className="max-w-xl">
              <h4 className="font-serif text-3xl font-semibold leading-tight text-[var(--ink)] sm:text-4xl">
                {COPY.activities.title[locale]}
              </h4>
              <p className="mt-2 text-base leading-7 text-[var(--muted)]">{COPY.activities.text[locale]}</p>
            </div>
            <a
              href={localizePath(locale, "/services")}
              className="inline-flex min-h-10 shrink-0 items-center text-sm font-bold text-[var(--accent-ink)] underline decoration-[var(--accent-ink)]/40 underline-offset-4 hover:decoration-[var(--accent-ink)]"
            >
              {COPY.activities.all[locale]}
            </a>
          </div>
          <div className={`mt-6 grid grid-cols-1 gap-5 sm:mt-8 ${ACTIVITY_COLUMNS[activities.length] ?? ""}`}>
            {activities.map((slug) => (
              <ActivityCard key={slug} slug={slug} locale={locale} pricing={pricing} detailsLabel={dict.details} />
            ))}
          </div>
        </div>
      ) : null}

      {/* ── Топчан и тюбинг — упрощённые карточки в стиле домиков.
          Топчаны закрыты (topchan-closure.ts) — тогда тюбинг один, во всю ширину. ── */}
      <div className={`mt-5 grid gap-5 sm:mt-8 sm:gap-8 ${topchanClosure.closed ? "" : "lg:grid-cols-2"}`}>
        {!topchanClosure.closed && (
        <DayCard
          locale={locale}
          image={snow ? resortImages.winterTopchanCard : resortImages.galTerritoryPanorama}
          eyebrow={COPY.picnic.eyebrow[locale]}
          title={COPY.picnic.title[locale]}
          lead={topchan ? text(topchan.lead, locale) : ""}
          chips={[COPY.picnic.guests[locale], `${COPY.daily[locale]} ${topchanPricing.hours}`]}
          price={topchanPrice(pricing, locale)}
          plaque={COPY.picnic.plaque[locale]}
          facts={COPY.picnic.facts[locale]}
          detailsHref={localizePath(locale, "/topchan")}
          detailsLabel={dict.details}
          bookHref={localizePath(locale, "/topchan#request")}
          bookLabel={COPY.picnic.book[locale]}
        />
        )}
        <DayCard
          locale={locale}
          image={snow ? resortImages.winterTubing : resortImages.tubingTubesTrack}
          eyebrow={COPY.tubing.eyebrow[locale]}
          title={COPY.tubing.title[locale]}
          lead={tubing ? text(tubing.lead, locale) : ""}
          chips={[ridesLabel[locale], `${COPY.daily[locale]} ${tubingPricing.hours}`]}
          price={fromPrice(minRide, locale)}
          plaque={COPY.tubing.plaque[locale]}
          highlight={COPY.tubing.guests[locale]}
          facts={COPY.tubing.facts[locale]}
          detailsHref={localizePath(locale, "/tubing")}
          detailsLabel={dict.details}
          bookHref={localizePath(locale, "/tubing#request")}
          bookLabel={COPY.tubing.book[locale]}
        />
      </div>
    </div>
  );
}

/** Две активности — в два столбца, три — в три; одна не растягивается в баннер. */
const ACTIVITY_COLUMNS: Record<number, string> = { 1: "md:max-w-xl", 2: "md:grid-cols-2", 3: "md:grid-cols-3" };

/** Топчан — одна цена всю неделю: «500 000 сум / топчан», без «от». */
function topchanPrice(pricing: LivePricing, locale: Locale): string {
  const { weekday, weekend } = pricing.topchan;
  const unit: L = { ru: "топчан", uz: "topçan", en: "topchan" };
  if (weekday !== weekend) return fromPrice(weekday, locale, unit);
  return `${money(weekday)} ${CUR[locale]} / ${unit[locale]}`;
}

function ActivityCard({
  slug,
  locale,
  pricing,
  detailsLabel,
}: {
  slug: ActivitySlug;
  locale: Locale;
  pricing: LivePricing;
  detailsLabel: string;
}) {
  const activity = getActivity(slug)!;
  const photo = ACTIVITY_PHOTO[slug];
  const href = localizePath(locale, `/services/${slug}`);
  return (
    <article className="motion-reveal group flex flex-col overflow-hidden rounded-3xl border border-[color:var(--line)] bg-[var(--paper)] shadow-[var(--shadow-card)]">
      <div className="relative aspect-[3/2] overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center transition-transform duration-[1.2s] ease-out group-hover:scale-[1.04]"
          style={imageStyle(photo)}
          role="img"
          aria-label={text(photo.alt, locale)}
        />
        <div className="absolute inset-0 bg-[linear-gradient(0deg,rgba(9,16,29,0.62)_0%,transparent_45%)]" />
        <span className="absolute inset-x-5 bottom-3 text-[10px] leading-4 text-white/80 [text-shadow:0_1px_3px_rgba(0,0,0,0.8)]">
          {text(illustrationNote, locale)}
        </span>
      </div>
      <div className="flex flex-1 flex-col px-6 pb-6 pt-5">
        <h5 className="font-serif text-2xl font-bold leading-tight text-[var(--ink)]">{text(activity.title, locale)}</h5>
        <dl className="mt-4 divide-y divide-[color:var(--line)]">
          {pricing.activities[slug].map((x) => (
            <div key={x.minutes} className="flex items-baseline justify-between gap-3 py-2">
              <dt className="text-sm text-[var(--muted)]">{minutesLabel(x.minutes, locale)}</dt>
              <dd className="whitespace-nowrap text-base font-bold text-[var(--accent-ink)]">
                {money(x.price)} <span className="text-xs text-[var(--muted)]">{CUR[locale]}</span>
              </dd>
            </div>
          ))}
        </dl>
        <div className="mt-auto flex flex-wrap gap-3 pt-5">
          <ButtonLink href={`${href}#request`} variant="secondary" className="btn-press">
            {COPY.activities.book[locale]}
          </ButtonLink>
          <ButtonLink href={href} variant="ghost" className="btn-press">
            {detailsLabel}
          </ButtonLink>
        </div>
      </div>
    </article>
  );
}

function DayCard({
  locale,
  image,
  eyebrow,
  title,
  lead,
  chips,
  price,
  plaque,
  highlight,
  facts,
  detailsHref,
  detailsLabel,
  bookHref,
  bookLabel,
}: {
  locale: Locale;
  image: (typeof resortImages)[keyof typeof resortImages];
  eyebrow: string;
  title: string;
  lead: string;
  chips: string[];
  price: string;
  plaque: string;
  highlight?: string;
  facts: string[];
  detailsHref: string;
  detailsLabel: string;
  bookHref: string;
  bookLabel: string;
}) {
  return (
    <article className="editorial-card group relative flex flex-col overflow-hidden rounded-3xl bg-[var(--mountain)] shadow-[var(--shadow-card)]">
      <div className="relative h-[56vw] max-h-[340px] min-h-[220px] overflow-hidden sm:min-h-[280px]">
        <div
          className="absolute inset-0 bg-cover bg-center transition-transform duration-[1.2s] ease-out group-hover:scale-[1.04]"
          style={imageStyle(image)}
          role="img"
          aria-label={text(image.alt, locale)}
        />
        <div className="absolute inset-0 bg-[linear-gradient(0deg,rgba(9,16,29,1.0)_0%,rgba(9,16,29,0.5)_45%,rgba(9,16,29,0.05)_100%)]" />
        <div className="absolute inset-x-0 bottom-0 p-6 text-white sm:p-8">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/55">{eyebrow}</p>
          <h4 className="mt-2 font-serif text-3xl font-bold leading-tight sm:text-4xl">{title}</h4>
        </div>
      </div>

      <div className="room-info-block flex flex-1 flex-col bg-[var(--paper)] px-6 pb-6 pt-5 sm:px-8 sm:pb-8">
        {lead && <p className="text-sm leading-7 text-[var(--muted)]">{lead}</p>}

        <div className="mt-5 flex flex-wrap gap-2">
          {chips.map((c) => (
            <span key={c} className="rounded-full bg-[var(--mist)] px-4 py-2 text-sm font-bold text-[var(--ink)]">
              {clock(c)}
            </span>
          ))}
          <span className="rounded-full bg-[var(--glow)]/15 px-4 py-2 text-sm font-bold text-[var(--accent-ink)]">{price}</span>
        </div>

        {/* Плашка — в той же рамке, что «Включено в стоимость» у домиков. */}
        <div className="mt-6 rounded-2xl border border-[color:var(--line)] bg-[var(--surface-warm)] px-4 py-3.5">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--muted)]">{plaque}</p>
          <ul className="mt-2.5 flex flex-wrap gap-1.5">
            {highlight && (
              <li className="perk-chip perk-chip--hero max-w-full" style={{ whiteSpace: "normal" }}>
                <Icon name="snowflake" className="h-3.5 w-3.5 shrink-0" />
                {highlight}
              </li>
            )}
            {facts.map((f, i) => (
              <li key={f} className="perk-chip max-w-full" style={{ animationDelay: `${i * 70}ms`, whiteSpace: "normal" }}>
                <Icon name="check" className="h-3 w-3 shrink-0 text-[var(--green)]" />
                {f}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-auto flex flex-col gap-3 pt-6 sm:flex-row">
          <ButtonLink href={detailsHref} variant="secondary" className="btn-press">
            {detailsLabel}
          </ButtonLink>
          <ButtonLink href={bookHref} variant="ghost" className="btn-press">
            {bookLabel}
          </ButtonLink>
        </div>
      </div>
    </article>
  );
}
