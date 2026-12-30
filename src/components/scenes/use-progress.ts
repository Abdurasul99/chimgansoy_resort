"use client";

import { useScroll, useTransform, type MotionValue } from "framer-motion";
import type { RefObject } from "react";

type Offset = NonNullable<Parameters<typeof useScroll>[0]>["offset"];

/**
 * Прогресс прокрутки сцены, 0…1.
 *
 * framer-motion 12 отдаёт прокрутку браузеру (ScrollTimeline), и там всё, что
 * после последней точки, плывёт обратно к исходному виду: заголовок гаснет к
 * 30 % сцены, а к концу проявляется снова — поверх карточки домика. Пропуск
 * через функцию оставляет счёт за скриптом, и последняя точка держится.
 */
export function useProgress(target: RefObject<HTMLElement | null>, offset: Offset): MotionValue<number> {
  const { scrollYProgress } = useScroll({ target, offset });
  return useTransform(scrollYProgress, (v) => v);
}
