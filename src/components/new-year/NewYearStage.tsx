"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { NEW_YEAR, newYearGreeting, unitForm, type NewYearPhase } from "@/content/new-year-greeting";
import type { Locale } from "@/i18n/config";
import { refreshNewYear, syncClock, untilNewYear } from "@/lib/new-year-greeting";
import { NewYearFireworks, type FireworksHandle } from "./NewYearFireworks";

const PHASES: NewYearPhase[] = ["count", "eve", "day"];
const DAY = 24 * 3600 * 1000;

/** Насколько «2027» вышло из-за хребта: 0 — спрятано, 1 — целиком. */
function riseAt(left: number): number {
  if (left <= 0) return 1;
  return 0.68 - 0.18 * Math.min(1, left / (4 * DAY));
}

function Digit({ value }: { value: number }) {
  return (
    <span className="ny-digit">
      <span style={{ transform: `translateY(${-value * 10}%)` }}>
        {Array.from({ length: 10 }, (_, d) => (
          <i key={d}>{d}</i>
        ))}
      </span>
    </span>
  );
}

/** Сцена новогоднего первого экрана: слои, отсчёт и переход в полночь. */
export function NewYearStage({ locale }: { locale: Locale }) {
  const copy = newYearGreeting[locale];
  const root = useRef<HTMLDivElement>(null);
  const sky = useRef<FireworksHandle>(null);
  const [left, setLeft] = useState<number | null>(null);

  const tick = useCallback(() => {
    const el = root.current;
    const html = document.documentElement;
    if (!el || !html.hasAttribute("data-newyear")) return;
    const ms = untilNewYear();
    const was = html.getAttribute("data-newyear");
    const phase = refreshNewYear();
    el.style.setProperty("--rise", riseAt(ms).toFixed(3));
    setLeft(Math.max(0, ms));
    if (phase === "day" && was && was !== "day") {
      // Полночь наступила на глазах у гостя.
      el.setAttribute("data-midnight", "");
      sky.current?.salvo(14);
    }
  }, []);

  useEffect(() => {
    let timer = 0;
    let off = false;
    const loop = () => {
      window.clearTimeout(timer);
      tick();
      // Ровно на смене секунды: оба знака времени живут по одним часам.
      timer = window.setTimeout(loop, (((untilNewYear() % 1000) + 1000) % 1000) + 12);
    };
    // Фазу после сверки меняем до tick(): поправка часов — не наступившая
    // полночь, салюта за неё нет.
    const sync = () =>
      syncClock().then(() => {
        if (off || document.hidden) return;
        refreshNewYear();
        loop();
      });
    loop();
    sync();
    const onVisible = () => {
      window.clearTimeout(timer);
      if (document.hidden) return;
      loop();
      sync();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      off = true;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [tick]);

  // Глубина: слои сдвигаются за курсором, а на телефоне — за прокруткой.
  useEffect(() => {
    const el = root.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let tx = 0;
    let x = 0;
    let ty = 0;
    let y = 0;
    const step = () => {
      x += (tx - x) * 0.07;
      y += (ty - y) * 0.12;
      el.style.setProperty("--mx", x.toFixed(3));
      el.style.setProperty("--my", y.toFixed(3));
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.002 ? requestAnimationFrame(step) : 0;
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(step);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      tx = (e.clientX / window.innerWidth) * 2 - 1;
      wake();
    };
    const onScroll = () => {
      ty = Math.min(1, window.scrollY / window.innerHeight);
      wake();
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const s = Math.ceil((left ?? 0) / 1000);
  const parts = [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60];
  const final = left !== null && s > 0 && s <= 10;

  return (
    <div ref={root} className="ny-stage" data-final={final ? "" : undefined}>
      <div className="ny-scene" aria-hidden="true">
        <div className="ny-sky" />
        <div className="ny-sky ny-sky--night" />
        <div className="ny-stars" />
        <div className="ny-stars ny-stars--b" />
        <div className="ny-dawn" />
        <div className="ny-par ny-par--year">
          <div className="ny-year">{NEW_YEAR}</div>
        </div>
        <NewYearFireworks ref={sky} />
        <div className="ny-par ny-par--ridge">
          <div className="ny-ridge" />
          <div className="ny-ridge ny-ridge--lights" />
        </div>
        <div className="ny-flash" />
      </div>

      <div className="ny-top">
        {PHASES.map((p) => (
          <p key={p} role="heading" aria-level={1} className={`ny-title ny-when ny-when--${p} font-serif`}>
            {copy.title[p]}
          </p>
        ))}
        <p className="ny-wish ny-when ny-when--day">{copy.wish}</p>

        <div className="ny-timer" role="timer" aria-live="off" data-ready={left === null ? undefined : ""}>
          <div className="ny-units">
            {parts.map((n, i) =>
              // Последний день — без нулей на месте дней.
              i === 0 && n === 0 && left !== null ? null : (
                <span key={i} className={`ny-unit${i === 3 ? " ny-unit--sec" : ""}`}>
                  <span className="ny-num font-serif" aria-hidden="true">
                    {(i === 0 ? String(n) : String(n).padStart(2, "0")).split("").map((d, k) => (
                      <Digit key={k} value={Number(d)} />
                    ))}
                  </span>
                  <span className="sr-only">{n}</span>
                  <span className="ny-label">{unitForm(locale, i, n)}</span>
                </span>
              ),
            )}
          </div>
          <p className="ny-caption">{copy.caption}</p>
        </div>
      </div>
      {final && (
        <div className="ny-final font-serif" aria-hidden="true">
          <span key={s}>{s}</span>
        </div>
      )}
    </div>
  );
}
