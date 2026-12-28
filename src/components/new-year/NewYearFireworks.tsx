"use client";

import { useEffect, useImperativeHandle, useRef, type Ref } from "react";

/** Золото и лёд сайта: салют в цветах гирлянды и цифр. */
const COLORS = ["#ffd27a", "#ffe9bd", "#ff9d84", "#a9d8ff"];

export type FireworksHandle = { salvo: (n: number) => void };

type Rocket = { x: number; y: number; y0: number; ty: number; t: number; dur: number; color: string };
type Spark = { x: number; y: number; vx: number; vy: number; age: number; life: number; color: string };

/**
 * Салют за хребтом: холст лежит под слоем гор, ракеты вылетают из-за гребня.
 * До 31 декабря молчит — он обещан на полночь; 31-го — одиночные, с полуночи —
 * залпы. Рисует, только пока первый экран виден и вкладка открыта.
 */
export function NewYearFireworks({ ref }: { ref?: Ref<FireworksHandle> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const queue = useRef(0);
  const wake = useRef<() => void>(() => {});

  useImperativeHandle(ref, () => ({
    salvo: (n) => {
      queue.current = n;
      wake.current();
    },
  }));

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const html = document.documentElement;
    const phase = () => html.getAttribute("data-newyear");

    let W = 0;
    let H = 0;
    let raf = 0;
    let last = 0;
    let next = 0;
    let inView = true;
    const rockets: Rocket[] = [];
    const sparks: Spark[] = [];
    if (phase() === "day") queue.current = 7;

    const size = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      canvas.width = Math.round(W * ratio);
      canvas.height = Math.round(H * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    };

    const launch = () => {
      // На широком экране слева текст — салют чаще справа, вокруг цифр.
      const u = Math.random();
      const x = W * (W >= 1024 && Math.random() < 0.8 ? 0.42 + u * 0.55 : 0.08 + u * 0.84);
      rockets.push({
        x,
        y: H,
        y0: H,
        ty: H * (0.2 + Math.random() * 0.38),
        t: 0,
        dur: 0.9 + Math.random() * 0.35,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
      });
    };

    const burst = (r: Rocket) => {
      const n = W < 640 ? 48 : 90;
      const reach = Math.min(1.15, 0.45 + W / 2000);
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
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
      last = now;
      const p = phase();

      // Пока идёт заставка с логотипом, салют ждёт — под ней его не видно.
      if (!html.hasAttribute("data-intro") && now >= next && (queue.current > 0 || p === "day" || p === "eve")) {
        launch();
        queue.current = Math.max(0, queue.current - 1);
        next = now + (queue.current ? 260 + Math.random() * 260 : p === "day" ? 2400 + Math.random() * 2200 : 6500 + Math.random() * 4000);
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
      const p = phase();
      const on = inView && !document.hidden && (p === "eve" || p === "day");
      if (on && !raf) {
        size();
        last = 0;
        next = performance.now() + (p === "eve" ? 3200 : 700);
        raf = requestAnimationFrame(frame);
      } else if (!on && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
        rockets.length = 0;
        sparks.length = 0;
        ctx.clearRect(0, 0, W, H);
      }
    };
    wake.current = () => {
      sync();
      next = 0;
    };

    const io =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(([e]) => {
            inView = e?.isIntersecting ?? true;
            sync();
          });
    io?.observe(canvas);
    window.addEventListener("resize", size);
    document.addEventListener("visibilitychange", sync);
    sync();

    return () => {
      if (raf) cancelAnimationFrame(raf);
      io?.disconnect();
      window.removeEventListener("resize", size);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  return <canvas ref={canvasRef} className="ny-fireworks" />;
}
