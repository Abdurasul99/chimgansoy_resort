import type { Metadata } from "next";
import { headers } from "next/headers";
import Image from "next/image";
import Link from "next/link";
import { DIGITAL_CARD, INSTAGRAM_VIEWS, PARTNERSHIP_FACTS, PRINCIPLES, SEASON_BAR } from "@/content/partners-offer";
import { IndustryPicker } from "@/components/partners/IndustryPicker";
import { ContactBlock } from "@/components/partners/ContactBlock";
import { getLocaleParam } from "@/lib/content";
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

const resortMoments = [
  {
    title: "Утро на террасе",
    text: "Выйдите на террасу и посмотрите, как свет ложится на горные склоны.",
    photo: "/images/resort/2026-08/chalet-peaks.jpg",
    alt: "Деревянные шале с террасами на фоне гор Чимгана",
  },
  {
    title: "Ещё один спуск",
    text: "Разгонитесь на тюбинге. А внизу решите вместе, спускаться ли ещё раз.",
    photo: "/images/resort/tubing-vecher/dusk-family-run.jpg",
    alt: "Гости на тюбах у трассы CHIMGAN DARBAZA",
  },
  {
    title: "Вечер в шале",
    text: "Вернитесь в шале, когда в долине зажигаются огни.",
    photo: "/images/resort/2026-08/chalet-dusk-facade.jpg",
    alt: "Терраса деревянного шале в вечернем свете",
  },
] as const;

export default async function PartnersLanding({ params }: PageProps) {
  const locale = await getLocaleParam(params);
  const detail = locale === "ru" && (await headers()).get("host") === "partners.chimgandarbaza.uz"
    ? "/ru/detail"
    : localizePath(locale, "/partners/detail");

  return (
    <div lang="ru" className="bg-[var(--paper)]">
      <section className="relative isolate overflow-hidden bg-[#1f2a33]" aria-labelledby="b2b-hero-title">
        <Image
          src="/images/resort/tubing-vecher/dusk-valley-lights.jpg"
          alt="Вечерние огни CHIMGAN DARBAZA у подножия гор"
          fill
          preload
          sizes="100vw"
          className="-z-20 object-cover object-[58%_center] max-sm:origin-bottom max-sm:scale-[1.14] md:object-[50%_46%]"
        />
        <div
          className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,transparent_6%,rgba(13,22,27,0.18)_38%,rgba(13,22,27,0.88)_84%,rgba(13,22,27,0.96)_100%)] md:bg-[linear-gradient(90deg,rgba(13,22,27,0.85),rgba(13,22,27,0.42)_50%,transparent_83%),linear-gradient(0deg,rgba(13,22,27,0.88),transparent_58%)]"
        />
        <div className={`${wrap} flex min-h-[74svh] flex-col justify-end pb-10 pt-28 sm:pb-16 lg:min-h-[78svh]`}>
          <p className="mb-4 text-xs font-bold uppercase tracking-widest text-[var(--sun)]">Партнёрство с CHIMGAN DARBAZA</p>
          <h1 id="b2b-hero-title" className="max-w-4xl font-serif text-5xl font-bold leading-[0.98] text-white sm:text-7xl lg:text-8xl">
            Останьтесь <em className="whitespace-nowrap italic text-[var(--sun)]">до заката</em>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-white sm:text-lg">
            Терраса с видом на горы, спуск на тюбинге и вечер, когда в Чимгане зажигаются огни.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2">
            <a href="#experience" className={btnPrimary}>
              День на курорте <span aria-hidden="true" className="ml-2">↓</span>
            </a>
            <a href="#partnership" className="inline-flex min-h-11 items-center rounded-sm px-1 font-semibold text-white underline decoration-white/60 underline-offset-4 transition hover:decoration-white">
              К партнёрству
            </a>
          </div>
        </div>
      </section>

      <section id="experience" aria-labelledby="experience-title" className={`${wrap} scroll-mt-24 py-14 sm:py-20`}>
        <h2 id="experience-title" className={h2}>Один день в Чимгане</h2>
        <div className="mt-7 grid gap-7 md:grid-cols-3 md:gap-5">
          {resortMoments.map((moment) => (
            <figure key={moment.title} className="group min-w-0">
              <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-[var(--surface-warm)] md:aspect-[4/3]">
                <Image
                  src={moment.photo}
                  alt={moment.alt}
                  fill
                  sizes="(min-width: 1152px) 350px, (min-width: 768px) 31vw, 94vw"
                  className="object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105"
                />
              </div>
              <figcaption className="mt-4">
                <h3 className="font-serif text-2xl font-bold text-[var(--ink)]">{moment.title}</h3>
                <p className="mt-1 text-sm leading-6 text-[var(--muted)]">{moment.text}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section id="partnership" aria-labelledby="partnership-title" className="scroll-mt-24 border-y border-[var(--line)] bg-[var(--surface-warm)] py-10 sm:py-14">
        <div className={wrap}>
          <h2 id="partnership-title" className={h2}>Ваш бренд на маршруте гостя</h2>
          <p className={lead}>От первых минут у ворот до вечера в шале. Из 13 локаций курорта выберите те, где гость может встретить ваш бренд.</p>
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link href={`${detail}#map`} className={btnPrimary}>Смотреть карту локаций →</Link>
            <a href="#contacts" className="inline-flex min-h-11 items-center rounded-sm px-1 font-semibold text-[var(--ink)] underline underline-offset-4">
              Связаться с командой
            </a>
          </div>
          <dl className="mt-8 grid grid-cols-3 gap-3 border-t border-[var(--line)] pt-6 sm:gap-8">
            {PARTNERSHIP_FACTS.map((fact) => (
              <div key={fact.label}>
                <dt className="font-serif text-xl font-bold leading-tight text-[var(--ink)] sm:text-3xl">{fact.value}</dt>
                <dd className="mt-1 text-xs text-[var(--muted)] sm:text-sm">{fact.label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
      <style>{`.cd-rise { animation: cd-rise .7s ease both } @keyframes cd-rise { from { opacity: 0; transform: translateY(16px) } to { opacity: 1; transform: none } } @media (prefers-reduced-motion: reduce) { .cd-rise { animation: none } }`}</style>

      {/* ── Аудитория и сезоны ── */}
      <section id="audience" className={`${wrap} scroll-mt-24 py-14 sm:py-20`}>
        <h2 className={h2}>Аудитория курорта</h2>
        <p className={lead}>Гости проводят на курорте 5–7 часов и делятся поездкой в фото и видео. Размещение связывает присутствие бренда на маршруте гостя с тем, как этот отдых видят онлайн.</p>

        <div className="mt-8 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.6fr)]">
          <article className="cd-rise flex flex-col justify-between gap-6 rounded-3xl border border-white/10 bg-[#1f2a33] p-6 text-white sm:p-7">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--sun)]">Курорт в Instagram</h3>
              <p className="mt-3 font-serif text-5xl font-bold leading-none text-white">{INSTAGRAM_VIEWS}</p>
              <p className="mt-2 text-sm text-white/85">просмотров контента за 30 дней</p>
            </div>
            <div className="border-t border-white/20 pt-4">
              <p className="text-sm leading-6 text-white/85">Контент о поездках и отдыхе увеличивает видимость площадки. Бренд может стать частью этих кадров, если формат размещения подходит для съёмки.</p>
              <p className="mt-3 text-xs text-white/70">Источник — Instagram Insights курорта за отчётный период.</p>
            </div>
          </article>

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
      </section>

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
          <article className="mt-4 rounded-3xl bg-[#e0ebe1] p-6 sm:p-8">
            <h3 className="font-serif text-3xl font-bold">{DIGITAL_CARD.title}</h3>
            <p className="mt-3 max-w-3xl text-[15px] leading-7 text-[var(--ink)]/85">{DIGITAL_CARD.text}</p>
            <p className="mt-3 text-sm text-[var(--ink)]/65">{DIGITAL_CARD.note}</p>
          </article>
        </div>
      </section>

      <section className="border-y border-white/10 bg-[#1f2a33] py-14 text-white sm:py-20">
        <div className={wrap}>
          <h2 className={h2}>Новые сценарии отдыха</h2>
          <p className="mt-3 max-w-2xl text-base leading-7 text-white/85">CHIMGAN DARBAZA развивает активный отдых. Новые маршруты и поводы для съёмки могут расширить возможности размещения для брендов.</p>
          <div className="mt-7 grid gap-4 sm:grid-cols-2">
            <article className="cd-rise rounded-2xl border border-white/20 bg-white/5 p-6">
              <p className="text-sm font-semibold text-[var(--sun)]">В планах</p>
              <h3 className="mt-1 font-serif text-3xl font-bold">Квадроциклы</h3>
              <p className="mt-2 text-white/85">Планируем добавить поездки на квадроциклах как отдельный сценарий активного отдыха в горах.</p>
            </article>
            <article className="cd-rise rounded-2xl border border-white/20 bg-white/5 p-6" style={{ animationDelay: "120ms" }}>
              <p className="text-sm font-semibold text-[var(--sun)]">В планах</p>
              <h3 className="mt-1 font-serif text-3xl font-bold">Картинг</h3>
              <p className="mt-2 text-white/85">Планируем площадку для картинга и новые форматы отдыха для семей и компаний.</p>
            </article>
          </div>
          <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-white/20 pt-6">
            <p className="max-w-2xl text-sm leading-6 text-white/85">Первые партнёры смогут заранее обсудить размещение и участие в новых форматах. Сроки запуска и условия согласуем отдельно.</p>
            <a href="#contacts" className={btnPrimary}>Обсудить партнёрство</a>
          </div>
        </div>
      </section>

      {/* ── Подборки по отраслям ── */}
      <section id="industries" className={`${wrap} scroll-mt-24 py-14 sm:py-20`}>
        <h2 className={h2}>Подборки по отраслям</h2>
        <div className="mt-6">
          <IndustryPicker detailHref={detail} />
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
