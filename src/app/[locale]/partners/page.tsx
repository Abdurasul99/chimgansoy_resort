import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { mapPoints } from "@/content/partners-map";
import { AVG_CHECK_LABEL, HERO_FACTS, INDUSTRIES, PRINCIPLES, SEASON_BAR } from "@/content/partners-offer";
import { ContactBlock } from "@/components/partners/ContactBlock";
import { getLocaleParam } from "@/lib/content";
import { buildMetadata } from "@/lib/metadata";
import { localizePath } from "@/i18n/routing";

type PageProps = { params: Promise<{ locale: string }> };

/**
 * Партнёрский лендинг (макет Codex 19.11.2026, решения владельца): первый экран,
 * аудитория и сезоны, как бренд встречает гостя, подборки по отраслям, контакт.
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
  const detail = localizePath(locale, "/partners/detail");
  const pointName = (id: string) => {
    const p = mapPoints.find((m) => m.id === id);
    return p ? `${p.name}${p.subtitle && p.name === "Парковка" ? ` ${p.subtitle}` : ""}` : id;
  };

  return (
    <div lang="ru" className="bg-[var(--paper)]">
      {/* ── Первый экран ── */}
      <section className="relative isolate overflow-hidden bg-[#1f2a33]" aria-labelledby="b2b-hero-title">
        <Image src="/images/partners/hero.webp" alt="Трасса тюбинга CHIMGAN DARBAZA на закате" fill priority sizes="100vw" className="-z-20 object-cover object-[50%_62%]" />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(18,29,37,0.92)_0%,rgba(18,29,37,0.72)_50%,rgba(18,29,37,0.3)_100%)]" />
        <div className={`${wrap} cd-rise flex min-h-[78vh] flex-col justify-end pb-12 pt-24 sm:pb-16`}>
          <h1 id="b2b-hero-title" className="max-w-3xl font-serif text-5xl font-bold leading-[1.02] text-white sm:text-6xl lg:text-7xl">
            Ваш бренд <em className="italic text-[var(--sun)]">на горном курорте</em>
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-white/85">
            Выберите из 13 локаций CHIMGAN DARBAZA. Дополните размещение QR-сценарием, контентом или цифровой акцией.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={`${detail}#map`} className={btnPrimary}>
              Выбрать точки на карте →
            </Link>
            <a href="#contacts" className="inline-flex items-center justify-center rounded-full border border-white/40 px-7 py-3.5 font-bold text-white transition hover:bg-white/10">
              Связаться с командой
            </a>
          </div>
          <dl className="mt-10 grid max-w-2xl grid-cols-3 gap-3 border-t border-white/15 pt-6">
            {HERO_FACTS.map((f) => (
              <div key={f.label}>
                <dt className="font-serif text-2xl font-bold text-white sm:text-4xl">{f.value}</dt>
                <dd className="mt-1 text-xs text-white/70 sm:text-sm">{f.label}</dd>
              </div>
            ))}
          </dl>
        </div>
        <style>{`.cd-rise { animation: cd-rise .7s ease both } @keyframes cd-rise { from { opacity: 0; transform: translateY(16px) } to { opacity: 1; transform: none } } @media (prefers-reduced-motion: reduce) { .cd-rise { animation: none } }`}</style>
      </section>

      {/* ── Аудитория и сезоны ── */}
      <section id="audience" className={`${wrap} scroll-mt-24 py-14 sm:py-20`}>
        <h2 className={h2}>Аудитория курорта</h2>
        <p className={lead}>Гость проводит на курорте 5–7 часов. Бренд можно встретить у въезда, по дороге к тюбингу и во время отдыха — в любой сезон.</p>

        <div className="mt-8 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.6fr)]">
          <div className="flex flex-col justify-between rounded-3xl bg-[#1f2a33] p-6 text-white sm:p-7">
            <p className="font-serif text-5xl font-bold leading-none">
              {AVG_CHECK_LABEL} <span className="font-sans text-xl font-semibold text-white/70">сум</span>
            </p>
            <p className="mt-3 text-sm text-white/75">средний чек гостя — аудитория, которая платит, а не только смотрит</p>
          </div>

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
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PRINCIPLES.map((p, i) => (
              <article key={p.title} className={`rounded-3xl p-6 shadow-[var(--shadow-card)] ${p.accent ? "bg-[#e3efe4]" : "bg-[var(--paper)]"}`}>
                <p className="font-serif text-4xl font-bold text-[var(--sun)]">0{i + 1}</p>
                <h3 className="mt-2 text-xl font-bold">{p.title}</h3>
                <p className="mt-2 text-[15px] leading-7 text-[var(--ink)]/75">{p.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ── Подборки по отраслям ── */}
      <section id="industries" className={`${wrap} scroll-mt-24 py-14 sm:py-20`}>
        <h2 className={h2}>Подборки по отраслям</h2>
        <p className={lead}>Выберите свою отрасль: откроется карта с подходящими точками и идеями — что именно бренд вашей отрасли делает в каждой из них.</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {INDUSTRIES.map((ind) => (
            <Link
              key={ind.key}
              href={`${detail}?industry=${ind.key}#map`}
              className="group flex flex-col rounded-3xl border border-[var(--line)] bg-white p-5 transition hover:-translate-y-1 hover:border-[var(--sun)] hover:shadow-[var(--shadow-card-hover)]"
            >
              <h3 className="font-serif text-3xl font-bold">{ind.title}</h3>
              <p className="mt-2 text-sm font-bold leading-snug">{ind.purpose}</p>
              <ul className="mt-3 flex-1 space-y-1 text-sm text-[var(--ink)]/70">
                {ind.picks.map((p) => (
                  <li key={p.point} className="flex gap-2">
                    <span aria-hidden className="text-[var(--sun-dark)]">•</span>
                    {pointName(p.point)}
                  </li>
                ))}
              </ul>
              <span className="mt-4 text-sm font-bold text-[var(--sun-dark)] group-hover:underline">Смотреть на карте →</span>
            </Link>
          ))}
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
