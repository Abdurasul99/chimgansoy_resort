import type { ReactNode } from "react";
import { BookingWidget } from "@/components/sections/BookingWidget";
import type { Locale } from "@/i18n/config";
import { NewYearStage } from "./NewYearStage";
import "./new-year.css";

/** Число не рвётся между строками: «50 000». */
const solid = (s: string) => s.replace(/(\d) (?=\d)/g, "$1\u00a0");

type DockLink = { href: string; icon: ReactNode; label: string; hint: string };

/**
 * Новогодний первый экран (28.12.2026 – 02.01.2027). «2027» поднимается из-за
 * хребта, как солнце: чем ближе полночь, тем выше; в 00:00 по Ташкенту —
 * целиком, с салютом. Чимган и домики A-frame — кадр по настоящему снимку курорта
 * (зима и вечерний свет дорисованы), небо вырезано (aframe-winter-*.avif), отсюда глубина: цифры и салют —
 * за горой, курорт — перед ними.
 *
 * Виден по data-newyear на <html> (new-year.css). Внизу — то же бронирование
 * и те же ссылки, что на обычном первом экране.
 */
export function NewYearHero({
  locale,
  promo,
  links,
}: {
  locale: Locale;
  promo: { badge: string; title: string; hint: string } | null;
  links: DockLink[];
}) {
  return (
    <section className="ny-hero" data-hero-fx aria-label={{ ru: "Главный экран", uz: "Boş ekran", en: "Welcome" }[locale]}>
      <NewYearStage locale={locale} />
      <div className="ny-dock">
        <div className={`ny-links${promo ? "" : " ny-links--pair"}`}>
          {promo && (
            <a href="#offers" data-hero-promo className="ny-link ny-link--promo btn-press">
              <span className="ny-link__badge">{promo.badge}</span>
              <span className="ny-link__text">
                <b>{promo.title}</b>
                <small>{solid(promo.hint)}</small>
              </span>
            </a>
          )}
          {links.map((l) => (
            <a key={l.href} href={l.href} className="ny-link btn-press">
              <span className="ny-link__icon">{l.icon}</span>
              <span className="ny-link__text">
                <b>{l.label}</b>
                <small>{solid(l.hint)}</small>
              </span>
            </a>
          ))}
        </div>
        <BookingWidget locale={locale} variant="bar" />
      </div>
    </section>
  );
}
