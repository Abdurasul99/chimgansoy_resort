"use client";

import { useEffect, useRef } from "react";
import { refreshNewYearGreeting } from "@/lib/new-year-greeting";

/** Золото и лёд сайта: салют в тех же цветах, что гирлянда и заголовок. */
const COLORS = ["#ffd27a", "#ffe9bd", "#ff9d84", "#a9d8ff"];
const DAY = 24 * 3600 * 1000;
const TASHKENT = 5 * 3600 * 1000;

type Rocket = { x: number; y: number; y0: number; ty: number; t: number; dur: number; color: string };
type Spark = { x: number; y: number; vx: number; vy: number; age: number; life: number; color: string };

/**
 * Салют в небе первого экрана, 31.12–02.01. Залп после заставки, дальше —
 * одиночные раз в несколько секунд. Рисует, только пока первый экран виден и
 * вкладка открыта; при «уменьшить движение» не запускается.
 *
 * Здесь же смена поздравления на открытой странице: в полночь по Ташкенту
 * «С наступающим» становится «С Новым годом», с большим залпом.
 */
export function HeroFireworks() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const html = document.documentElement;
    const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const ctx = calm ? null : canvas.getContext("2d");

    let W = 0;
    let H = 0;
    let raf = 0;
    let last = 0;
    let next = 0;
    let queue = 5; // ракет в залпе
    let inView = true;
    const rockets: Rocket[] = [];
    const sparks: Spark[] = [];

    const size = () => {
      if (!ctx) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      canvas.width = Math.round(W * ratio);
      canvas.height = Math.round(H * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    };

    const launch = () => {
      const x = W * (0.1 + Math.random() * 0.8);
      rockets.push({
        x,
        y: H,
        y0: H,
        ty: H * (0.14 + Math.random() * 0.3),
        t: 0,
        dur: 0.9 + Math.random() * 0.3,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
      });
    };

    const burst = (r: Rocket) => {
      const n = W < 640 ? 46 : 84;
      const reach = Math.min(1, 0.45 + W / 2200);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + Math.random() * 0.15;
        const v = (90 + Math.random() * 230) * reach;
        sparks.push({
          x: r.x,
          y: r.ty,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          age: 0,
          life: 1.5 + Math.random() * 1.1,
          color: i % 5 === 0 ? "#ffffff" : r.color,
        });
      }
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!ctx) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
      last = now;

      // Пока идёт заставка с логотипом, салют ждёт — под ней его не видно.
      if (!html.hasAttribute("data-intro") && now >= next) {
        launch();
        queue = Math.max(0, queue - 1);
        next = now + (queue ? 380 + Math.random() * 260 : 3200 + Math.random() * 2600);
      }

      // Прошлый кадр не стирается, а гаснет — отсюда хвосты у искр.
      ctx.globalCompositeOperation = "destination-out";
      ctx.globalAlpha = 1;
      ctx.fillStyle = `rgba(0,0,0,${Math.min(1, dt * 7)})`;
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";
      ctx.lineWidth = 2.4;
      ctx.lineCap = "round";

      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.t += dt;
        const k = Math.min(1, r.t / r.dur);
        const from = r.y;
        r.y = r.y0 + (r.ty - r.y0) * (1 - Math.pow(1 - k, 2.4));
        ctx.globalAlpha = 0.7 * (1 - k * 0.6);
        ctx.fillStyle = "#ffe2a8";
        ctx.fillRect(r.x - 1, r.y, 2, Math.max(4, from - r.y));
        if (k >= 1) {
          rockets.splice(i, 1);
          burst(r);
        }
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.age += dt;
        if (s.age >= s.life) {
          sparks.splice(i, 1);
          continue;
        }
        const drag = Math.pow(0.32, dt);
        s.vx *= drag;
        s.vy = s.vy * drag + 42 * dt;
        const px = s.x;
        const py = s.y;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        const fade = 1 - s.age / s.life;
        ctx.globalAlpha = fade * fade;
        // Отрезок, а не точка: на медленном телефоне хвост не рвётся в пунктир.
        ctx.strokeStyle = s.color;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(s.x, s.y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };

    const sync = () => {
      const on = !!ctx && inView && !document.hidden && html.hasAttribute("data-newyear");
      if (on && !raf) {
        size(); // пока атрибута не было, холст был скрыт и без размеров
        last = 0;
        raf = requestAnimationFrame(frame);
      } else if (!on && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
        rockets.length = 0;
        sparks.length = 0;
        ctx?.clearRect(0, 0, W, H);
      }
    };

    const refresh = () => {
      const was = html.getAttribute("data-newyear");
      if (refreshNewYearGreeting() !== was) {
        queue = 9;
        next = 0;
      }
      sync();
    };

    let midnight = 0;
    const arm = () => {
      const left = DAY - ((Date.now() + TASHKENT) % DAY);
      midnight = window.setTimeout(() => {
        refresh();
        arm();
      }, left + 200);
    };
    arm();

    const io =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(([e]) => {
            inView = e?.isIntersecting ?? true;
            sync();
          });
    io?.observe(canvas.parentElement ?? canvas);
    window.addEventListener("resize", size);
    document.addEventListener("visibilitychange", refresh);
    sync();

    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.clearTimeout(midnight);
      io?.disconnect();
      window.removeEventListener("resize", size);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className="ny-fireworks" />;
}
