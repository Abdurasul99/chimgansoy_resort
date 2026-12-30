"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { contacts } from "@/content/contacts";
import type { Locale } from "@/i18n/config";
import { trackEvent } from "@/lib/analytics";
import type { BookingView, Img } from "@/lib/home-scenes";
import { money } from "@/lib/tariff";
import {
  addDays,
  compactPrice,
  daysOfMonth,
  fetchMonth,
  fetchQuote,
  monthOf,
  monthTitle,
  nightsBetween,
  nightsWord,
  shiftMonth,
  shortDate,
  todayTashkent,
  WEEKDAYS,
  weekdayOf,
  type CalDay,
  type Quote,
} from "./booking-dates";
import { ArrowRight, RevealTitle } from "./Reveal";
import { useScenes } from "./ScenesProvider";

const SUM: Record<Locale, string> = { ru: "сум", uz: "söm", en: "UZS" };
const WIDE = "(min-width: 980px)";
const never = () => () => {};
const onWide = (cb: () => void) => {
  const mq = window.matchMedia(WIDE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

function Stepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <div className="sc-stepper">
      <span>{label}</span>
      <div>
        <button type="button" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label={`${label} −`}>
          −
        </button>
        <b className="tabular-nums" aria-live="polite">
          {value}
        </b>
        <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label={`${label} +`}>
          +
        </button>
      </div>
    </div>
  );
}

function Photo({ img, sizes }: { img: Img; sizes: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={img.src} srcSet={img.srcSet} sizes={sizes} alt="" loading="lazy" decoding="async" style={{ objectPosition: img.position }} />;
}

/**
 * Календарь с живыми ценами: домик, даты, гости — и точная сумма из Exely.
 * Две дороги дальше: оплатить онлайн (/bron) или оставить заявку «в один
 * клик» на странице домика. Цены запрашиваются, только когда гость дошёл до
 * блока: каждый месяц — тридцать обращений к движку.
 */
export function HomeBooking({ view, locale }: { view: BookingView; locale: Locale }) {
  const t = view.copy;
  const { room, setRoom } = useScenes();
  const root = useRef<HTMLElement>(null);
  // Сегодня знает только браузер: страница собрана заранее, иначе в полночь
  // разметка сервера и браузера разошлись бы.
  const today = useSyncExternalStore(never, todayTashkent, () => "");
  const wide = useSyncExternalStore(onWide, () => window.matchMedia(WIDE).matches, () => false);
  const [shift, setShift] = useState(0);
  const [checkin, setCheckin] = useState<string | null>(null);
  const [checkout, setCheckout] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [adults, setAdults] = useState(2);
  const [kids, setKids] = useState(0);
  const [near, setNear] = useState(false);
  const [months, setMonths] = useState<Record<string, CalDay[]>>({});
  const [quotes, setQuotes] = useState<Record<string, Quote>>({});
  const [warn, setWarn] = useState(false);

  const info = view.rooms.find((r) => r.slug === room) ?? view.rooms[0];
  const minMonth = today ? monthOf(today) : "";
  const viewMonth = minMonth ? shiftMonth(minMonth, shift) : "";
  const shown = !viewMonth ? [] : wide ? [viewMonth, shiftMonth(viewMonth, 1)] : [viewMonth];
  const loading = near && shown.some((m) => !months[`${room}:${m}`]);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        setNear(true);
        io.disconnect();
      },
      { rootMargin: "900px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Месяцы на экране и следующий — заранее. Ответы хранятся по домикам.
  const asked = useRef(new Set<string>());
  useEffect(() => {
    if (!near || !viewMonth) return;
    for (const m of [viewMonth, shiftMonth(viewMonth, 1), ...(wide ? [shiftMonth(viewMonth, 2)] : [])]) {
      const key = `${room}:${m}`;
      if (asked.current.has(key)) continue;
      asked.current.add(key);
      fetchMonth(room, m).then((days) => setMonths((prev) => ({ ...prev, [key]: days })));
    }
  }, [near, room, viewMonth, wide]);

  const cal = useMemo(() => {
    const map: Record<string, CalDay> = {};
    for (const [key, days] of Object.entries(months)) if (key.startsWith(`${room}:`)) for (const d of days) map[d.date] = d;
    return map;
  }, [months, room]);

  const quoteKey = checkin && checkout ? `${room}|${checkin}|${checkout}|${adults}` : "";
  const quote = quoteKey ? quotes[quoteKey] : undefined;
  useEffect(() => {
    if (!quoteKey || quotes[quoteKey]) return;
    let alive = true;
    const [r, a, b, n] = quoteKey.split("|");
    fetchQuote(r, a, b, Number(n)).then((q) => {
      if (alive) setQuotes((prev) => ({ ...prev, [quoteKey]: q }));
    });
    return () => {
      alive = false;
    };
  }, [quoteKey, quotes]);

  const nights = checkin && checkout ? nightsBetween(checkin, checkout) : 0;
  const estimate = useMemo(() => {
    if (!checkin || !checkout) return null;
    let sum = 0;
    for (let d = checkin; d < checkout; d = addDays(d, 1)) {
      const p = cal[d]?.price;
      if (p == null) return null;
      sum += p;
    }
    return sum;
  }, [checkin, checkout, cal]);

  const nightFree = (d: string) => cal[d]?.free !== false;

  const onDay = (d: string) => {
    setWarn(false);
    if (!checkin || checkout || d <= checkin) {
      if (!nightFree(d)) return;
      setCheckin(d);
      setCheckout(null);
      return;
    }
    for (let x = checkin; x < d; x = addDays(x, 1)) {
      if (!nightFree(x)) {
        setWarn(true);
        return;
      }
    }
    setCheckout(d);
    trackEvent("home_calendar_dates", { room, nights: nightsBetween(checkin, d) });
  };

  const inRange = (d: string) => {
    const end = checkout ?? (checkin && hover && hover > checkin ? hover : null);
    return Boolean(checkin && end && d > checkin && d < end);
  };

  const guests = adults + kids;
  const tooMany = guests > info.maxGuests;
  const params = new URLSearchParams({ utm_source: "site", utm_medium: "calendar", utm_content: room });
  if (checkin && checkout) {
    params.set("checkin", checkin);
    params.set("checkout", checkout);
  }
  params.set("guests", String(guests));
  const bookUrl = `${view.bron}?${params.toString()}`;
  // Форма на странице домика сразу получает выбранное (StayRequestForm).
  const formUrl =
    checkin && checkout
      ? `${info.page}?checkin=${checkin}&checkout=${checkout}&adults=${adults}&kids=${kids}#zayavka`
      : `${info.page}#zayavka`;

  const priceBlock = () => {
    if (!checkin || !checkout) return <b className="sc-big">{info.price}</b>;
    if (!quote)
      return (
        <span className="sc-checking">
          <span className="sc-spin" /> {t.checking}
        </span>
      );
    if (quote.status === "busy") return <span className="sc-warn">{t.busy}</span>;
    if (quote.status === "closed") return <span className="sc-warn">{t.closed}</span>;
    const exact = quote.status === "free" && quote.price ? quote.price : null;
    const sum = exact ?? estimate;
    return (
      <>
        {quote.status === "free" ? <span className="sc-ok">{t.free}</span> : null}
        <b className="sc-big tabular-nums">{sum ? `${money(sum)} ${SUM[locale]}` : info.price}</b>
        {sum ? (
          <>
            <span className="sc-per">
              {t.total} · {nights} {nightsWord(nights, locale)}
            </span>
            <small>{exact ? t.exact : t.approx}</small>
          </>
        ) : null}
      </>
    );
  };

  const hintKey = warn ? "warn" : !checkin ? "in" : !checkout ? "out" : "done";

  return (
    <section className="sc sc-booking" id="bron" ref={root}>
      <div className="sc-sec-head">
        <p className="sc-eyebrow">{t.eyebrow}</p>
        <RevealTitle text={t.title} />
        <p className="sc-lead">{t.lead}</p>
      </div>

      <div className="sc-book-grid">
        <div className="sc-book-main">
          <p className="sc-field-label">{t.stay}</p>
          <div className="sc-room-pick">
            {view.rooms.map((r) => (
              <button
                key={r.slug}
                type="button"
                className={`sc-room-opt${room === r.slug ? " sc-on" : ""}`}
                aria-pressed={room === r.slug}
                onClick={() => setRoom(r.slug)}
              >
                <Photo img={r.photo} sizes="60px" />
                <span>
                  <b>{r.name}</b>
                  <i>{r.price}</i>
                </span>
                {room === r.slug ? <motion.span layoutId="sc-room-ring" className="sc-room-ring" /> : null}
              </button>
            ))}
          </div>

          <div className="sc-cal-head">
            <p className="sc-field-label">{t.dates}</p>
            <div className="sc-cal-nav">
              <button type="button" onClick={() => setShift((s) => Math.max(0, s - 1))} disabled={shift <= 0} aria-label={t.prev}>
                ←
              </button>
              <button type="button" onClick={() => setShift((s) => Math.min(12, s + 1))} disabled={shift >= 12} aria-label={t.next}>
                →
              </button>
            </div>
          </div>
          <div className={`sc-cal${loading ? " sc-is-loading" : ""}`} onMouseLeave={() => setHover(null)} aria-busy={loading}>
            {shown.length === 0 ? <div className="sc-month sc-month--wait" /> : null}
            {shown.map((m) => (
              <div className="sc-month" key={m}>
                <p className="sc-month-title">{monthTitle(m, locale)}</p>
                <div className="sc-wk" aria-hidden="true">
                  {WEEKDAYS[locale].map((w) => (
                    <span key={w}>{w}</span>
                  ))}
                </div>
                <div className="sc-days">
                  {Array.from({ length: weekdayOf(`${m}-01`) }, (_, i) => (
                    <span key={`e${i}`} />
                  ))}
                  {daysOfMonth(m).map((d) => {
                    const past = d < today;
                    const day = cal[d];
                    const busy = !past && day?.free === false;
                    const isIn = d === checkin;
                    const isOut = d === checkout;
                    const canOut = Boolean(checkin && !checkout && d > checkin);
                    const cls = [
                      "sc-cd",
                      past && "sc-past",
                      busy && "sc-busy",
                      (isIn || isOut) && "sc-sel",
                      inRange(d) && "sc-range",
                      d === today && "sc-today",
                    ]
                      .filter(Boolean)
                      .join(" ");
                    return (
                      <button
                        key={d}
                        type="button"
                        className={cls}
                        disabled={past || (busy && !canOut)}
                        aria-pressed={isIn || isOut}
                        aria-label={`${shortDate(d, locale)}${day?.price != null && !busy ? `, ${money(day.price)} ${SUM[locale]}` : ""}`}
                        onClick={() => onDay(d)}
                        onMouseEnter={() => setHover(d)}
                      >
                        <b>{Number(d.slice(8))}</b>
                        {!past && !busy && day?.price != null ? <i>{compactPrice(day.price, locale)}</i> : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          <p key={hintKey} className={`sc-cal-hint${warn ? " sc-warn" : ""}`} aria-live="polite">
            {warn
              ? t.busyNight
              : !checkin
                ? t.choose
                : !checkout
                  ? t.chooseOut
                  : `${shortDate(checkin, locale)} – ${shortDate(checkout, locale)} · ${nights} ${nightsWord(nights, locale)}`}
            {checkin ? (
              <button
                type="button"
                className="sc-link"
                onClick={() => {
                  setCheckin(null);
                  setCheckout(null);
                  setWarn(false);
                }}
              >
                {t.reset}
              </button>
            ) : null}
          </p>

          <p className="sc-field-label">{t.guests}</p>
          <div className="sc-guests">
            <Stepper label={t.adults} value={adults} min={1} max={6} onChange={setAdults} />
            <Stepper label={t.kids} value={kids} min={0} max={4} onChange={setKids} />
          </div>
          {tooMany ? <p className="sc-cal-hint sc-warn">{t.tooMany.replace("{n}", String(info.maxGuests))}</p> : null}
        </div>

        <aside className="sc-summary" aria-label={info.name}>
          <div className="sc-summary-img">
            <AnimatePresence initial={false}>
              <motion.div
                key={info.slug}
                className="sc-summary-photo"
                initial={{ opacity: 0, scale: 1.08 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
              >
                <Photo img={info.photo} sizes="(max-width: 980px) 100vw, 480px" />
              </motion.div>
            </AnimatePresence>
            <span className="sc-summary-name">{info.name}</span>
          </div>
          <dl className="sc-summary-rows">
            <div>
              <dt>{t.checkin}</dt>
              <dd>{checkin ? shortDate(checkin, locale) : "—"}</dd>
            </div>
            <div>
              <dt>{t.checkout}</dt>
              <dd>{checkout ? shortDate(checkout, locale) : "—"}</dd>
            </div>
            <div>
              <dt>{t.guests}</dt>
              <dd className="tabular-nums">{guests}</dd>
            </div>
          </dl>

          <div className="sc-summary-price" aria-live="polite">
            {priceBlock()}
          </div>
          {guests > info.base && !tooMany ? <p className="sc-summary-note">{t.extra}</p> : null}

          {/* Обычные ссылки: движок Exely встраивается только при полной
              загрузке /bron, а форма домика ждёт якорь #zayavka. */}
          <a className="sc-btn sc-btn-gold sc-btn-block" href={bookUrl} data-loc="home-calendar">
            {t.book}
            <ArrowRight />
          </a>
          <a className="sc-btn sc-btn-glass sc-btn-block" href={formUrl} data-loc="home-calendar">
            {t.oneClick}
          </a>
          <div className="sc-summary-alt">
            <a href={contacts.telegramBot} target="_blank" rel="noopener noreferrer">
              {t.ask}
            </a>
            <a href={`tel:${contacts.phone.replaceAll(" ", "")}`}>{contacts.phone}</a>
          </div>
          <div className="sc-summary-terms">
            <p>{view.times}</p>
            <p>{view.terms}</p>
            <ul>
              {view.steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
            <a href={view.refundHref}>{t.terms}</a>
          </div>
        </aside>
      </div>
    </section>
  );
}
