"use client";

import { useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { AnimatePresence, cubicBezier, motion, useTransform } from "framer-motion";
import Link from "next/link";
import type { Img, StayText, StayView } from "@/lib/home-scenes";
import { ArrowDown } from "./Reveal";
import { scrollToY, useScenes } from "./ScenesProvider";
import { useProgress } from "./use-progress";

const easeIn = cubicBezier(0.55, 0, 0.9, 0.35);
const easeOut = cubicBezier(0.16, 1, 0.3, 1);

const onResize = (cb: () => void) => {
  window.addEventListener("resize", cb);
  return () => window.removeEventListener("resize", cb);
};

const photo = (i: Img) => ({ src: i.src, srcSet: i.srcSet, sizes: i.sizes });

/** Телефону — вертикальная вырезка того же снимка, если она есть. */
function Phone({ source, children }: { source: StayView["inside"]["phone"]; children: ReactNode }) {
  return (
    <picture>
      {source ? <source media={PHONE} srcSet={source.srcSet ?? source.src} sizes={source.sizes} /> : null}
      {children}
    </picture>
  );
}
const PHONE = "(max-width: 639px) and (orientation: portrait)";

/**
 * «Войти внутрь». Секция в несколько экранов, внутри — сцена, прилипшая к
 * окну; прокрутка ведёт камеру:
 *  • глэмпинг и шале — фасад приближается к двери, вспышка тёплого света, и
 *    мы внутри;
 *  • юрта (снимка снаружи нет) — камера опускается от купола к кровати.
 * Потом выезжает карточка: площадь, гости, удобства, живая цена и кнопка к
 * датам. Миниатюры меняют кадр на сцене.
 */
export function StayChapter({ room, copy }: { room: StayView; copy: StayText }) {
  const { setRoom } = useScenes();
  const ref = useRef<HTMLElement>(null);
  const [pick, setPick] = useState<Img | null>(null);
  const portrait = useSyncExternalStore(onResize, () => window.innerHeight > window.innerWidth, () => false);

  const p = useProgress(ref, ["start start", "end end"]);
  const door = room.door;

  // Дверь: приближение, вспышка, интерьер проступает из света.
  const outScale = useTransform(p, [0, 0.47], [1, door?.zoom ?? 1], { ease: easeIn });
  const outOpacity = useTransform(p, [0.4, 0.455], [1, 0]);
  const flash = useTransform(p, [0.37, 0.44, 0.46, 0.55], [0, 0.92, 0.92, 0]);
  const inOpacity = useTransform(p, [0.435, 0.47], [0, 1]);
  const inScale = useTransform(p, [0.41, 0.82], [1.32, 1], { ease: easeOut });

  // Купол. На вертикальном экране кадр влезает целиком, и сдвигать его
  // нечем — там камера отъезжает от купола.
  const crownScale = useTransform(p, [0, 0.62], [1.6, 1.04], { ease: easeOut });
  const crownPos = useTransform(p, [0, 0.62], ["50% 3%", "50% 64%"], { ease: easeOut });
  const crownScaleP = useTransform(p, [0, 0.62], [2.4, 1.02], { ease: easeOut });
  const crownGlow = useTransform(p, [0, 0.3], [0.55, 0]);

  const titleOpacity = useTransform(p, [0, 0.2, 0.3], [1, 1, 0]);
  const titleY = useTransform(p, [0, 0.3], ["0%", "-30%"]);
  const titleScale = useTransform(p, [0, 0.3], [1, 0.92]);
  const panelOpacity = useTransform(p, [0.58, 0.7], [0, 1]);
  const panelY = useTransform(p, [0.58, 0.72], [60, 0], { ease: easeOut });
  const panelEvents = useTransform(p, (v) => (v > 0.62 ? "auto" : "none"));
  const shade = useTransform(p, [0.55, 0.72], [0, 1]);

  // С клавиатуры карточку можно открыть раньше, чем до неё докрутили:
  // сцена сама доезжает до места, где карточка видна.
  const reveal = () => {
    const el = ref.current;
    if (!el || p.get() > 0.66) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    scrollToY(top + 0.8 * (el.offsetHeight - window.innerHeight));
  };

  return (
    <section className={`sc sc-chapter sc-chapter--${room.slug}`} ref={ref} id={`stay-${room.slug}`} aria-label={room.name}>
      <div className="sc-chapter-sticky">
        <div className="sc-stage">
          {door ? (
            <>
              <Phone source={room.inside.phone}>
                <motion.img
                  {...photo(room.inside)}
                  alt={room.inside.alt}
                  className="sc-stage-img sc-stage-in"
                  loading="lazy"
                  decoding="async"
                  style={{ opacity: inOpacity, scale: inScale }}
                />
              </Phone>
              <Phone source={door.phone}>
                <motion.img
                  {...photo(door)}
                  alt={door.alt}
                  className="sc-stage-img sc-stage-out"
                  loading="lazy"
                  decoding="async"
                  style={{ scale: outScale, opacity: outOpacity, transformOrigin: `${door.focus[0]}% ${door.focus[1]}%` }}
                />
              </Phone>
            </>
          ) : (
            <>
              <motion.img
                {...photo(room.inside)}
                alt={room.inside.alt}
                className="sc-stage-img sc-stage-in"
                loading="lazy"
                decoding="async"
                style={
                  portrait
                    ? { scale: crownScaleP, transformOrigin: "50% 14%" }
                    : { scale: crownScale, objectPosition: crownPos }
                }
              />
              <motion.div className="sc-crown-glow" style={{ opacity: crownGlow }} />
            </>
          )}

          <AnimatePresence>
            {pick && (
              <motion.img
                key={pick.src}
                {...photo(pick)}
                alt={pick.alt}
                className="sc-stage-img sc-stage-pick"
                style={{ objectPosition: pick.position ?? "center" }}
                initial={{ opacity: 0, scale: 1.06 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
              />
            )}
          </AnimatePresence>

          {door ? <motion.div className="sc-stage-flash" style={{ opacity: flash }} /> : null}
          <div className="sc-stage-vignette" />
          <motion.div className="sc-stage-shade" style={{ opacity: shade }} />
        </div>

        <motion.div className="sc-chapter-title" style={{ opacity: titleOpacity, y: titleY, scale: titleScale }}>
          <span className="sc-chapter-num" aria-hidden="true">
            {room.num} <i>/</i> {room.total}
          </span>
          <h3>
            {room.name}
            {room.isNew ? <em className="sc-badge-new">{copy.isNew}</em> : null}
          </h3>
          <p>{room.tagline}</p>
          <span className="sc-chapter-hint" aria-hidden="true">
            {room.hint}
            <ArrowDown />
          </span>
        </motion.div>

        <motion.div
          className="sc-panel"
          style={{ opacity: panelOpacity, y: panelY, pointerEvents: panelEvents }}
          onFocusCapture={reveal}
          data-lenis-prevent-touch
        >
          <p className="sc-panel-eyebrow">
            {copy.inside} · {room.eyebrow}
          </p>
          <p className="sc-panel-name">
            {room.name}
            {room.isNew ? <em className="sc-badge-new">{copy.isNew}</em> : null}
          </p>
          <p className="sc-panel-text">{room.description}</p>
          <div className="sc-chips">
            <span>{room.size}</span>
            <span>{room.capacity}</span>
          </div>
          <ul className="sc-amen">
            {room.amenities.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
          <p className="sc-perk">{copy.perk}</p>
          <div className="sc-thumbs">
            {room.thumbs.map((g) => (
              <button
                key={g.src}
                type="button"
                className={`sc-thumb${pick?.src === g.src ? " sc-on" : ""}`}
                onClick={() => setPick(pick?.src === g.src ? null : g)}
                aria-pressed={pick?.src === g.src}
                aria-label={g.caption}
                title={g.caption}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={g.src} srcSet={g.srcSet} sizes="110px" alt="" loading="lazy" decoding="async" />
              </button>
            ))}
          </div>
          <div className="sc-panel-foot">
            <span className="sc-price-from">{room.price}</span>
            <span className="sc-panel-links">
              <Link className="sc-text-link" href={room.page} prefetch={false}>
                {copy.about}
              </Link>
              <a className="sc-btn sc-btn-gold" href="#bron" data-loc={`stay-${room.slug}`} onClick={() => setRoom(room.slug)}>
                {copy.pick}
              </a>
            </span>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
