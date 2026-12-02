"use client";

import { MotionConfig, motion } from "framer-motion";
import type { CSSProperties } from "react";

/**
 * Текст, который проявляется по словам или по буквам: из размытия, снизу,
 * один раз — когда попал на экран (редизайн «Ночь в горах», 02.12.2026,
 * владелец: «анимации, чтобы сверкало на глаз»).
 *
 * Для экранного диктора и поиска — целая строка (sr-only), кусочки скрыты.
 * «Уменьшить движение» — через MotionConfig reducedMotion="user": framer
 * сам убирает сдвиг и размытие, остаётся мягкое появление. Условие в
 * разметке от useReducedMotion здесь нельзя — разошлась бы гидратация.
 */
type Props = {
  text: string;
  by?: "word" | "char";
  /** Задержка первой части, сек. */
  delay?: number;
  /** Шаг между частями, сек. */
  stagger?: number;
  className?: string;
  style?: CSSProperties;
  /** Анимировать сразу при загрузке (первый экран), а не по прокрутке. */
  immediate?: boolean;
};

const EASE = [0.16, 1, 0.3, 1] as const;

export function SplitReveal({ text, by = "word", delay = 0, stagger, className, style, immediate = false }: Props) {
  const parts = by === "char" ? Array.from(text) : text.split(/(\s+)/);
  const step = stagger ?? (by === "char" ? 0.035 : 0.07);
  const shown = { opacity: 1, y: 0, filter: "blur(0px)" };
  let i = 0;
  return (
    <MotionConfig reducedMotion="user">
      <span className={className} style={style}>
        {/* Целая строка — для диктора и поиска; анимированные кусочки скрыты. */}
        <span className="sr-only">{text}</span>
        {parts.map((part, k) => {
          if (/^\s+$/.test(part)) return <span key={k}> </span>;
          const n = i++;
          return (
            <motion.span
              key={k}
              aria-hidden="true"
              className="inline-block whitespace-pre will-change-[transform,opacity]"
              initial={{ opacity: 0, y: by === "char" ? "0.45em" : "0.6em", filter: "blur(8px)" }}
              {...(immediate
                ? { animate: shown }
                : { whileInView: shown, viewport: { once: true, amount: 0.7 } })}
              transition={{ duration: by === "char" ? 0.7 : 0.85, delay: delay + n * step, ease: EASE }}
            >
              {part}
            </motion.span>
          );
        })}
      </span>
    </MotionConfig>
  );
}
