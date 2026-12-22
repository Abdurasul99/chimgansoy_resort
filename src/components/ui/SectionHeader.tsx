import { SplitReveal } from "@/components/motion/SplitReveal";

type SectionHeaderProps = {
  eyebrow?: string;
  title: string;
  text?: string;
  align?: "left" | "center";
  /** Курсив — по умолчанию да: «Ночь в горах» говорит курсивом зимнего экрана. */
  italic?: boolean;
  className?: string;
};

/**
 * Заголовок раздела «Ночи в горах» (редизайн 02.12.2026).
 *
 * Надзаголовок — с мерцающей звёздочкой, заголовок проявляется по словам из
 * размытия (SplitReveal, framer-motion), под ним вырастает золотой росчерк —
 * его раскрывает тот же ScrollObserver, что и остальные блоки (.motion-reveal).
 */
export function SectionHeader({ eyebrow, title, text, align = "left", italic = true, className = "" }: SectionHeaderProps) {
  const center = align === "center";
  return (
    <div className={`${center ? "mx-auto text-center" : ""} max-w-3xl ${className}`}>
      {eyebrow ? (
        <p className={`night-eyebrow mb-4 ${center ? "justify-center" : ""}`}>
          <svg viewBox="0 0 24 24" aria-hidden="true" className="night-eyebrow-star">
            <path d="M12 2l1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8z" />
          </svg>
          {eyebrow}
        </p>
      ) : null}
      <h2
        className={`font-serif text-[clamp(2.3rem,5.2vw,3.8rem)] font-semibold leading-[1.04] tracking-tight text-[var(--ink)]${italic ? " italic" : ""}`}
      >
        <SplitReveal text={title} />
      </h2>
      <span aria-hidden="true" className={`night-flourish motion-reveal ${center ? "mx-auto" : ""}`} />
      {text ? <p className="motion-reveal mt-5 text-base leading-7 text-[var(--muted)] sm:text-lg">{text}</p> : null}
    </div>
  );
}
