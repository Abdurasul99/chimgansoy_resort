"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useTransform, type MotionValue } from "framer-motion";
import type { DayView } from "@/lib/home-scenes";
import { ArrowRight, Magnetic, RevealTitle } from "./Reveal";
import { scrollToY } from "./ScenesProvider";
import { useProgress } from "./use-progress";

type Stop = DayView["stops"][number];

/** На сервере useLayoutEffect предупреждает — там измерять нечего. */
const useMeasure = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * «Один день в горах» — день на курорте горизонтальной лентой. Секция
 * прилипает, а прокрутка ведёт сразу всё: карточки едут влево, небо меняется
 * от утра к ночи, по дуге идёт солнце, к концу всходит луна; внизу — шкала
 * дня, по точкам можно перейти к любой части.
 *
 * «Уменьшить движение» (scenes.css) — обычная лента, которую листают вбок.
 */
export function DayStrip({ view }: { view: DayView }) {
  const { copy, stops } = view;
  const ref = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [dist, setDist] = useState(0);
  const [marks, setMarks] = useState<number[]>(() => stops.map((_, i) => (i + 1) / (stops.length + 1)));

  // Ширина ленты и где в прогрессе стоит центр каждой карточки.
  useMeasure(() => {
    const measure = () => {
      const el = track.current;
      if (!el) return;
      const view = document.documentElement.clientWidth;
      const d = Math.max(0, el.scrollWidth - view);
      setDist(d);
      const cards = Array.from(el.querySelectorAll<HTMLElement>(".sc-stop"));
      if (d > 0 && cards.length) {
        setMarks(
          cards.map((c) => {
            const center = c.offsetLeft + c.offsetWidth / 2 - view / 2;
            return Math.min(1, Math.max(0, 0.04 + 0.96 * (center / d)));
          }),
        );
      }
    };
    measure();
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    if (track.current) ro?.observe(track.current);
    window.addEventListener("resize", measure);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  const p = useProgress(ref, ["start start", "end end"]);
  // Первые 4 % прокрутки лента стоит: заголовок успевают прочитать.
  const x = useTransform(p, [0.04, 1], [0, -dist]);
  const ghostX = useTransform(p, [0, 1], ["0%", "-30%"]);

  const morning = useTransform(p, [0, 0.12, 0.28], [1, 1, 0]);
  const noon = useTransform(p, [0.12, 0.3, 0.48, 0.6], [0, 1, 1, 0]);
  const dusk = useTransform(p, [0.5, 0.66, 0.78, 0.88], [0, 1, 1, 0]);
  const night = useTransform(p, [0.78, 0.92], [0, 1]);

  // Солнце идёт по дуге за первые 80 % ленты, луна всходит в конце.
  const arc = (t: number) => `${(1 - Math.sin(Math.PI * t)) * 100}%`;
  const sunT = useTransform(p, [0.02, 0.8], [0, 1]);
  const sunLeft = useTransform(sunT, (t) => `${6 + 88 * t}%`);
  const sunTop = useTransform(sunT, arc);
  const sunOpacity = useTransform(p, [0.72, 0.82], [1, 0]);
  const sunColor = useTransform(p, [0, 0.35, 0.68, 0.8], ["#ffd9a0", "#fff4d6", "#ff9a5a", "#ff6a3d"]);
  const moonT = useTransform(p, [0.8, 1], [0, 0.36]);
  const moonLeft = useTransform(moonT, (t) => `${6 + 88 * t}%`);
  const moonTop = useTransform(moonT, arc);
  const moonOpacity = useTransform(p, [0.8, 0.88], [0, 1]);

  const goTo = (m: number) => {
    const el = ref.current;
    if (!el) return;
    scrollToY(el.getBoundingClientRect().top + window.scrollY + m * (el.offsetHeight - window.innerHeight));
  };

  const ghost = copy.title.replace("\n", " ");

  return (
    <section className="sc sc-day" id="day" ref={ref} style={{ height: `calc(100vh + ${dist}px)` }}>
      <div className="sc-day-sticky">
        <div className="sc-sky" aria-hidden="true">
          <motion.i className="sc-sky-morning" style={{ opacity: morning }} />
          <motion.i className="sc-sky-noon" style={{ opacity: noon }} />
          <motion.i className="sc-sky-dusk" style={{ opacity: dusk }} />
          <motion.i className="sc-sky-night" style={{ opacity: night }} />
        </div>

        <div className="sc-arc" aria-hidden="true">
          <svg viewBox="0 0 100 20" preserveAspectRatio="none">
            <path d="M6 20 Q50 -20 94 20" />
          </svg>
          <motion.span className="sc-sun" style={{ left: sunLeft, top: sunTop, opacity: sunOpacity, backgroundColor: sunColor }} />
          <motion.span className="sc-moon" style={{ left: moonLeft, top: moonTop, opacity: moonOpacity }} />
        </div>

        <motion.div className="sc-ghost" style={{ x: ghostX }} aria-hidden="true">
          {ghost} · {ghost} ·
        </motion.div>

        <motion.div className="sc-day-track" ref={track} style={{ x }}>
          <div className="sc-day-intro">
            <p className="sc-eyebrow">{copy.eyebrow}</p>
            <RevealTitle text={copy.title} />
            <p className="sc-lead">{copy.lead}</p>
            <span className="sc-day-hint" aria-hidden="true">
              {copy.hint} <i>→</i>
            </span>
          </div>
          {stops.map((d, i) => (
            <StopCard key={d.id} stop={d} index={i} p={p} mark={marks[i] ?? 0.5} onFocus={() => goTo(marks[i] ?? 0)} />
          ))}
          <div className="sc-day-end">
            <p className="sc-day-end-title">
              {copy.end.split("\n").map((l, i) => (
                <span key={l} className={i ? "sc-it" : ""}>
                  {l}
                </span>
              ))}
            </p>
            <div className="sc-day-end-links">
              <Magnetic>
                <a className="sc-btn sc-btn-gold" href="#bron" data-loc="day">
                  {copy.stay}
                  <ArrowRight />
                </a>
              </Magnetic>
              <Link className="sc-text-link" href={view.servicesHref} prefetch={false}>
                {copy.services}
              </Link>
            </div>
          </div>
        </motion.div>

        <Timeline stops={stops} p={p} marks={marks} onGo={goTo} />
      </div>
    </section>
  );
}

function StopCard({
  stop,
  index,
  p,
  mark,
  onFocus,
}: {
  stop: Stop;
  index: number;
  p: MotionValue<number>;
  mark: number;
  onFocus: () => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  // Кадр-заставку ролика браузер качает сразу, как бы далеко внизу тот ни был,
  // — поэтому адреса появляются, когда лента уже близко.
  const [close, setClose] = useState(false);

  // Кадр внутри рамки едет медленнее рамки — глубина; карточка в центре
  // экрана чуть крупнее и ярче.
  const imgX = useTransform(p, [mark - 0.3, mark + 0.3], ["6%", "-6%"]);
  const near = useTransform(p, [mark - 0.16, mark, mark + 0.16], [0, 1, 0]);
  const scale = useTransform(near, [0, 1], [0.95, 1]);
  const dim = useTransform(near, [0, 1], [0.42, 0]);

  const film = Boolean(stop.video);
  useEffect(() => {
    if (!film) return;
    const day = video.current?.closest("section");
    if (!day || typeof IntersectionObserver === "undefined") {
      const id = requestAnimationFrame(() => setClose(true));
      return () => cancelAnimationFrame(id);
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        setClose(true);
        io.disconnect();
      },
      { rootMargin: "100% 0px" },
    );
    io.observe(day);
    return () => io.disconnect();
  }, [film]);

  useEffect(() => {
    const v = video.current;
    if (!close || !v || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) v.play().catch(() => {});
      else v.pause();
    });
    io.observe(v);
    return () => io.disconnect();
  }, [close]);

  return (
    <motion.article className={`sc-stop sc-stop--${stop.shape} ${index % 2 ? "sc-stop--low" : "sc-stop--high"}`} style={{ scale }}>
      <header className="sc-stop-phase">
        <span className="sc-stop-num" aria-hidden="true">
          {String(index + 1).padStart(2, "0")}
        </span>
        <b>{stop.phase}</b>
        {stop.time ? <em>{stop.time}</em> : null}
      </header>
      <div className="sc-stop-media">
        {stop.video ? (
          <motion.video
            ref={video}
            src={close ? stop.video.src : undefined}
            poster={close ? stop.video.poster : undefined}
            aria-label={stop.alt}
            muted
            loop
            playsInline
            preload="none"
            style={{ x: imgX }}
          />
        ) : (
          <motion.img
            src={stop.src}
            srcSet={stop.srcSet}
            sizes={stop.sizes}
            alt={stop.alt}
            loading="lazy"
            decoding="async"
            style={{ x: imgX, objectPosition: stop.position }}
          />
        )}
        <motion.i className="sc-stop-dim" style={{ opacity: dim }} />
        {stop.note ? <small className="sc-stop-note">{stop.note}</small> : null}
      </div>
      <div className="sc-stop-body">
        <h3>{stop.title}</h3>
        <p>{stop.text}</p>
        <div className="sc-stop-chips">
          {stop.chips.map((c) => (
            <span key={c}>{c}</span>
          ))}
          {stop.gold.map((g) => (
            <span key={g} className="sc-gold">
              {g}
            </span>
          ))}
        </div>
        {stop.link ? (
          <Link className="sc-stop-link" href={stop.link.href} prefetch={false} onFocus={(e) => e.currentTarget.matches(":focus-visible") && onFocus()}>
            {stop.link.label}
            <ArrowRight />
          </Link>
        ) : null}
      </div>
    </motion.article>
  );
}

function Timeline({ stops, p, marks, onGo }: { stops: Stop[]; p: MotionValue<number>; marks: number[]; onGo: (m: number) => void }) {
  const [active, setActive] = useState(-1);
  useEffect(
    () =>
      p.on("change", (v) => {
        let a = -1;
        marks.forEach((m, i) => {
          if (v >= m - 0.05) a = i;
        });
        setActive(a);
      }),
    [p, marks],
  );
  return (
    <div className="sc-timeline">
      <div className="sc-tl-line">
        <motion.i style={{ scaleX: p }} />
      </div>
      {stops.map((d, i) => (
        <button
          key={d.id}
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          className={`sc-tl-stop${i <= active ? " sc-on" : ""}${i === active ? " sc-now" : ""}`}
          style={{ left: `${(marks[i] ?? 0) * 100}%` }}
          onClick={() => onGo(marks[i] ?? 0)}
        >
          <i />
          <span>{d.phase}</span>
        </button>
      ))}
    </div>
  );
}
