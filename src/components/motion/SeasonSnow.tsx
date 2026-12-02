"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/**
 * Снегопад поверх всего сайта — только в зимний сезон (data-season="winter",
 * src/lib/winter-palette.ts). Один холст на окно, ~1 снежинка на 16 000 px²
 * (не больше 64), касаниям не мешает, в фоновой вкладке стоит. При «уменьшить
 * движение» холста нет. Снежинки мелкие и полупрозрачные: украшение, а не
 * помеха чтению.
 */
export function SeasonSnow() {
  const ref = useRef<HTMLCanvasElement>(null);
  // На зимнем экране свой снег (небо и шар), на партнёрских страницах — не
  // наш стиль: там холст прячется, но не размонтируется.
  const pathname = usePathname() ?? "";
  const off = /\/novyi-god$|(^|\/)(partners|adminpartners)(\/|$)/.test(pathname);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const winter = document.documentElement.getAttribute("data-season") === "winter";
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const ctx = c.getContext("2d");
    if (!winter || reduce || !ctx) {
      c.style.display = "none";
      return;
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    type Flake = { x: number; y: number; r: number; s: number; w: number; a: number };
    let W = 0;
    let H = 0;
    let raf = 0;
    let last = 0;
    const flakes: Flake[] = [];
    const make = (anywhere: boolean): Flake => ({
      x: Math.random() * W,
      y: anywhere ? Math.random() * H : -6,
      r: 0.6 + Math.random() * 1.8,
      s: 0.3 + Math.random() * 0.65,
      w: Math.random() * 6.283,
      a: 0.25 + Math.random() * 0.45,
    });
    const size = () => {
      W = window.innerWidth;
      H = window.innerHeight;
      c.width = Math.round(W * dpr);
      c.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.min(64, Math.round((W * H) / 16000));
      while (flakes.length < n) flakes.push(make(true));
      flakes.length = n;
    };
    const frame = (t: number) => {
      raf = requestAnimationFrame(frame);
      const dt = last ? Math.min(50, t - last) : 16;
      last = t;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "#ffffff";
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.y += f.s * dt * 0.05 * (1 + f.r * 0.3);
        f.w += dt * 0.001;
        f.x += Math.sin(f.w) * 0.3 * f.s;
        if (f.y > H + 6) {
          flakes[i] = make(false);
          continue;
        }
        if (f.x > W + 6) f.x = -6;
        else if (f.x < -6) f.x = W + 6;
        ctx.globalAlpha = f.a;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, 6.283);
        ctx.fill();
      }
    };
    const start = () => {
      if (!raf) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    };
    const stop = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };
    const onVis = () => (document.hidden ? stop() : start());
    size();
    window.addEventListener("resize", size);
    document.addEventListener("visibilitychange", onVis);
    // Снег начинается чуть позже первой отрисовки — не спорит с загрузкой.
    const t = window.setTimeout(() => {
      c.style.opacity = "1";
      start();
    }, 900);
    return () => {
      window.clearTimeout(t);
      stop();
      window.removeEventListener("resize", size);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-40 h-full w-full opacity-0 transition-opacity duration-[1600ms]${off ? " invisible" : ""}`}
    />
  );
}
