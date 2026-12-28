import { newYearGreeting, type GreetingPhase } from "@/content/new-year-greeting";
import type { Locale } from "@/i18n/config";

const PHASES: GreetingPhase[] = ["eve", "day"];

/**
 * Поздравление на месте заголовка главной, 31.12–02.01. Обе редакции — в
 * разметке, нужную показывает data-newyear (globals.css, «ПОЗДРАВЛЕНИЕ»).
 * Появляется на CSS, а не через SplitReveal: тот прячет текст до загрузки
 * скриптов, и на медленном телефоне поздравление пришло бы последним.
 * role=heading, а не второй <h1>: настоящий заголовок страницы остаётся в
 * коде для поиска, он только спрятан на три дня.
 */
export function HeroGreeting({ locale }: { locale: Locale }) {
  const copy = newYearGreeting[locale];
  return (
    <div className="ny-greeting">
      {PHASES.map((phase) => (
        <div key={phase} className={`ny-when ny-when--${phase}`}>
          <p
            role="heading"
            aria-level={1}
            className={`ny-when ny-when--${phase} ny-title font-serif font-bold text-white`}
            style={{ textShadow: "0 2px 30px rgba(0,0,0,0.45)" }}
          >
            <span className="motion-rise block">{copy.title[phase][0]}</span>{" "}
            <span className="motion-rise hero-gold block text-[var(--sun)]" style={{ animationDelay: "160ms" }}>
              {copy.title[phase][1]}
            </span>
          </p>
          <p
            className="motion-rise mt-7 max-w-lg text-[1.1rem] leading-[1.7] text-white/90 sm:text-[1.2rem]"
            style={{ animationDelay: "320ms", textShadow: "0 1px 14px rgba(0,0,0,0.5)" }}
          >
            {copy.wish[phase]}
          </p>
        </div>
      ))}
      <p
        className="motion-rise mt-5 font-serif text-[1.35rem] italic text-[var(--sun)]"
        style={{ animationDelay: "420ms", textShadow: "0 1px 14px rgba(0,0,0,0.5)" }}
      >
        {copy.sign}
      </p>
    </div>
  );
}
