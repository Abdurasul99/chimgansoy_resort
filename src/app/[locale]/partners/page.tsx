import { GuestJourney } from "@/components/partners/GuestJourney";
import { PlacementGallery } from "@/components/partners/PlacementGallery";
import { ResortGallery } from "@/components/partners/ResortGallery";
import type { Metadata } from "next";
import { headers } from "next/headers";
import Image from "next/image";
import Link from "next/link";
import { instagramReportHref, instagramSnapshot } from "@/content/partners-instagram";
import { EVENT_GUESTS, eventsHref } from "@/content/partners-events";
import { DIGITAL_CARD, PRINCIPLES, SEASON_BAR } from "@/content/partners-offer";

import { BrandMix } from "@/components/partners/BrandMix";
import { InstagramGrowth } from "@/components/partners/InstagramGrowth";
import { ContactBlock } from "@/components/partners/ContactBlock";
import { getLocaleParam } from "@/lib/content";
import { isPartnersHost } from "@/lib/partners-host";
import { buildMetadata } from "@/lib/metadata";
import { localizePath } from "@/i18n/routing";

type PageProps = { params: Promise<{ locale: string }> };

/**
 * Партнёрский лендинг: день на курорте, возможности размещения,
 * аудитория и сезоны, подборки по отраслям, контакт.
 * Карта, карточки точек и ставки — на /partners/detail.
 *
 * Только по прямой ссылке: noindex, X-Robots-Tag в next.config.ts, нет в меню и sitemap.
 */
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const locale = await getLocaleParam(params);
  const t = "Реклама и партнёрство — CHIMGAN DARBAZA";
  const d = "13 локаций горного курорта CHIMGAN DARBAZA для брендов: 250 000 гостей в год, 5–7 часов визита. Карта размещения, ставки и подборки по отраслям.";
  return buildMetadata(locale, { title: { ru: t, uz: t, en: t }, description: { ru: d, uz: d, en: d } }, "/partners", { noindex: true });
}

const wrap = "mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8";
const h2 = "font-serif text-4xl font-bold leading-[1.05] text-[var(--ink)] sm:text-5xl";
const lead = "mt-3 max-w-2xl text-base leading-7 text-[var(--muted)]";
const btnPrimary =
  "inline-flex items-center justify-center rounded-full bg-[var(--sun)] px-7 py-3.5 font-bold text-[var(--on-accent)] shadow-[var(--shadow-glow)] transition hover:bg-[var(--sun-dark)] hover:text-white";

export default async function PartnersLanding({ params }: PageProps) {
  const locale = await getLocaleParam(params);
  const detail = locale === "ru" && isPartnersHost((await headers()).get("host"))
    ? "/ru/detail"
    : localizePath(locale, "/partners/detail");

  return (
    <div lang="ru" className="bg-[var(--paper)]">
      <section className="relative isolate overflow-hidden bg-[#1f2a33]" aria-labelledby="b2b-hero-title">
        <Image
          src="/images/resort/2026-08/chalet-peaks.jpg"
          alt="Шале CHIMGAN DARBAZA под горным хребтом"
          fill
          preload
          sizes="100vw"
          className="-z-20 object-cover object-[58%_center] max-sm:origin-bottom max-sm:scale-[1.14] md:object-[50%_46%]"
        />
        <div
          className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,transparent_6%,rgba(13,22,27,0.18)_38%,rgba(13,22,27,0.88)_84%,rgba(13,22,27,0.96)_100%)] md:bg-[linear-gradient(90deg,rgba(13,22,27,0.85),rgba(13,22,27,0.42)_50%,transparent_83%),linear-gradient(0deg,rgba(13,22,27,0.88),transparent_58%)]"
        />
        <div className={`${wrap} flex min-h-[74svh] flex-col justify-end pb-10 pt-28 sm:pb-16 lg:min-h-[78svh]`}>
          <p className="mb-4 text-xs font-bold uppercase tracking-widest text-[var(--sun)]">CHIMGAN DARBAZA · Для партнёров</p>
          <h1 id="b2b-hero-title" className="max-w-4xl font-serif text-5xl font-bold leading-[0.98] text-white sm:text-7xl lg:text-8xl">
            Горный курорт <em className="italic text-[var(--sun)]">круглый год</em>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-white sm:text-lg">
            Устроить семейный пикник, прокатиться на тюбинге, собраться на ужин и остаться в шале. В Чимган приезжают и на день, и на несколько ночей.
          </p>
          <div className="mt-7 grid gap-3 sm:flex sm:flex-wrap">
            <a href="#experience" className={btnPrimary}>
              Посмотреть курорт <span aria-hidden="true" className="ml-2">↓</span>
            </a>
            <a href="#partnership" className="inline-flex items-center justify-center rounded-full border border-white/60 bg-black/25 px-6 py-3 font-bold text-white hover:bg-black/50">
              К партнёрству
            </a>
          </div>
        </div>
      </section>

      <section id="partnership" aria-labelledby="partnership-title" className="scroll-mt-24 border-y border-[var(--line)] bg-[var(--surface-warm)] py-10 sm:py-14">
        <div className={wrap}>
          <h2 id="partnership-title" className={h2}>Ваш бренд на маршруте гостя</h2>
          <p className={lead}>Партнёрство связывает знакомство с брендом онлайн, встречу на курорте и новые публикации после поездки. CHIMGAN DARBAZA продолжает инвестировать в локации и досуг. Новые поводы для визита помогают спонсорскому размещению оставаться заметным в течение сезона и за его пределами.</p>
          <GuestJourney />
          <dl className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              [instagramSnapshot.views, "просмотров всего", "Instagram Insights · 90 дней"],
              [instagramSnapshot.reelsViews, "просмотров Reels", "77,1% всех просмотров · 90 дней"],
              ["≈ 250 тыс.", "гостей в год", "Операционная оценка"],
              ["5–7 часов", "длительность визита", "Время на курорте"],
            ].map(([value, label, period]) => (
              <div key={label} className="rounded-2xl bg-[#1f2a33] p-3 text-white sm:p-5">
                <dt className="text-sm text-white/85">{label}</dt>
                <dd className="mt-1 font-serif text-2xl font-bold text-[var(--sun)] sm:text-3xl">{value}</dd>
                <dd className="mt-1 text-xs text-white/80">{period}</dd>
              </div>
            ))}
          </dl>

          <Link href={instagramReportHref + "#creators"} className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl bg-[#1f2a33] px-5 py-4 text-white hover:underline">
            <span className="font-serif text-3xl font-bold text-[var(--sun)]">4,3 млн</span>
            <span className="text-sm font-semibold">просмотров у одного авторского ролика о тюбинге на 22 декабря 2026 · Смотреть примеры →</span>
          </Link>
          <div className="mt-5 grid gap-3 sm:flex sm:flex-wrap">
            <Link href={`${detail}#map`} className={btnPrimary}>Доступные зоны размещения →</Link>
            <a href="#contacts" className="inline-flex min-h-12 items-center justify-center rounded-full border border-[var(--ink)]/45 bg-[var(--paper)] px-6 py-3 font-bold text-[var(--ink)] hover:border-[var(--ink)]">
              Связаться с командой
            </a>
          </div>
        </div>
      </section>
      <style>{`.cd-rise { animation: cd-rise .7s ease both } @keyframes cd-rise { from { opacity: 0; transform: translateY(16px) } to { opacity: 1; transform: none } } @media (prefers-reduced-motion: reduce) { .cd-rise { animation: none } }`}</style>

      {/* ── Аудитория и сезоны ── */}
      <section id="audience" className={`${wrap} scroll-mt-24 py-14 sm:py-20`}>
        <h2 className={h2}>Аудитория курорта</h2>
        <p className={lead}>Гости проводят на курорте 5–7 часов. Когда они или приглашённые авторы показывают поездку в Reels, курорт и бренд в кадре могут увидеть люди, которые ещё здесь не были.</p>

        <div className="mt-8 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.6fr)]">
          <Link href={instagramReportHref} aria-label="Открыть отчёт Instagram для партнёров" className="group focus-visible:outline-4 cd-rise flex flex-col justify-between gap-6 rounded-3xl border border-white/10 bg-[#1f2a33] p-6 text-white sm:p-7">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--sun)]">Цифровая аудитория · Instagram</h3>
              <p className="mt-3 font-serif text-5xl font-bold leading-none text-white">{instagramSnapshot.views}</p>
              <p className="mt-2 text-sm text-white/85">просмотров контента за 90 дней: {instagramSnapshot.period}</p>
            </div>
            <div className="border-t border-white/20 pt-4">
              <p className="text-sm leading-6 text-white/85">{instagramSnapshot.nonFollowerViews.toLocaleString("ru-RU")}% просмотров пришлось на тех, кто не подписан на профиль. За этот период зафиксировано {instagramSnapshot.interactions} взаимодействий с контентом.</p>
              <p className="mt-3 text-xs text-white/70">Instagram Insights · на {instagramSnapshot.date}.</p>
            </div>
          <span className="font-bold text-[var(--sun)] group-hover:underline">Открыть отчёт Instagram →</span></Link>

          <div className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-6 sm:p-7">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-serif text-2xl font-bold">Курорт в разные сезоны</h3>
              <p className="text-sm text-[var(--muted)]">Доля гостей за год · из 250 000</p>
            </div>
            <div className="mt-5 flex h-4 overflow-hidden rounded-full" role="img" aria-label={SEASON_BAR.map((s) => `${s.name} ${s.pct} %`).join(", ")}>
              {SEASON_BAR.map((s, i) => (
                <span key={s.key} className="cd-grow h-full" style={{ width: `${s.pct}%`, background: s.color, animationDelay: `${i * 120}ms` }} />
              ))}
            </div>
            <style>{`.cd-grow { transform-origin: left; animation: cd-grow .8s cubic-bezier(.2,.8,.3,1) both } @keyframes cd-grow { from { transform: scaleX(0) } to { transform: none } } @media (prefers-reduced-motion: reduce) { .cd-grow { animation: none } }`}</style>
            <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-5 md:grid-cols-4">
              {SEASON_BAR.map((s) => (
                <div key={s.key} className="border-t-2 pt-3" style={{ borderColor: s.color }}>
                  <p className="flex items-center gap-2 font-bold">
                    {s.name} · {s.pct} %
                  </p>
                  <p className="mt-1 text-sm text-[var(--ink)]/80">≈ {s.guests} тыс. гостей</p>
                  <p className="text-xs text-[var(--muted)]">{s.months}</p>
                  <p className="mt-2 text-sm font-semibold text-[var(--ink)]">{s.scenario}</p>
                </div>
              ))}
            </div>
            <p className="mt-4 text-xs text-[var(--muted)]">Оценка курорта по операционным данным.</p>
          </div>
        </div>
        <div className="mt-4"><InstagramGrowth compact /></div>
      </section>

      <ResortGallery />

      {/* ── Как бренд встречает гостя ── */}
      <section id="model" className="scroll-mt-24 bg-[var(--surface-warm)] py-14 sm:py-20">
        <div className={wrap}>
          <h2 className={h2}>Как бренд встречает гостя</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {PRINCIPLES.map((p, i) => (
              <article key={p.title} className="rounded-3xl bg-[var(--paper)] p-6 shadow-[var(--shadow-card)]">
                <p className="font-serif text-4xl font-bold text-[var(--sun)]">0{i + 1}</p>
                <h3 className="mt-2 text-xl font-bold">{p.title}</h3>
                <p className="mt-2 text-[15px] leading-7 text-[var(--ink)]/75">{p.text}</p>
              </article>
            ))}
          </div>
          <BrandMix />
          <article className="mt-4 rounded-3xl bg-[#e0ebe1] p-6 sm:p-8">
            <h3 className="font-serif text-3xl font-bold">{DIGITAL_CARD.title}</h3>
            <p className="mt-3 max-w-3xl text-[15px] leading-7 text-[var(--ink)]/85">{DIGITAL_CARD.text}</p>
            <dl className="mt-5 grid gap-3 sm:grid-cols-3">
              {[
                ["77,1%", "просмотров дают Reels", "Знакомство через короткие видео"],
                ["86,6%", "просмотров от неподписчиков", "Контент выходит к новой аудитории"],
                ["96,9%", "взаимодействий дают Reels", "Реакции и распространение"],
              ].map(([value, label, meaning]) => (
                <div key={label} className="rounded-2xl bg-white/70 p-4">
                  <dt className="text-sm">{label}</dt>
                  <dd className="mt-2 font-serif text-3xl font-bold">{value}</dd>
                  <dd className="mt-2 text-xs text-[var(--muted)]">{meaning}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-xs text-[var(--muted)]">Instagram Insights · 90 дней: {instagramSnapshot.period}.</p>
          </article>
        </div>
      </section>

      <section className="border-y border-white/10 bg-[#1f2a33] py-9 text-white sm:py-14">
        <div className={wrap}>
          <h2 className="font-serif text-4xl font-bold leading-tight text-white sm:text-5xl">Как развивается курорт</h2>
          <p className="mt-3 max-w-2xl text-base leading-7 text-white/85">Развлечений на курорте становится больше: квадроциклы, багги и санки уже запущены. Следующий в планах — картинг. Первые партнёры могут обсудить участие и в новых форматах, и в тех, что уже работают.</p>
          <div className="mt-7 grid gap-4 sm:grid-cols-2">
            <article className="cd-rise rounded-2xl border border-white/20 bg-white/5 p-6">
              <p className="text-sm font-semibold text-[var(--sun)]">Уже запущены</p>
              <h3 className="mt-1 font-serif text-3xl font-bold">Квадроциклы, багги и санки</h3>
              <p className="mt-2 text-white/85">Гости уже могут прокатиться. Для бренда это новые точки контакта и динамичные кадры в горах.</p>
            </article>
            <article className="cd-rise rounded-2xl border border-white/20 bg-white/5 p-6" style={{ animationDelay: "120ms" }}>
              <p className="text-sm font-semibold text-[var(--sun)]">В планах</p>
              <h3 className="mt-1 font-serif text-3xl font-bold">Картинг</h3>
              <p className="mt-2 text-white/85">Планируем площадку для картинга и новые форматы отдыха для семей и компаний.</p>
            </article>
          </div>
          <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-white/20 pt-6">
            <p className="max-w-2xl text-sm leading-6 text-white/85">Мы планируем увеличить номерной фонд и расширить семейную пикник-зону. Вместе с новыми развлечениями это даст больше поводов остаться на несколько дней. Первые партнёры смогут заранее обсудить размещение и участие в новых форматах. Сроки запуска и условия согласуем отдельно.</p>
            <a href="#contacts" className={btnPrimary}>Обсудить партнёрство</a>
          </div>
        </div>
      </section>

      {/* ── Подборки по отраслям ── */}
      <section id="industries" className={`${wrap} scroll-mt-36 py-14 sm:py-20`}>
        <h2 className={h2}>Место для вашего бренда</h2>
        <div className="mt-6">
          <p className={lead}>У каждой зоны свой характер и свой момент в поездке гостя. Выберите те, что близки вашей аудитории, а мы поможем собрать их в единый маршрут.</p>
          <PlacementGallery detail={detail} />
          <Link href={`${detail}#map`} className={`mt-5 ${btnPrimary}`}>Посмотреть все 13 зон →</Link>
        </div>
      </section>

      <section aria-labelledby="events-teaser" className="bg-[#1f2a33] text-white">
        <div className={`${wrap} grid items-center gap-8 py-14 sm:py-20 lg:grid-cols-2`}>
          <Image src="/images/resort/2026-08/pool-panorama.jpg" alt="Бассейн и летняя территория курорта" width={900} height={676} sizes="(max-width: 1024px) 100vw, 50vw" className="aspect-[4/3] w-full rounded-3xl object-cover" />
          <div>
            <h2 id="events-teaser" className="font-serif text-4xl font-bold leading-[1.05] sm:text-5xl">Большие мероприятия летом</h2>
            <p className="mt-4 leading-7 text-white/85">Фестиваль, праздник компании или вечеринка на {EVENT_GUESTS} гостей в течение дня. Аквазона, два ресторана и большая открытая площадка, реклама, билеты с QR-кодом и отчёт для спонсоров в одном проекте.</p>
            <Link href={eventsHref} className={`mt-6 ${btnPrimary}`}>Провести мероприятие →</Link>
          </div>
        </div>
      </section>

      {/* ── Контакт ── */}
      <section id="contacts" className="scroll-mt-24 border-t border-[var(--line)] bg-[var(--surface)] py-14 sm:py-20">
        <div className={wrap}>
          <ContactBlock />
        </div>
      </section>
    </div>
  );
}
