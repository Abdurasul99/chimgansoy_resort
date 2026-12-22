import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { OfferState } from "@/components/partners/OfferState";

import { BRAND_MIX, EARLY_PRICE } from "@/content/partners-offer";
import { ZoneMap } from "@/components/partners/ZoneMap";
import { PointDialog } from "@/components/partners/PointDialog";
import { RateSelector } from "@/components/partners/RateSelector";
import { ContactBlock } from "@/components/partners/ContactBlock";
import { getLocaleParam } from "@/lib/content";
import { isPartnersHost } from "@/lib/partners-host";
import { buildMetadata } from "@/lib/metadata";
import { localizePath } from "@/i18n/routing";

type PageProps = { params: Promise<{ locale: string }> };

/**
 * Зоны размещения и ставки — вторая страница партнёрского раздела (макет Codex
 * 19.11.2026): отрасль → карта → карточка точки → форматы и цены → прямой контакт.
 * Всё на одном состоянии (OfferState): выбранная отрасль и отмеченные зоны
 * доходят до сообщения менеджеру.
 *
 * Калькулятор ROMI (Workbench, Calculator, Memorandum) в коде сохранён, но не
 * показывается — см. SHOW_PRICING в partners-b2b.ts. noindex, как весь раздел.
 */
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const locale = await getLocaleParam(params);
  const t = "Зоны размещения и ставки — CHIMGAN DARBAZA";
  const d = "13 локаций горного курорта CHIMGAN DARBAZA: фото, ставки размещения, идеи для Digital и подборки по отраслям.";
  return buildMetadata(locale, { title: { ru: t, uz: t, en: t }, description: { ru: d, uz: d, en: d } }, "/partners/detail", { noindex: true });
}

const wrap = "mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8";
const h2 = "font-serif text-4xl font-bold leading-[1.05] text-[var(--ink)] sm:text-5xl";
const lead = "mt-3 max-w-3xl text-base leading-7 text-[var(--muted)]";

const NAV = [
  { href: "#map", label: "Зоны размещения" },
  { href: "#formats", label: "Цены" },
  { href: "#contacts", label: "Контакт" },
];

export default async function PartnersDetail({ params }: PageProps) {
  const locale = await getLocaleParam(params);
  const landing = locale === "ru" && isPartnersHost((await headers()).get("host"))
    ? "/ru/"
    : localizePath(locale, "/partners");

  return (
    <div lang="ru" className="bg-[var(--paper)]">
      <OfferState>
        <nav aria-label="Разделы страницы" className="sticky top-[4.5rem] z-40 hidden md:block border-b border-[var(--line)] bg-[var(--glass-bg-strong)] backdrop-blur">
          <div className={`${wrap} flex items-center gap-1 py-2`}>
            <Link href={landing} className="mr-2 hidden text-sm font-semibold text-[var(--muted)] hover:text-[var(--ink)] sm:block">
              ← О курорте
            </Link>
            {NAV.map((n) => (
              <a key={n.href} href={n.href} className="rounded-full px-4 py-2 text-sm font-semibold text-[var(--ink)]/75 transition hover:bg-[var(--surface-warm)] hover:text-[var(--ink)]">
                {n.label}
              </a>
            ))}
          </div>
        </nav>

        <section id="map" className={`${wrap} scroll-mt-36 py-12 sm:py-16`}>
          <h1 className={h2}>Доступные зоны размещения</h1>
          <p className={lead}>Выберите локацию на карте. В карточке — что здесь делает гость, какие есть направления для бренда, как зона выглядит в кадре и сколько стоит размещение.</p>
          <div className="mt-8">

            <ZoneMap />
          </div>
        </section>

        <section id="formats" className="scroll-mt-36 bg-[var(--surface)] py-12 sm:py-16">
          <div className={wrap}>
            <h2 className={h2}>Форматы и цены</h2>
            <p className={lead}>Начните с одной зоны, соберите несколько или обсудите размещение по всему курорту.</p>
            <aside className="mt-6 rounded-2xl border border-[var(--sun)] bg-[var(--sun)]/12 p-5 sm:p-6" aria-label={EARLY_PRICE.title}>
              <p className="flex flex-wrap items-center gap-3 font-serif text-3xl font-bold">{EARLY_PRICE.title} <span className="rounded-full bg-[var(--sun)] px-3 py-1 font-sans text-sm font-bold text-[var(--on-accent)]">{EARLY_PRICE.badge}</span></p>
              <p className="mt-2 max-w-3xl font-semibold leading-7">{EARLY_PRICE.text}</p>
              <p className="mt-1 max-w-3xl text-sm leading-6 text-[var(--ink)]/80">{EARLY_PRICE.terms}</p>
            </aside>
            <aside className="mt-3 rounded-2xl border border-[var(--line)] bg-white p-5 sm:p-6" aria-label={BRAND_MIX.title}>
              <p className="font-serif text-2xl font-bold">{BRAND_MIX.title}</p>
              <p className="mt-2 max-w-3xl leading-7">{BRAND_MIX.short} {BRAND_MIX.price}</p>
            </aside>
            <aside className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border border-[#a9d5e4] bg-[#e7f4f8] p-5 text-[#1f2a33] sm:p-6" aria-label="Бонусный сезон">
              <strong className="font-serif text-3xl">Зима 2028</strong>
              <p className="font-semibold">Бонусный сезон для партнёров</p>
            </aside>
            <div className="mt-8">
              <RateSelector />
            </div>
          </div>
        </section>

        <section id="contacts" className={`${wrap} scroll-mt-36 py-12 sm:py-16`}>
          <ContactBlock />
        </section>

        <PointDialog />
      </OfferState>
    </div>
  );
}
