"use client";

import { Fragment, useRef, type CSSProperties, type ReactNode } from "react";
import { isLongTitle, longestWord } from "@/lib/title-lines";
import { MotionConfig, motion, useMotionValue, useSpring } from "framer-motion";

const EASE = [0.16, 1, 0.3, 1] as const;

/**
 * Крупный заголовок сцены: слова выезжают из-под маски, когда доходят до
 * экрана. Строки — через \n; вторая и дальше — курсивом и золотом.
 * Диктору и поиску — целая строка, кусочки скрыты.
 */
export function RevealTitle({
  text,
  className = "sc-display",
  as = "h2",
  id,
}: {
  text: string;
  className?: string;
  as?: "h2" | "h3" | "p";
  id?: string;
}) {
  const Tag = motion[as];
  const lines = text.split("\n");
  let n = 0;
  return (
    <MotionConfig reducedMotion="user">
      <Tag
        id={id}
        className={`${className}${isLongTitle(text) ? " sc-title--long" : ""}`}
        style={{ "--w": longestWord(text) } as CSSProperties}
        initial="hide"
        whileInView="show"
        viewport={{ once: true, margin: "-12% 0px" }}
      >
        <span className="sr-only">{lines.join(" ")}</span>
        {lines.map((line, li) => (
          <span key={`${li}-${line}`} aria-hidden="true" className={li ? "sc-it sc-reveal-line" : "sc-reveal-line"}>
            {line.split(" ").map((w, wi, arr) => {
              const i = n++;
              return (
                <Fragment key={`${wi}-${w}`}>
                  <span className="sc-reveal-mask">
                    <motion.span
                      className="sc-reveal-word"
                      variants={{
                        hide: { y: "112%", rotate: 4 },
                        show: { y: "0%", rotate: 0, transition: { duration: 1.1, delay: i * 0.07, ease: EASE } },
                      }}
                    >
                      {w}
                    </motion.span>
                  </span>
                  {wi < arr.length - 1 ? " " : null}
                </Fragment>
              );
            })}
          </span>
        ))}
      </Tag>
    </MotionConfig>
  );
}

/** Кнопка слегка тянется к курсору — только мышь. */
export function Magnetic({ children, strength = 0.28 }: { children: ReactNode; strength?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const x = useSpring(mx, { stiffness: 220, damping: 16, mass: 0.4 });
  const y = useSpring(my, { stiffness: 220, damping: 16, mass: 0.4 });
  return (
    <motion.span
      ref={ref}
      className="sc-magnetic"
      style={{ x, y }}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse" || !ref.current) return;
        const r = ref.current.getBoundingClientRect();
        mx.set((e.clientX - (r.left + r.width / 2)) * strength);
        my.set((e.clientY - (r.top + r.height / 2)) * strength);
      }}
      onPointerLeave={() => {
        mx.set(0);
        my.set(0);
      }}
    >
      {children}
    </motion.span>
  );
}

export function ArrowDown() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 5v14M6 13l6 6 6-6" />
    </svg>
  );
}

export function ArrowRight() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}
