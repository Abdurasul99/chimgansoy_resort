"use client";

import { useEffect, useId, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { dictionaries } from "@/content/translations";
import { newYearGreeting } from "@/content/new-year-greeting";
import { localizePath } from "@/i18n/routing";
import type { Locale } from "@/i18n/config";
import { lock, unlock } from "@/lib/scroll-lock";

const EASE_PREMIUM = [0.16, 1, 0.3, 1] as const;
const EASE_INOUT = [0.65, 0, 0.35, 1] as const;
const EASE_OUT = [0.22, 1, 0.36, 1] as const;

/**
 * Темп заставки. До 30.12.2026 она шла 3,2 с, и всё это время гость ждал
 * сайт (владелец: «загружается очень долго»). Теперь 2 с: те же движения в
 * том же порядке, только быстрее. HANDOFF — когда логотип начинает улетать,
 * FINISH — когда страница открыта.
 */
const PACE = 0.6;
const HANDOFF_MS = 1550;
const FINISH_MS = 2000;

type Decision = "pending" | "skip" | "play";

/** Подпись под логотипом в зимний сезон. */
const TAGLINE: Record<Locale, string> = {
  ru: "Зима в горах Чимгана",
  uz: "Çimyon toğlarida qiş",
  en: "Winter in the Chimgan mountains",
};

/** Снежинки заставки: позиции фиксированы — без случайностей при рендере. */
const FLAKES = Array.from({ length: 34 }, (_, i) => ({
  x: (i * 37.3) % 100,
  s: 2 + ((i * 7) % 4),
  o: 0.35 + ((i * 13) % 50) / 100,
  d: -((i * 0.61) % 6),
  t: 5.5 + ((i * 1.7) % 5),
}));

/** Искры вокруг логотипа: в процентах от его рамки и момент вспышки, сек. */
const SPARKS = [
  { x: 18, y: 4, s: 16, d: 0.55 },
  { x: 62, y: -4, s: 20, d: 0.75 },
  { x: 86, y: 30, s: 14, d: 1.05 },
  { x: 74, y: 52, s: 18, d: 1.15 },
  { x: 4, y: 60, s: 14, d: 1.3 },
  { x: 40, y: 92, s: 16, d: 1.95 },
  { x: 94, y: 84, s: 20, d: 2.05 },
  { x: 10, y: 88, s: 18, d: 2.1 },
];
type Phase = "intro" | "handoff";

export function LogoIntro({ locale }: { locale: Locale }) {
  const pathname = usePathname();
  const initialPath = useRef(pathname);
  const [decision, setDecision] = useState<Decision>("pending");
  const [phase, setPhase] = useState<Phase>("intro");
  // Зимний сезон — подпись «Зима в горах Чимгана» под логотипом.
  const [winter, setWinter] = useState(false);
  // 31.12–02.01 вместо неё — поздравление, то же, что на первом экране.
  const [newYear, setNewYear] = useState<string | null>(null);
  const skipBtnRef = useRef<HTMLButtonElement>(null);
  const prevFocus = useRef<Element | null>(null);
  const labelId = useId();
  const dict = dictionaries[locale];
  const homePath = localizePath(locale);
  const tagline =
    newYear === "eve" || newYear === "day"
      ? newYearGreeting[locale].intro[newYear]
      : winter
        ? TAGLINE[locale]
        : null;

  // ── GATE ── only on the initial home pathname (no SPA-nav re-trigger), no reduced-motion
  useEffect(() => {
    let rm = true;
    try {
      rm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch {}
    const p = initialPath.current;
    const onHome = p === homePath || p === homePath + "/";
    const gate = document.documentElement.getAttribute("data-intro");
    // Play ONLY if the pre-hydration gate is still "pending". If it's missing or
    // already cleared — e.g. the <head> failsafe fired on a slow load, so the
    // page is ALREADY visible — do NOT re-hide it to play the intro. Re-hiding a
    // revealed page was the cause of the rare random blank screen. Just reveal.
    if (!onHome || rm || gate !== "pending") {
      if (gate) document.documentElement.removeAttribute("data-intro");
      setDecision("skip");
      return;
    }
    setWinter(document.documentElement.getAttribute("data-season") === "winter");
    setNewYear(document.documentElement.getAttribute("data-newyear"));
    setDecision("play");
  }, [homePath]);

  // ── LIFECYCLE ── lock scroll, schedule handoff + done, key/visibility handlers
  useEffect(() => {
    if (decision !== "play") return;

    prevFocus.current = document.activeElement;
    lock();
    document.documentElement.setAttribute("data-intro", "active");
    skipBtnRef.current?.focus({ preventScroll: true });

    let cancelled = false;
    let handoffTimer = 0;
    let finishTimer = 0;

    const finish = () => {
      if (cancelled) return;
      cancelled = true;
      document.documentElement.setAttribute("data-intro", "done");
      unlock();
      (prevFocus.current as HTMLElement | null)?.focus?.();
      setDecision("skip");
      try {
        window.dispatchEvent(new CustomEvent("logo-intro:done"));
      } catch {}
      window.setTimeout(() => document.documentElement.removeAttribute("data-intro"), 400);
    };

    const startHandoff = () => {
      if (cancelled) return;
      setPhase("handoff");
      document.documentElement.setAttribute("data-intro", "exiting");
    };

    const skipNow = () => {
      window.clearTimeout(handoffTimer);
      window.clearTimeout(finishTimer);
      startHandoff();
      window.setTimeout(finish, 280);
    };

    handoffTimer = window.setTimeout(startHandoff, HANDOFF_MS);
    finishTimer = window.setTimeout(finish, FINISH_MS);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        skipNow();
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        window.clearTimeout(handoffTimer);
        window.clearTimeout(finishTimer);
        finish();
      }
    };
    const mql = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const onRm = (e: MediaQueryListEvent) => {
      if (e.matches) {
        window.clearTimeout(handoffTimer);
        window.clearTimeout(finishTimer);
        finish();
      }
    };

    window.addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", onVisibility);
    mql?.addEventListener?.("change", onRm);

    const btn = skipBtnRef.current;
    btn?.addEventListener("click", skipNow);

    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onVisibility);
      mql?.removeEventListener?.("change", onRm);
      btn?.removeEventListener("click", skipNow);
      window.clearTimeout(handoffTimer);
      window.clearTimeout(finishTimer);
    };
  }, [decision]);

  if (decision !== "play") return null;

  const handoff = phase === "handoff";

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-labelledby={labelId}
      initial={{ opacity: 0 }}
      animate={{ opacity: handoff ? 0 : 1 }}
      transition={{ duration: handoff ? 0.5 : 0.15, ease: "linear" }}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 100,
        // «Ночь в горах» (02.12.2026): заставка — ночное небо, а не белый лист.
        background:
          "radial-gradient(60rem 36rem at 50% 42%, rgba(255,196,110,0.16), transparent 62%), radial-gradient(80rem 40rem at 80% -10%, rgba(70,112,196,0.28), transparent 60%), linear-gradient(180deg, #04070d 0%, #070c17 60%, #0d1829 100%)",
        overflow: "hidden",
        display: "grid",
        placeItems: "center",
        paddingTop: "env(safe-area-inset-top)",
        paddingBottom: "env(safe-area-inset-bottom)",
        touchAction: "none",
        overscrollBehavior: "contain",
        minHeight: "100svh",
      }}
      onTouchMove={(e) => e.preventDefault()}
    >
      <h1 id={labelId} className="sr-only">
        CHIMGAN DARBAZA
      </h1>

      {/* Звёзды и снег — CSS, globals.css («ЗАСТАВКА»). */}
      <div aria-hidden="true" className="intro-stars" />
      <div aria-hidden="true" className="intro-snow">
        {FLAKES.map((f, i) => (
          <i
            key={i}
            style={{ left: `${f.x}%`, width: f.s, height: f.s, opacity: f.o, animationDelay: `${f.d}s`, animationDuration: `${f.t}s` }}
          />
        ))}
      </div>
      <motion.div
        aria-hidden="true"
        className="intro-glow"
        initial={{ opacity: 0, scale: 0.6 }}
        animate={{ opacity: handoff ? 0 : 1, scale: 1 }}
        transition={{ duration: 1.4 * PACE, ease: EASE_PREMIUM }}
      />

      <div style={{ position: "relative", display: "grid", justifyItems: "center", gap: 18 }}>

      <motion.svg
        viewBox="0 0 20417.83 12719.46"
        aria-hidden="true"
        style={{
          width: "min(78vw, 460px)",
          height: "auto",
          maxHeight: "60svh",
          willChange: "transform, opacity",
        }}
        initial={{ scale: 1, y: 0 }}
        animate={handoff ? { scale: 0.18, y: -260 } : { scale: 1, y: 0 }}
        transition={{ duration: 0.5, ease: EASE_PREMIUM }}
      >
        {/* GROUP A — sun (disc + petal rays) */}
        <motion.g
          initial={{ opacity: 0, y: 60, scale: 0.6 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: 0.1 * PACE, duration: 0.6 * PACE, ease: EASE_PREMIUM }}
          style={{ transformOrigin: "4000px 4000px" }}
        >
          <path
            fill="#FFA211"
            d="M2980.25 4089.91c0,412 124.23,746.89 295.62,1067.68 62.75,117.44 119.65,181.67 179.93,295.63 229.95,-61.41 551.23,-495.6 753.23,-673.49l1592.92 -1545.84c248.91,131.7 501.5,259.68 729.21,412.15 112.7,-168.29 623.99,-699.49 665.8,-856.02 -365.2,-545.36 -1161.45,-982.84 -1933.98,-982.84 -787.61,0 -1421.52,397.67 -1866.73,986.7 -236.73,313.21 -416.01,846.16 -416.01,1296.04z"
          />
          <path
            fill="#FFA211"
            d="M4438.66 1712.06c165.34,-13.76 275.86,-73.54 465.45,-105.24 141.68,-23.68 388.03,-21.58 580.8,-21.58l-281.33 -796.61c-45.81,-127.43 -221.23,-715.48 -321.06,-788.62l-443.86 1712.06z"
          />
          <path
            fill="#FFA211"
            d="M3297.29 2441.27c93.43,-24.95 41.07,-13.02 96.01,-62.52 187.87,-169.23 507.29,-472.39 760.01,-539.87 -41.86,-57.14 -225.13,-180.01 -304.31,-234.67l-651.66 -458.01c-62.2,-46.16 -97.5,-71.05 -166.01,-119.33 -91.56,-64.51 -79.39,-81.13 -177.92,-107.44 3.33,149.13 365.77,1359.06 443.87,1521.83z"
          />
          <path
            fill="#FFA211"
            d="M1204.78 4850.83l823.33 64.41c184.98,5.09 717.12,10.49 825.31,62.41 -11.62,-139.72 -78.99,-288.17 -109.31,-461.36 -29.68,-169.47 -49.2,-341.49 -49.2,-521.49 -145.97,34.01 -259.67,124.79 -380.46,190.24 -146.56,79.38 -1053.26,588.81 -1109.67,665.8z"
          />
          <path
            fill="#FFA211"
            d="M1458.42 2726.61c68.91,102.91 482.45,343.73 633.76,444.2l666.14 411.82c7.46,-335.16 313.75,-737.53 348.75,-887.73 -274.77,0 -549.55,0.03 -824.33,0 -319.49,-0.03 -531.28,31.71 -824.32,31.71z"
          />
          <path
            fill="#FFA211"
            d="M5960.49 1648.64l792.61 317.05c0,-450.87 63.42,-801.53 63.42,-1236.48 -61.18,44.82 -136.91,157.39 -213.69,230.17l-222.08 221.8c-150.6,157.28 -317.9,274.01 -420.26,467.46z"
          />
        </motion.g>

        {/* GROUP B — mountains */}
        <motion.g
          initial={{ opacity: 0, y: 80 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 * PACE, duration: 0.7 * PACE, ease: EASE_INOUT }}
        >
          <path
            fill="#EAF1FB"
            d="M6658 3994.79c-137.9,-32.13 -586.68,-332.48 -792.63,-380.45 -175.74,117.68 -226.84,211.52 -388.37,372.54l-584.89 556.47c-48.72,43.56 -50.67,56.23 -92.11,98.13 -33.11,33.49 -63.33,56.78 -99.55,90.68l-1894.46 1878.4c-40.65,49.03 -23.35,11.93 -47.68,79.13l1045.48 -254.41 1371.75 -1228.02c116.71,-102.77 220.58,-220.09 333.15,-332.66 98.41,-98.41 221.09,-272.92 356.67,-309.12 20.56,246.93 299.64,805.35 317.05,1014.55 152.46,-40.71 271.67,-281.58 422.03,-465.72 605.63,-741.65 1386.55,-1824.31 1965.51,-2504.85 136.07,-159.95 720.97,-929.79 814.64,-992.52 0,408.26 -380.45,2383.61 -380.45,2726.61 215.14,-144.07 778.14,-651.32 951.15,-697.51l710.2 1128.66c130.18,195.24 233.39,366.06 361.43,558.01 86.82,130.15 282.9,463.11 386.77,532.66 177.2,-118.66 323.85,-310.56 475.58,-412.15 209.89,56.04 2091.56,1724.41 2282.74,1775.45l153 -132.69 -318.46 -336.04c56.41,-80.73 91.14,-101.68 152.07,-178.75l425.54 -525.6c-70.44,-105.2 -170.69,-161.26 -285.34,-221.93 93.47,-139.6 311.67,-348.12 348.75,-507.28 -106.11,-158.46 -480.95,-498.39 -642.16,-657.73l-1084.18 -1166.85c-4.22,-5.05 -10.21,-12.24 -14.44,-17.27l-659.36 -672.25c-78.73,-95.04 -62.01,-109.87 -167.93,-180.8l-595.09 578.01c-123.3,-92.32 -394.74,-501.45 -510.19,-645.79l-1494.5 -1961.32 -1753.25 2114.73c-69.36,81.88 -107.01,118.36 -176.3,204.17 -59.28,73.4 -123.78,151.35 -187.61,224.55l-704.56 848.96z"
          />
        </motion.g>

        {/* GROUP D — trees (popped, springy) */}
        <motion.g
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 220, damping: 14, delay: 1.0 * PACE }}
          style={{ transformOrigin: "16000px 7900px" }}
        >
          <path
            fill="#56B044"
            d="M16803.49 7875.97c110.3,40.47 164.51,25.56 285.34,0.78 101.99,-266.37 0,-682.18 0,-965.13 170.69,3.82 429.36,111.83 792.38,127.06 694.19,29.15 503.48,106.04 163.02,-321.53 -136.3,-171.16 -634.45,-726.51 -701.75,-978.6 136.31,31.75 320.05,91.65 475.57,95.11 -29.23,-125.48 -200.15,-291.32 -355,-532.73 -77.97,-121.54 -299.82,-445.11 -310.79,-576.94 66.71,32.01 276.25,63.41 380.45,63.41l-203.22 -335.76c-112.86,-170.33 -509.09,-951.35 -525.99,-1154.36 -112.58,82.48 -296.05,653.45 -411.68,888.2 -70.32,142.76 -134.7,271.55 -211.37,422.74 -69.86,137.76 -202.15,300.53 -232.97,432.83 120.02,-27.97 325.64,-85.28 443.86,-95.12 -69.25,297.27 -233,377.19 -160.99,537.69 68.38,152.44 275.97,282.06 319.52,445.15 -129.93,10.81 -172.59,31.71 -348.75,31.71 12.69,152.54 218.2,411.11 316.41,539.61 47.63,62.34 121.23,120.12 152.28,165.17 75.69,109.81 -24.83,912.2 -24.83,1102.38 79.23,53.05 56.37,60.12 158.52,108.31z"
          />
          <path
            fill="#56B044"
            d="M15231.52 7894.47c167.48,69.21 339.26,20.01 379.34,0 7.16,-143.81 19.57,-342.1 19.57,-538.98 133.85,31.19 294.75,44.56 442.45,64.82 164.61,22.59 256.14,62 445.28,62 -226.2,-337.79 -309.98,-359.86 -538.98,-792.62 166.13,38.7 313.35,122.49 507.29,126.82l-357.7 -530.04c-82.12,-108.8 -103.11,-149.12 -171.49,-272.37 -55.09,-99.28 -140.91,-204.62 -168.31,-307.26 89.58,42.98 258.75,84.98 380.45,95.11 -31.67,-59.83 -54.34,-130.15 -89.98,-195.35 -245.99,-450.18 -558.83,-1035.52 -670.94,-1516.7 -81.87,59.99 -333.97,758.17 -375.89,860.6 -65.73,160.67 -127.71,273.53 -205.37,428.72 -69.16,138.24 -135.38,309.27 -211.35,422.74 159.76,-13.29 153.24,-63.41 348.75,-63.41 -73.1,313.76 -594.04,832.82 -634.1,982.84 213.14,-4.76 315.73,-89.59 475.57,-126.82 -63.56,238.03 -487.28,701.91 -602.38,919.44 166.63,0 319.98,-49.94 492.61,-78.08 117.7,-19.19 452.14,-48.75 553.64,-48.75 0,165.46 8.17,396.14 -18.45,507.28z"
          />
        </motion.g>

        {/* GROUP C — waves */}
        <motion.g
          initial={{ opacity: 0, x: -200 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 1.15 * PACE, duration: 0.55 * PACE, ease: EASE_PREMIUM }}
        >
          <path
            fill="#009BEA"
            d="M-0 8148.12c166.64,-38.83 323.47,-102.4 475.58,-158.52 2009.61,-741.53 4753.41,-794.33 6845.58,-377.84 365.38,72.74 705.94,162.14 1067.23,264.39 1132.8,320.56 1852.45,615.52 3138.71,856.07 1414.36,264.51 3845.19,381.78 5214.62,-43.5 86.84,-26.98 65.69,-13.32 125.19,-65.04 -4158.33,0 -7085.1,-2155.91 -10462.55,-2155.91 -1262.79,0 -1989.04,19.44 -3221.38,329.54 -132.62,33.37 -226.75,53.93 -354.95,88.91 -711.83,194.17 -1655.4,524.51 -2275.66,894.81 -142.28,84.94 -480.21,259.35 -552.35,367.09z"
          />
          <path
            fill="#009BEA"
            d="M17088.83 7876.75c-120.84,24.78 -175.04,39.69 -285.34,-0.78 -152.05,56.32 -1041.3,111.58 -1192.64,18.51 -40.07,20.01 -211.85,69.21 -379.34,0 -969.47,0 -2101.84,-193.49 -3053.98,-383.39 -65.38,-13.04 -131.7,-22.81 -210.6,-43.03 -95.4,-24.44 -103.44,-40.73 -204.49,-49.15l994.22 369.08c374.8,111.28 712.22,203.04 1098.64,296.37 2213.41,534.59 4504.24,633.74 6394.39,-865.3 146.11,-115.87 142.55,-84.82 168.13,-180.61 -95.84,22.32 -257.72,102.36 -359.34,147.93 -492.64,220.91 -1512.64,511.19 -2048.28,583.21 -206.94,27.82 -788.01,124.14 -921.38,107.16z"
          />
          <path
            fill="#009BEA"
            d="M3867.97 7640.83l42.25 21.16c61.05,23.85 -18.67,-1.48 45.39,18.03 51.05,15.55 38.18,12.93 106.47,20.35l670.21 90.71c281.09,54.46 583.69,101.73 848.13,166.42 1400.19,342.64 2704.62,840.37 4151.99,920.76 310.17,17.23 608.69,62.48 952.08,62.48l-1420.18 -355.28c-450.62,-122.8 -934.35,-261.97 -1373.58,-401.88 -1337.1,-425.9 -2567,-695.05 -4022.75,-542.73z"
          />
        </motion.g>

        {/* GROUP E — CHIMGAN */}
        <motion.g
          initial={{ opacity: 0, x: -300 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 1.6 * PACE, duration: 0.45 * PACE, ease: EASE_OUT }}
        >
          <path
            fill="#EAF1FB"
            fillRule="nonzero"
            d="M5533.5 11389.59c-145.96,0 -279.62,-33.52 -401.01,-100.53 -121.39,-67.02 -217.45,-158.62 -288.19,-274.79 -70.74,-116.17 -106.12,-245.75 -106.12,-388.73 0,-141.49 35.38,-270.69 106.12,-387.6 70.74,-116.92 166.8,-208.88 288.19,-275.91 121.39,-67.02 255.8,-100.53 403.25,-100.53 147.45,0 279.99,34.63 397.66,103.88 117.66,69.26 209.99,166.43 277.02,291.55l-292.66 198.83c-95.32,-160.86 -223.4,-241.28 -384.26,-241.28 -77.45,0 -146.7,17.13 -207.77,51.38 -61.06,34.26 -108.72,82.66 -142.98,145.21 -34.26,62.56 -51.38,134.8 -51.38,216.71 0,122.12 37.61,220.8 112.82,296 75.22,75.22 171.65,112.82 289.31,112.82 160.86,0 288.94,-80.42 384.26,-241.27l292.66 198.83c-67.02,125.1 -159.36,222.28 -277.02,291.54 -117.67,69.26 -250.96,103.89 -399.9,103.89zm895.86 -1501.28l384.25 0 0 538.4 538.4 0 0 -538.4 384.26 0 0 1474.47 -384.26 0 0 -589.79 -538.4 0 0 589.79 -384.25 0 0 -1474.47zm1601.81 0l384.25 0 0 1474.47 -384.25 0 0 -1474.47zm2180.42 -26.8l0 1501.27 -384.25 0 0 -618.83 -306.07 357.44 -122.87 0 -303.83 -355.21 0 616.6 -384.25 0 0 -1501.27 122.87 0 627.76 766.28 627.76 -766.28 122.87 0zm1020.96 1528.08c-148.94,0 -284.47,-33.52 -406.6,-100.53 -122.12,-67.02 -218.57,-158.62 -289.31,-274.79 -70.74,-116.17 -106.12,-245.75 -106.12,-388.73 0,-142.98 35.38,-272.55 106.12,-388.72 70.74,-116.17 167.18,-207.77 289.31,-274.79 122.12,-67.02 257.66,-100.53 406.6,-100.53 135.54,0 257.29,28.29 365.27,84.89 107.97,56.59 197.71,137.76 269.2,243.51l-268.08 227.87c-47.66,-67.02 -101.65,-117.66 -161.97,-151.91 -60.32,-34.26 -130.7,-51.38 -211.12,-51.38 -123.61,0 -221.54,37.6 -293.78,112.82 -72.23,75.21 -108.35,174.63 -108.35,298.24 0,126.6 37.98,228.62 113.94,306.07 75.96,77.45 179.46,116.17 310.53,116.17 70,0 132.55,-11.54 187.66,-34.63 55.1,-23.08 100.53,-55.48 136.27,-97.18l0 -69.25 -344.04 0 0 -330.64 728.29 0 0 464.68c-68.5,122.13 -166.43,220.8 -293.78,296.01 -127.34,75.21 -270.69,112.82 -430.05,112.82zm1773.83 -149.69l-529.47 0 -53.61 122.87 -413.3 0 670.21 -1501.27 122.87 0 670.21 1501.27 -413.3 0 -53.61 -122.87zm-263.62 -650.11l-129.58 341.81 256.92 0 -127.34 -341.81zm2189.36 -701.49l0 1501.28 -122.87 0 -799.79 -775.22 0 748.41 -384.25 0 0 -1501.27 122.87 0 799.78 764.04 0 -737.24 384.26 0z"
          />
        </motion.g>

        {/* GROUP F — DARBAZA word + framing bars */}
        <motion.g
          initial={{ opacity: 0, x: 200 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 1.9 * PACE, duration: 0.45 * PACE, ease: EASE_OUT }}
        >
          <polygon fill="#EAF1FB" points="13808.52,12124.59 16795.3,12124.59 16795.3,12297.38 13808.52,12297.38" />
          <polygon fill="#EAF1FB" points="2875.02,12124.59 5861.8,12124.59 5861.8,12297.38 2875.02,12297.38" />
          <path
            fill="#EAF1FB"
            fillRule="nonzero"
            d="M6582.75 11740.17l307.14 0c106.84,0 200.31,20.53 280.43,61.58 80.12,41.05 142.19,98.42 186.21,172.12 44.02,73.69 66.03,158.51 66.03,254.46 0,94.96 -22.01,179.53 -66.03,253.72 -44.02,74.19 -106.34,132.31 -186.95,174.35 -80.62,42.04 -173.85,63.06 -279.69,63.06l-307.14 0 0 -979.29zm305.66 838.33c75.18,0 140.95,-14.83 197.34,-44.51 56.38,-29.68 99.65,-71.22 129.83,-124.63 30.17,-53.42 45.25,-113.76 45.25,-181.02 0,-69.24 -15.08,-129.83 -45.25,-181.76 -30.18,-51.92 -73.2,-92.24 -129.09,-120.93 -55.89,-28.68 -121.91,-43.03 -198.08,-43.03l-148.38 0 0 695.88 148.38 0zm1284.93 -22.25l-440.68 0 -69.73 163.22 -167.66 0 431.77 -995.61 53.42 0 431.77 995.61 -169.15 0 -69.73 -163.22zm-219.6 -540.09l-164.7 405.08 327.91 0 -163.22 -405.08zm1230.04 703.31l-278.95 -378.36 -179.53 0 0 378.36 -157.28 0 0 -979.29 357.59 0c65.28,0 123.14,12.61 173.6,37.83 50.44,25.23 89.52,60.59 117.22,106.1 27.69,45.5 41.54,97.43 41.54,155.79 0,64.3 -16.82,120.69 -50.44,169.15 -33.64,48.47 -79.63,84.08 -137.99,106.83l293.79 403.59 -179.53 0zm-458.48 -517.84l197.34 0c54.4,0 96.93,-14.83 127.6,-44.51 30.66,-29.68 46,-68.25 46,-115.73 0,-48.48 -15.34,-87.55 -46,-117.22 -30.67,-29.68 -73.2,-44.52 -127.6,-44.52l-197.34 0 0 321.98zm1333.9 -16.32c57.38,18.8 102.14,49.96 134.29,93.47 32.15,43.53 48.22,95.46 48.22,155.8 0,54.4 -13.1,103.37 -39.31,146.89 -26.21,43.53 -63.31,77.41 -111.28,101.64 -47.98,24.23 -103.62,36.35 -166.92,36.35l-419.91 0 0 -979.29 342.75 0c58.36,0 109.79,11.13 154.31,33.39 44.51,22.25 78.88,53.17 103.12,92.74 24.23,39.56 36.35,84.57 36.35,135.03 0,37.58 -6.93,71.96 -20.78,103.12 -13.85,31.16 -34.13,58.12 -60.84,80.86zm-400.61 -307.14l0 264.11 173.6 0c48.47,0 85.81,-12.11 112.02,-36.34 26.21,-24.24 39.32,-56.63 39.32,-97.19 0,-40.55 -13.11,-72.46 -39.32,-95.7 -26.21,-23.24 -63.56,-34.87 -112.02,-34.87l-173.6 0zm252.23 703.3c54.41,0 96.69,-13.6 126.86,-40.8 30.17,-27.2 45.26,-64.05 45.26,-110.54 0,-46.49 -15.09,-83.58 -45.26,-111.28 -30.17,-27.69 -72.45,-41.54 -126.86,-41.54l-252.23 0 0 304.17 252.23 0zm1083.15 -25.22l-440.68 0 -69.73 163.22 -167.66 0 431.77 -995.61 53.42 0 431.77 995.61 -169.15 0 -69.73 -163.22zm-219.6 -540.09l-164.7 405.08 327.91 0 -163.22 -405.08zm1319.07 562.35l0 140.96 -789.37 0 0 -43.03 543.06 -795.3 -479.26 0 0 -140.96 724.08 0 0 43.03 -544.54 795.3 546.03 0zm755.23 -22.25l-440.68 0 -69.73 163.22 -167.66 0 431.77 -995.61 53.42 0 431.77 995.61 -169.15 0 -69.73 -163.22zm-219.6 -540.09l-164.7 405.08 327.91 0 -163.22 -405.08z"
          />
        </motion.g>
      </motion.svg>

        {/* Золотые искры: вспыхивают, когда «встают» ёлки и надпись. */}
        {SPARKS.map((sp, i) => (
          <motion.svg
            key={i}
            aria-hidden="true"
            viewBox="0 0 24 24"
            style={{ position: "absolute", left: `${sp.x}%`, top: `${sp.y}%`, width: sp.s, height: sp.s, pointerEvents: "none" }}
            initial={{ opacity: 0, scale: 0, rotate: 0 }}
            animate={handoff ? { opacity: 0 } : { opacity: [0, 1, 0], scale: [0, 1.15, 0], rotate: [0, 45, 90] }}
            transition={{ duration: 0.9 * PACE, delay: sp.d * PACE, ease: EASE_OUT }}
          >
            <path d="M12 0l2.2 9.8L24 12l-9.8 2.2L12 24l-2.2-9.8L0 12l9.8-2.2z" fill="#FFD27A" />
          </motion.svg>
        ))}

        {/* Блик света по логотипу, когда он собран. */}
        <motion.div
          aria-hidden="true"
          className="intro-sheen"
          initial={{ x: "-130%", opacity: 0 }}
          animate={handoff ? { opacity: 0 } : { x: "130%", opacity: [0, 1, 1, 0] }}
          transition={{ duration: 1.1 * PACE, delay: 2.05 * PACE, ease: EASE_INOUT }}
        />

        {tagline ? (
          <motion.p
            className="intro-tagline"
            initial={{ opacity: 0, y: 14, filter: "blur(6px)" }}
            animate={handoff ? { opacity: 0 } : { opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.8 * PACE, delay: 1.85 * PACE, ease: EASE_OUT }}
          >
            {tagline}
          </motion.p>
        ) : null}
      </div>

      <button
        ref={skipBtnRef}
        type="button"
        aria-label={dict.intro.skipAria}
        className="intro-skip-btn"
        style={{
          position: "absolute",
          right: "max(env(safe-area-inset-right), clamp(16px, 4vw, 32px))",
          bottom: "max(env(safe-area-inset-bottom), clamp(16px, 4vw, 32px))",
          minHeight: 48,
          minWidth: 48,
          zIndex: 1,
        }}
      >
        {dict.intro.skip}
      </button>
    </motion.div>
  );
}

export default LogoIntro;
