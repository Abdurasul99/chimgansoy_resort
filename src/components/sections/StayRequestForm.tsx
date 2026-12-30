"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import { checkoutDays, checkoutStillValid, nextDayISO } from "@/lib/date-range";
import { submitStayRequest, type StayRequestState } from "@/app/actions/stay-request";
import { CountInput } from "@/components/ui/CountInput";
import { DatePicker } from "@/components/ui/DatePicker";
import { Icon } from "@/components/ui/Icon";
import { LegalConsentFields } from "@/components/ui/LegalConsentFields";
import { STAY_OPENS_AT } from "@/lib/stay-window";
import type { Locale } from "@/i18n/config";
import { PageContextFields } from "@/components/ui/PageContextFields";
import { trackEvent } from "@/lib/analytics";
import { promoHint } from "@/lib/promo-nights";
import { submitKeepingFields } from "@/lib/form-submit";

/**
 * Заявка на проживание, прямо на странице домика.
 *
 * Кнопка «Забронировать» вела в движок Exely — гость попадал в чужой интерфейс,
 * где нужно разобраться с тарифами и заполнить длинную форму. Здесь пять полей
 * и одна кнопка, а дальше с гостем говорит человек. Движок никуда не делся: он
 * по-прежнему на /bron для тех, кто хочет оформить всё сам.
 */
const MONTHS: Record<Locale, string[]> = {
  ru: ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"],
  uz: ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"],
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
};

/** «30 сентября» / «30-sentabr» / «30 September» — дата срока акции словами. */
function promoDate(iso: string, locale: Locale): string {
  const [, m, d] = iso.split("-").map(Number);
  if (!m || !d) return iso;
  const month = MONTHS[locale][m - 1];
  return locale === "uz" ? `${d}-${month}` : `${d} ${month}`;
}

const COPY: Record<Locale, Record<string, string>> = {
  ru: {
    title: "Забронировать в один клик",
    lead: "Оставьте заявку — перезвоним, подтвердим свободные даты и рассчитаем стоимость.",
    checkin: "Заезд",
    checkout: "Выезд",
    optional: "необязательно",
    adults: "Взрослых",
    kids: "Детей",
    name: "Ваше имя",
    namePh: "Как к вам обращаться",
    phone: "Телефон",
    email: "Почта",
    comment: "Комментарий",
    commentPh: "Пожелания: этаж, время заезда, дополнительное место",
    send: "Отправить заявку",
    sending: "Отправляем…",
    done: "Заявка принята",
    doneLead: "Мы свяжемся с вами, чтобы подтвердить даты и стоимость.",
    note: "Заявка не является бронированием: домик закрепляется за вами после оплаты.",
    opens: "Заезды принимаем с 15 августа — более ранние даты закрыты.",
    checking: "Проверяем свободные домики…",
    free: "Свободно на выбранные даты",
    busy: "На эти даты всё занято — выберите другие",
    priceFrom: "от",
    sum: "сум",
    promoOffer: "Добавьте третью ночь — по акции «2+1» она бесплатно",
    promoOfferCta: "Продлить на ночь",
    promoFree: "Третья ночь бесплатно — акция «2+1»",
    promoNote: "Скидку применит администратор при подтверждении брони",
    promoExplain: "Акция «2+1»: только 3 ночи по схемам Вс→Ср, Пн→Чт или Вт→Пт — третья ночь бесплатно",
    promoTooLate: "Акция «2+1» действует до {until}: последний заезд по ней — {last}",
  },
  uz: {
    title: "Bir bosişda bron qiliş",
    lead: "Ariza qoldiring — qönğiroq qilamiz, böş sanalarni tasdiqlaymiz va narxni hisoblaymiz.",
    checkin: "Kiriş",
    checkout: "Çiqiş",
    optional: "majburiy emas",
    adults: "Kattalar",
    kids: "Bolalar",
    name: "Ismingiz",
    namePh: "Sizga qanday murojaat qilaylik",
    phone: "Telefon",
    email: "Poçta",
    comment: "Izoh",
    commentPh: "Istaklar: kiriş vaqti, qöşimça örin",
    send: "Ariza yuboriş",
    sending: "Yuborilmoqda…",
    done: "Ariza qabul qilindi",
    doneLead: "Sanalar va narxni tasdiqlaş uçun siz bilan boğlanamiz.",
    note: "Ariza bron emas: uyça tölovdan keyin sizga biriktiriladi.",
    opens: "Kiriş 15-avgustdan qabul qilinadi — undan oldingi sanalar yopiq.",
    checking: "Böş uyçalarni tekşiryapmiz…",
    free: "Tanlangan sanalarga böş",
    busy: "Bu sanalarga hammasi band — boşqa sanalarni tanlang",
    // «от» по-узбекски — окончание: «1 700 000 so'mdan» (см. priceFromText).
    sum: "söm",
    promoOffer: "Uçinçi keçani qöşing — «2+1» aksiyasi böyiça u bepul",
    promoOfferCta: "Bir keçaga uzaytiriş",
    promoFree: "Uçinçi keça bepul — «2+1» aksiyasi",
    promoNote: "Çegirmani bronni tasdiqlaşda administrator qöllaydi",
    promoExplain: "«2+1» aksiyasi: faqat 3 keça — yakşanba→çorşanba, duşanba→payşanba yoki seşanba→juma — uçinçi keça bepul",
    promoTooLate: "«2+1» aksiyasi {until}gaça amal qiladi: u böyiça oxirgi kiriş kuni — {last}",
  },
  en: {
    title: "Book in one click",
    lead: "Send a request — we will call back, confirm the dates and quote the price.",
    checkin: "Check-in",
    checkout: "Check-out",
    optional: "optional",
    adults: "Adults",
    kids: "Children",
    name: "Your name",
    namePh: "What should we call you",
    phone: "Phone",
    email: "Email",
    comment: "Comment",
    commentPh: "Requests: arrival time, extra bed",
    send: "Send request",
    sending: "Sending…",
    done: "Request received",
    doneLead: "We will get in touch to confirm the dates and the price.",
    note: "A request is not a booking: the cabin is held for you once it is paid.",
    opens: "Arrivals from 15 August — earlier dates are closed.",
    checking: "Checking availability…",
    free: "Available for these dates",
    busy: "Fully booked for these dates — please pick others",
    priceFrom: "from",
    sum: "UZS",
    promoOffer: "Add a third night — it is free under the 2+1 offer",
    promoOfferCta: "Extend by one night",
    promoFree: "The third night is free — the 2+1 offer",
    promoNote: "The administrator applies the discount when confirming the booking",
    promoExplain: "The 2+1 offer: only 3 nights on the Sun→Wed, Mon→Thu or Tue→Fri pattern — the third night is free",
    promoTooLate: "The 2+1 offer runs until {until}: the last arrival for it is {last}",
  },
};

/**
 * «от 1 700 000 сум» / «1 700 000 so'mdan» / «from 1,700,000 UZS».
 * По-узбекски «от» — окончание после валюты, а не слово перед числом: прежняя
 * сборка давала «dan 1 700 000 so'm» (02.12.2026).
 */
function priceFromText(price: number, locale: Locale): string {
  const n = price.toLocaleString("ru-RU").replaceAll(",", " ");
  const t = COPY[locale];
  return locale === "uz" ? `${n} ${t.sum}dan` : `${t.priceFrom} ${n} ${t.sum}`;
}

const field =
  "w-full rounded-xl border border-[color:var(--line)] bg-[var(--paper)] px-4 py-3 text-sm text-[var(--ink)] outline-none transition focus:border-[var(--glow)] focus:ring-2 focus:ring-[var(--glow)]/30";
const labelCls = "mb-1.5 block text-xs font-bold uppercase tracking-wide text-[var(--muted)]";

export function StayRequestForm({
  locale,
  room,
  maxGuests,
}: {
  locale: Locale;
  /** Слаг домика — сервер сверяет его со списком и берёт название оттуда. */
  room: string;
  maxGuests: number;
}) {
  const t = COPY[locale];
  const [state, action, pending] = useActionState<StayRequestState, FormData>(submitStayRequest, {});
  // Счётчики держат своё состояние: CountInput управляемый и позволяет стереть
  // ноль, а не объезжать его стрелками.
  const [adults, setAdults] = useState(2);
  const [kids, setKids] = useState(0);
  // Выезд не раньше заезда — браузер сам не даст выбрать неверную дату.
  const [checkin, setCheckin] = useState("");
  const [checkout, setCheckout] = useState("");

  /**
   * Свободно ли на выбранные даты.
   *
   * Спрашиваем сразу, как только гость выбрал заезд: узнать «занято» после
   * заполнения всей формы — это зря потраченная минута и раздражение. Пока
   * ответа нет, отправку не блокируем: неизвестность не повод отказывать.
   */
  const [avail, setAvail] = useState<{ status: string; price?: number } | null>(null);
  const [checking, setChecking] = useState(false);
  /**
   * Подсказка про «2+1» считается прямо из выбранных дат.
   *
   * Гость выбирает даты здесь — и здесь же должен узнать, что третья ночь
   * бесплатна. Написать об этом только на странице акций значит рассчитывать,
   * что он вспомнит про неё в момент, когда уже выбрал две ночи и тянется к
   * кнопке отправки.
   */
  const promo = promoHint(checkin, checkout);
  /** Цены и занятость открытого месяца — их календарь рисует прямо в клетках. */
  const [calendar, setCalendar] = useState<Record<string, { price: number | null; free: boolean }>>({});
  const [month, setMonth] = useState("");
  // Считается один раз при монтировании: часы во время рендера — нечистый
  // вызов, и правило react-hooks/purity справедливо на это ругается.
  const [now] = useState(() => new Date(Date.now() + 5 * 3600_000).toISOString().slice(0, 10));

  /**
   * Даты и гости из календаря главной («Забронировать в один клик»):
   * ?checkin=…&checkout=…&adults=…&kids=…. Гость их уже выбрал — спрашивать
   * второй раз нельзя. Чужое и прошедшее отбрасываем. Читаем после монтирования:
   * страница собрана заранее и о параметрах не знает.
   */
  useEffect(() => {
    let alive = true;
    queueMicrotask(() => {
      if (!alive) return;
      const q = new URLSearchParams(window.location.search);
      const iso = (k: string) => (/^\d{4}-\d{2}-\d{2}$/.test(q.get(k) ?? "") ? (q.get(k) as string) : "");
      const count = (k: string, min: number) => {
        const n = Number(q.get(k));
        return q.has(k) && Number.isInteger(n) && n >= min && n <= maxGuests ? n : null;
      };
      const from = iso("checkin");
      const to = iso("checkout");
      if (from && from >= now) {
        setCheckin(from);
        if (to > from) setCheckout(to);
      }
      const a = count("adults", 1);
      const k = count("kids", 0);
      if (a !== null) setAdults(a);
      if (k !== null) setKids(k);
    });
    return () => {
      alive = false;
    };
  }, [maxGuests, now]);

  useEffect(() => {

    // Полсекунды тишины: гость печатает дату руками, и стрелять запросом на
    // каждую цифру года — десять обращений к движку вместо одного.
    const timer = setTimeout(async () => {
      if (!checkin) {
        setAvail(null);
        return;
      }
      setChecking(true);
      try {
        const q = new URLSearchParams({ room, checkin, adults: String(adults) });
        if (checkout) q.set("checkout", checkout);
        const res = await fetch("/api/availability?" + q.toString(), { cache: "no-store" });
        setAvail(res.ok ? await res.json() : { status: "unknown" });
      } catch {
        // Сеть гостя — не повод мешать ему оставить заявку.
        setAvail({ status: "unknown" });
      } finally {
        setChecking(false);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [room, checkin, checkout, adults]);

  /**
   * Цены месяца, который гость открыл в календаре.
   *
   * Запрашиваются один раз на месяц и остаются в состоянии: гость листает
   * туда-сюда, и перезапрашивать при каждом движении стрелки значило бы
   * тридцать обращений к движку на один клик.
   */
  useEffect(() => {
    if (!month) return;
    let alive = true;
    (async () => {
      try {
        const res = await fetch(`/api/calendar?room=${room}&month=${month}`, { cache: "no-store" });
        if (!res.ok || !alive) return;
        const data = (await res.json()) as { days: { date: string; price: number | null; free: boolean }[] };
        if (!alive) return;
        setCalendar((prev) => {
          const next = { ...prev };
          for (const d of data.days) next[d.date] = { price: d.price, free: d.free };
          return next;
        });
      } catch {
        // Календарь без цен всё ещё работает как календарь.
      }
    })();
    return () => {
      alive = false;
    };
  }, [room, month]);

  /**
   * Календарь выезда: открыт со дня после заезда, а занятость в нём — по
   * ночам между заездом и выездом. Выехать в день, когда заезжает следующий
   * гость, можно; перепрыгнуть через чужую бронь — нельзя.
   */
  const outDays = useMemo(() => checkoutDays(checkin, calendar), [checkin, calendar]);
  const onCheckin = (v: string) => {
    setCheckin(v);
    if (!checkoutStillValid(v, checkout, calendar)) setCheckout("");
  };

  /** Занято — единственное состояние, при котором отправка блокируется. */
  const busy = avail?.status === "busy";

  /**
   * Событие для аналитики. Заявки на топчан, бассейн и тюбинг о себе
   * сообщали, а проживание — нет: в Метрике курорт выглядел местом, где
   * снимают топчан, но не ночуют. room отличает глэмпинг от шале, чтобы в
   * отчёте это были две строки, а не одна.
   */
  useEffect(() => {
    if (state.ok) trackEvent("stay_request_submitted", { form: "stay", room });
  }, [state.ok, room]);

  if (state.ok) {
    return (
      <div className="rounded-3xl border border-[color:var(--line)] bg-[var(--surface-warm)] p-8 text-center">
        <Icon name="check" className="mx-auto h-10 w-10 text-[var(--accent-ink)]" />
        <p className="mt-4 font-serif text-2xl font-bold text-[var(--ink)]">{t.done}</p>
        <p className="mt-2 text-sm text-[var(--muted)]">{t.doneLead}</p>
      </div>
    );
  }

  return (
    <form onSubmit={submitKeepingFields(action)} className="rounded-3xl border border-[color:var(--line)] bg-[var(--paper)] p-6 shadow-[var(--shadow-card)] sm:p-8">
      <h2 className="font-serif text-2xl font-bold text-[var(--ink)] sm:text-3xl">{t.title}</h2>
      <p className="mt-2 text-sm leading-6 text-[var(--muted)]">{t.lead}</p>
      {/* Правило видно до того, как гость начал заполнять: календарь ранние даты
          и так не предложит, но человек должен понимать почему. */}
      {now < STAY_OPENS_AT && (
        <p className="mt-3 rounded-xl bg-[var(--glow)]/15 px-4 py-2.5 text-sm font-semibold text-[var(--accent-ink)]">
          {t.opens}
        </p>
      )}

      <input type="hidden" name="room" value={room} />
      <PageContextFields />
      <input type="hidden" name="locale" value={locale} />
      <div className="absolute left-[-9999px]" aria-hidden="true">
        <input type="text" name="company" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className={labelCls}>{t.checkin}</span>
          {/* Свой календарь, а не браузерное поле: в клетках видна цена ночи и
              занятые дни, которые выбрать нельзя. Браузерный это не умеет. */}
          <DatePicker
            name="checkin"
            label={t.checkin}
            locale={locale}
            minToday
            days={calendar}
            onMonthChange={setMonth}
            onChange={onCheckin}
            value={checkin}
          />
        </label>
        <label className="block">
          <span className={labelCls}>
            {t.checkout} <span className="font-normal normal-case">· {t.optional}</span>
          </span>
          <DatePicker
            name="checkout"
            label={t.checkout}
            locale={locale}
            minToday
            minDate={checkin ? nextDayISO(checkin) : undefined}
            days={outDays}
            onMonthChange={setMonth}
            onChange={setCheckout}
            // Кнопка «Продлить на ночь» ставит выезд сама — без этого в заявку
            // уходила прежняя дата, хотя подсказка уже обещала третью ночь.
            value={checkout}
          />
        </label>

        <label className="block">
          <span className={labelCls}>{t.adults}</span>
          <CountInput name="adults" min={1} max={maxGuests} value={adults} onValue={setAdults} className={field} />
        </label>
        <label className="block">
          <span className={labelCls}>{t.kids}</span>
          <CountInput name="kids" min={0} max={maxGuests} value={kids} onValue={setKids} className={field} />
        </label>

        <label className="block">
          <span className={labelCls}>{t.name}</span>
          <input name="name" required placeholder={t.namePh} autoComplete="name" className={field} />
        </label>
        <label className="block">
          <span className={labelCls}>{t.phone}</span>
          <input
            name="phone"
            type="tel"
            required
            inputMode="tel"
            placeholder="+998 __ ___ __ __"
            autoComplete="tel"
            className={field}
          />
        </label>

        <label className="block sm:col-span-2">
          <span className={labelCls}>
            {t.email} <span className="font-normal normal-case">· {t.optional}</span>
          </span>
          <input name="email" type="email" autoComplete="email" placeholder="mail@example.com" className={field} />
        </label>

        <label className="block sm:col-span-2">
          <span className={labelCls}>
            {t.comment} <span className="font-normal normal-case">· {t.optional}</span>
          </span>
          <textarea name="comment" rows={3} placeholder={t.commentPh} className={`${field} resize-none`} />
        </label>
      </div>

      {/* Галочка перед кнопкой, а не после: согласие даётся до действия.
          Ссылки открываются в новой вкладке — уходя читать оферту, гость не
          должен терять заполненную форму. */}
      <div className="mt-5">
        <LegalConsentFields locale={locale} includeRefund />
      </div>

      {state.error ? (
        <p className="mt-4 text-sm font-semibold text-[var(--rose,#b4413c)]">{state.error}</p>
      ) : null}

      {/*
        Ответ движка о выбранных датах.
        Показывается сразу после выбора заезда — узнать «занято» на последнем
        шаге, заполнив всю форму, гость воспринимает как обман. «Неизвестно»
        не показываем вовсе: строка «мы не смогли проверить» тревожит и ничего
        не даёт, а отправить в этом случае можно.
      */}
      {checking && (
        <p className="mt-5 text-sm font-semibold text-[var(--muted)]">{t.checking}</p>
      )}
      {!checking && avail?.status === "free" && (
        <p className="mt-5 rounded-xl bg-[var(--green,#3f7d52)]/12 px-4 py-2.5 text-sm font-bold text-[var(--green,#3f7d52)]">
          {t.free}
          {avail.price ? ` · ${priceFromText(avail.price, locale)}` : ""}
        </p>
      )}
      {/*
          Акция стоит СРАЗУ под строкой доступности, до кнопки отправки: это
          последний момент, когда гость ещё может передвинуть выезд. У варианта
          с двумя ночами есть кнопка — одно нажатие вместо возврата в календарь.

          Скидку применяет администратор: движок брони о ней не знает, поэтому
          сумму выше мы не пересчитываем — обещать цифру, которой нет в PMS,
          хуже, чем назвать бесплатную ночь словами.
      */}
      {(promo?.kind === "explain" || promo?.kind === "too-late") && (
        // Спокойная строка, без золотой рамки: это не предложение, а объяснение,
        // почему предложения нет. Соперничать с кнопкой отправки ему незачем.
        <p className="mt-3 text-xs font-semibold leading-5 text-[var(--muted)]">
          {promo.kind === "too-late"
            ? t.promoTooLate
                .replace("{until}", promoDate(promo.until, locale))
                .replace("{last}", promoDate(promo.lastCheckin, locale))
            : t.promoExplain}
        </p>
      )}

      {promo && (promo.kind === "third-free" || promo.kind === "offer-third") && (
        <div className="mt-3 rounded-xl border border-[color:var(--glow)]/45 bg-[var(--glow)]/12 px-4 py-3">
          <p className="text-sm font-bold text-[var(--ink)]">
            {promo.kind === "third-free" ? t.promoFree : t.promoOffer}
          </p>
          <p className="mt-1 text-xs font-semibold text-[var(--muted)]">{t.promoNote}</p>
          {promo.kind === "offer-third" && (
            <button
              type="button"
              onClick={() => setCheckout(promo.extendTo)}
              className="btn-press mt-2.5 rounded-lg bg-[var(--mountain)] px-3.5 py-2 text-xs font-bold text-white ring-1 ring-white/15"
            >
              {t.promoOfferCta}
            </button>
          )}
        </div>
      )}

      {!checking && busy && (
        <p className="mt-5 rounded-xl bg-[var(--rose,#b4413c)]/10 px-4 py-2.5 text-sm font-bold text-[var(--rose,#b4413c)]">
          {t.busy}
        </p>
      )}

      <button
        type="submit"
        disabled={pending || busy}
        className="btn-press mt-6 w-full rounded-full bg-gradient-to-b from-[var(--sun)] to-[var(--sun-dark)] px-6 py-3.5 text-base font-extrabold text-[var(--on-accent)] shadow-[0_12px_28px_-12px_rgba(220,140,0,0.9)] transition hover:brightness-[1.05] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? t.sending : t.send}
      </button>

      <p className="mt-3 text-center text-xs leading-5 text-[var(--muted)]">{t.note}</p>
    </form>
  );
}
