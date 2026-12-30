"use client";

import { useRef, type ReactNode } from "react";
import { motion, useTransform } from "framer-motion";
import { useProgress } from "./use-progress";

/**
 * Первый экран страницы, который уезжает как в кино: при прокрутке кадр
 * отстаёт и приближается, текст поднимается и гаснет, снизу наплывает ночь.
 * Содержимое приходит с сервера — здесь только движение.
 */
export function PageHeroStage({ media, children, className = "", label }: { media: ReactNode; children: ReactNode; className?: string; label: string }) {
  const ref = useRef<HTMLElement>(null);
  const p = useProgress(ref, ["start start", "end start"]);
  const y = useTransform(p, [0, 1], ["0%", "20%"]);
  const scale = useTransform(p, [0, 1], [1, 1.14]);
  const veil = useTransform(p, [0.1, 1], [0, 0.8]);
  const textY = useTransform(p, [0, 1], ["0%", "-18%"]);
  const textOpacity = useTransform(p, [0.35, 0.9], [1, 0]);
  return (
    <section ref={ref} className={`sc-ph ${className}`} aria-label={label}>
      <motion.div className="sc-ph-media" style={{ y, scale }}>
        {media}
        <motion.div className="sc-ph-veil" style={{ opacity: veil }} />
      </motion.div>
      <motion.div className="sc-ph-in" style={{ y: textY, opacity: textOpacity }}>
        {children}
      </motion.div>
    </section>
  );
}
