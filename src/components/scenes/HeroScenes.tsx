"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { NightSparkles } from "@/components/motion/NightSparkles";
import type { HeroView } from "@/lib/home-scenes";
import { ArrowDown, Magnetic } from "./Reveal";
import { Rise } from "./Rise";
import { useProgress } from "./use-progress";

const SCENE_MS = 7000;

export type HeroPill = { href: string; badge: string; title: string; hint: string };

const tick = (cb: () => void) => {
  const id = window.setInterval(cb, 15_000);
  return () => window.clearInterval(id);
};
const clockNow = () =>
  new Intl.DateTimeFormat("ru-RU", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Tashkent" }).format(new Date());

/**
 * Первый экран: вечер на курорте в нескольких кадрах, как сторис — полоски,
 * время и подпись. Прокрутка отодвигает кадр и гасит текст.
 *
 * eager=false, когда поверх стоит новогодний экран: тогда этот блок скрыт
 * (display:none), и грузить его кадры сразу — тратить трафик гостя зря.
 */
export function HeroScenes({ view, pills, eager }: { view: HeroView; pills: HeroPill[]; eager: boolean }) {
  const { copy, scenes } = view;
  const ref = useRef<HTMLElement>(null);
  const [state, setState] = useState({ idx: 0, was: -1, live: false });
  // Часы — только в браузере: у страницы на сервере минута другая.
  const clock = useSyncExternalStore(tick, clockNow, () => "");

  useEffect(() => {
    if (scenes.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let id = 0;
    // Остальные кадры — после загрузки страницы, чтобы не спорить с первым.
    const start = () => {
      setState((s) => ({ ...s, live: true }));
      id = window.setInterval(() => {
        // Не листаем, пока экрана не видно: вкладка скрыта, гость ниже или
        // наверху новогодняя сцена.
        const el = ref.current;
        if (document.hidden || !el?.clientHeight || el.getBoundingClientRect().bottom < 80) return;
        setState((s) => ({ idx: (s.idx + 1) % scenes.length, was: s.idx, live: true }));
      }, SCENE_MS);
    };
    const ready = document.readyState === "complete";
    if (ready) start();
    else window.addEventListener("load", start, { once: true });
    return () => {
      window.removeEventListener("load", start);
      window.clearInterval(id);
    };
  }, [scenes.length]);

  const scrollYProgress = useProgress(ref, ["start start", "end start"]);
  const mediaY = useTransform(scrollYProgress, [0, 1], ["0%", "24%"]);
  const mediaScale = useTransform(scrollYProgress, [0, 1], [1, 1.16]);
  const textY = useTransform(scrollYProgress, [0, 1], ["0%", "-34%"]);
  const textOpacity = useTransform(scrollYProgress, [0, 0.55], [1, 0]);
  const veil = useTransform(scrollYProgress, [0, 1], [0, 0.85]);

  // Мышь — лёгкий сдвиг кадра, как будто держишь камеру в руке.
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 40, damping: 18 });
  const sy = useSpring(my, { stiffness: 40, damping: 18 });
  const layerX = useTransform(sx, (v) => v * -18);
  const layerY = useTransform(sy, (v) => v * -12);

  const scene = scenes[state.idx];
  const letters = copy.line1.replace(/\s/g, "").length;

  return (
    <section
      ref={ref}
      className="sc sc-hero hero-std"
      aria-label={copy.place}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        mx.set(e.clientX / window.innerWidth - 0.5);
        my.set(e.clientY / window.innerHeight - 0.5);
      }}
    >
      <motion.div className="sc-hero-media" style={{ y: mediaY, scale: mediaScale }}>
        <motion.div className="sc-hero-layer" style={{ x: layerX, y: layerY }}>
          {scenes.map((s, i) => {
            if (i > 0 && !state.live) return null;
            const on = i === state.idx;
            const first = i === 0 && eager;
            return (
              <picture key={s.src} className={`sc-hero-pic${on ? " sc-on" : i === state.was ? " sc-was" : ""}`}>
                {s.phone ? <source media="(max-width: 639px)" srcSet={s.phone.srcSet ?? s.phone.src} sizes={s.phone.sizes} /> : null}
                <img
                  src={s.src}
                  srcSet={s.srcSet}
                  sizes={s.sizes}
                  alt={on ? s.alt : ""}
                  className="sc-hero-img"
                  style={{ "--pos": s.pos, "--pos-phone": s.posPhone } as CSSProperties}
                  loading={first ? "eager" : "lazy"}
                  fetchPriority={first ? "high" : "auto"}
                  decoding="async"
                />
              </picture>
            );
          })}
        </motion.div>
        <NightSparkles />
        <div className="sc-hero-flare" />
        <div className="sc-hero-shade" />
        <motion.div className="sc-hero-veil" style={{ opacity: veil }} />
      </motion.div>

      <motion.div className="sc-hero-in" style={{ y: textY, opacity: textOpacity }}>
        <h1>
          <span className="sc-kicker sc-in" style={{ "--d": "0.05s" } as CSSProperties}>
            <b>CHIMGAN DARBAZA</b> {copy.place}
          </span>
          <span className="sc-hero-title">
            <Rise text={copy.line1} from={4} />
            <Rise text={copy.line2} from={letters + 6} className="sc-it" />
          </span>
        </h1>
        <p className="sc-hero-sub sc-in" style={{ "--d": "0.75s" } as CSSProperties}>
          {copy.sub}
        </p>
        <div className="sc-hero-ctas sc-in" style={{ "--d": "0.95s" } as CSSProperties}>
          <Magnetic>
            <a className="sc-btn sc-btn-gold" href="#stay" data-loc="hero">
              {copy.choose}
              <ArrowDown />
            </a>
          </Magnetic>
          <a className="sc-btn sc-btn-glass" href="#bron" data-loc="hero">
            {copy.dates}
          </a>
        </div>
        {pills.length > 0 && (
          <div className="sc-hero-pills sc-in" style={{ "--d": "1.15s" } as CSSProperties}>
            {pills.map((p) => (
              <a key={p.href + p.title} href={p.href} className="sc-pill" data-hero-promo>
                <b>{p.badge}</b>
                <span>
                  <strong>{p.title}</strong>
                  <small>{p.hint}</small>
                </span>
              </a>
            ))}
          </div>
        )}
      </motion.div>

      <motion.div className="sc-hero-foot-wrap" style={{ opacity: textOpacity }}>
        <div className="sc-hero-foot sc-in" style={{ "--d": "1.3s" } as CSSProperties}>
          <div className="sc-scene-meta">
            <div className="sc-bars">
              {scenes.map((s, i) => (
                <button
                  key={s.src}
                  type="button"
                  className="sc-bar"
                  aria-label={s.label}
                  aria-current={i === state.idx ? "true" : undefined}
                  onClick={() => setState((st) => (st.idx === i ? st : { idx: i, was: st.idx, live: true }))}
                >
                  <i
                    key={i === state.idx ? `on-${state.live}` : "off"}
                    className={i < state.idx ? "sc-full" : i === state.idx ? (state.live ? "sc-run" : "sc-full") : ""}
                    style={{ animationDuration: `${SCENE_MS}ms` }}
                  />
                </button>
              ))}
            </div>
            <p className="sc-scene-label" key={state.idx}>
              {scene.time ? <b>{scene.time}</b> : null}
              {scene.label}
            </p>
          </div>
          <a className="sc-scroll-cue" href="#about">
            <span>{copy.scroll}</span>
            <i />
          </a>
          <p className={`sc-live${clock ? "" : " sc-live--wait"}`}>
            <span className="sc-dot" />
            <span className="sc-live-label">{copy.live} · </span>
            <b className="tabular-nums">{clock || "00:00"}</b>
          </p>
        </div>
      </motion.div>
    </section>
  );
}
