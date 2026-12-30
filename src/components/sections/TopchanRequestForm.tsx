"use client";

import { Fragment, useActionState, useEffect, useState } from "react";
import { submitTopchanRequest } from "@/app/actions/topchan";
import { priceLabels, priceList, topchanPricing } from "@/content/pricing";
import { resolvePricing, type LivePricing } from "@/lib/pricing-resolve";
import { contacts } from "@/content/contacts";
import { CountInput } from "@/components/ui/CountInput";
import { DatePicker } from "@/components/ui/DatePicker";
import { Icon } from "@/components/ui/Icon";
import { clock } from "@/components/ui/Clock";
import { LegalConsentFields } from "@/components/ui/LegalConsentFields";
import { trackEvent } from "@/lib/analytics";
import { text } from "@/lib/localize";
import { isWeekendISO, money } from "@/lib/tariff";
import type { Locale } from "@/i18n/config";
import { PageContextFields } from "@/components/ui/PageContextFields";
import { poolClosure } from "@/content/pool-closure";
import { submitKeepingFields } from "@/lib/form-submit";

const COPY: Record<
  Locale,
  {
    eyebrow: string;
    title: string;
    lead: string;
    date: string;
    guests: string;
    guestsHint: (n: number) => string;
    name: string;
    namePh: string;
    phone: string;
    message: string;
    messagePh: string;
    send: string;
    sending: string;
    successTitle: string;
    successText: string;
    note: string;
    failed: string;
    priceTitle: string;
    topchan: string;
    allWeek: string;
    extrasTitle: string;
    poolTitle: string;
    poolAdults: string;
    poolKids: string;
    towels: string;
    total: string;
    freeNote: string;
    parkingNote: (weekday: string, weekend: string) => string;
  }
> = {
  ru: {
    eyebrow: `Топчан в пикник-зоне · ${topchanPricing.hours}`,
    title: "Оставить заявку",
    lead: "Выберите дату и число гостей — администратор перезвонит, подтвердит свободный топчан и забронирует его.",
    date: "Дата визита",
    guests: "Гостей",
    guestsHint: (n) => `Понадобится топчанов: ${n}`,
    name: "Ваше имя",
    namePh: "Как к вам обращаться",
    phone: "Телефон",
    message: "Комментарий",
    messagePh: "Время приезда, пожелания…",
    send: "Отправить заявку",
    sending: "Отправляем…",
    successTitle: "Заявка принята",
    successText: "Администратор свяжется с вами в ближайшее время и подтвердит бронь.",
    note: "Заявка — это ещё не оплата; оплата аренды не возвращается. Место закрепляет администратор: пока он не подтвердил, топчан не забронирован. Приехавшим без заявки свободный топчан не гарантирован.",
    failed: `Не удалось отправить заявку. Позвоните нам: ${contacts.phone}`,
    priceTitle: "Стоимость",
    topchan: `Топчан в пикник-зоне (до ${topchanPricing.capacity} чел.)`,
    allWeek: "всю неделю",
    extrasTitle: "Добавить к отдыху",
    poolTitle: "Доступ в бассейн",
    poolAdults: "Взрослые и дети 15+",
    poolKids: "Дети 5–15 лет",
    towels: "Полотенца",
    total: "Предварительно к оплате",
    freeNote: `Топчан — крытая площадка с курпачами в пикник-зоне, рядом мангал и казан${poolClosure.closed ? "" : "; это НЕ бунгало у бассейна, они бронируются отдельно на странице бассейна"}. Топчан оплачивается целиком, не с человека: один вмещает до ${topchanPricing.capacity} гостей. Свои продукты и свой мангал привозить можно. Работаем ежедневно ${topchanPricing.hours}.`,
    parkingNote: (a, b) => `Парковка оплачивается отдельно: ${a} сум за автомобиль в пн–чт, ${b} сум в пт–вс и праздничные дни. Проживающим бесплатно.`,
  },
  uz: {
    eyebrow: `Piknik zonasidagi topçan · ${topchanPricing.hours}`,
    title: "Ariza qoldiring",
    lead: "Sana va mehmonlar sonini tanlang — administrator qönğiroq qilib, böş topçanni tasdiqlaydi va band qiladi.",
    date: "Taşrif sanasi",
    guests: "Mehmonlar",
    guestsHint: (n) => `Kerakli topçanlar: ${n}`,
    name: "Ismingiz",
    namePh: "Sizga qanday murojaat qilaylik",
    phone: "Telefon",
    message: "Izoh",
    messagePh: "Keliş vaqti, tilaklar…",
    send: "Arizani yuboriş",
    sending: "Yuborilmoqda…",
    successTitle: "Ariza qabul qilindi",
    successText: "Administrator tez orada boğlanib, bronni tasdiqlaydi.",
    note: "Ariza — bu hali tölov emas; ijara tölovi qaytarilmaydi. Joyni administrator biriktiradi: u tasdiqlamagunça topçan band qilinmagan. Arizasiz kelganlarga böş topçan kafolatlanmaydi.",
    failed: `Arizani yuborib bölmadi. Bizga qönğiroq qiling: ${contacts.phone}`,
    priceTitle: "Narxi",
    topchan: `Piknik zonasidagi topçan (${topchanPricing.capacity} kişigaça)`,
    allWeek: "butun hafta",
    extrasTitle: "Dam olişga qöşiş",
    poolTitle: "Basseynga kiriş",
    poolAdults: "Kattalar va 15+ bolalar",
    poolKids: "5–15 yoşli bolalar",
    towels: "Soçiqlar",
    total: "Taxminiy tölov",
    freeNote: `Topçan — piknik zonasidagi kurpaçali soyabonli maydonça, yonida mangal va qozon${poolClosure.closed ? "" : "; bu basseyn yonidagi bungalo EMAS, ular basseyn sahifasida alohida bron qilinadi"}. Topçan kişi boşiga emas, butun topçan uçun tölanadi: bittasiga ${topchanPricing.capacity} kişigaça siğadi. Öz mahsulotlaringiz va mangalingizni olib keliş mumkin. Har kuni ${topchanPricing.hours} işlaymiz.`,
    parkingNote: (a, b) => `Avtoturargoh alohida tölanadi: Du–Pa har bir avtomobil uçun ${a} söm, Ju–Ya va bayram kunlari ${b} söm. Yaşovçilar uçun bepul.`,
  },
  en: {
    eyebrow: `Topchan in the picnic zone · ${topchanPricing.hours}`,
    title: "Send a request",
    lead: "Pick a date and the number of guests — our administrator will call back, confirm a free topchan and hold it for you.",
    date: "Visit date",
    guests: "Guests",
    guestsHint: (n) => `Topchans needed: ${n}`,
    name: "Your name",
    namePh: "What should we call you",
    phone: "Phone",
    message: "Comment",
    messagePh: "Arrival time, preferences…",
    send: "Send request",
    sending: "Sending…",
    successTitle: "Request received",
    successText: "Our administrator will contact you shortly to confirm the booking.",
    note: "A request is not a payment; the rental payment is non-refundable. The administrator holds the platform: until they confirm, nothing is booked. If you arrive without a request, a free topchan is not guaranteed.",
    failed: `We couldn't send your request. Please call us: ${contacts.phone}`,
    priceTitle: "Price",
    topchan: `Topchan in the picnic zone (up to ${topchanPricing.capacity} people)`,
    allWeek: "all week",
    extrasTitle: "Add to your day",
    poolTitle: "Pool access",
    poolAdults: "Adults and ages 15+",
    poolKids: "Children 5–15",
    towels: "Towels",
    total: "Estimated total",
    freeNote: `A topchan is a covered platform with kurpacha cushions in the picnic zone, with a grill and a kazan beside it${poolClosure.closed ? "" : " — it is NOT a poolside bungalow; those are booked separately on the pool page"}. A topchan is charged as a whole, not per person: one seats up to ${topchanPricing.capacity} guests. You may bring your own food and your own grill. Open daily ${topchanPricing.hours}.`,
    parkingNote: (a, b) => `Parking is paid separately: ${a} UZS per car Mon–Thu, ${b} UZS Fri–Sun and on public holidays. Free for staying guests.`,
  },
};

type State = { status: "idle" | "ok" | "error"; message?: string };
const initialState: State = { status: "idle" };

/**
 * A rejection here — a dropped connection on a mountain road, a redeploy while
 * the page was open — would propagate out of useActionState and be re-thrown
 * during render, handing the whole page to the error boundary and taking the
 * guest's name, phone and date with it. Caught, it becomes a message beside a
 * form that still holds everything they typed.
 */
async function formAction(_prev: State, formData: FormData): Promise<State> {
  try {
    const res = await submitTopchanRequest(formData);
    return res.ok ? { status: "ok" } : { status: "error", message: res.error };
  } catch (e) {
    console.error("[topchan] submit failed:", e);
    const locale = (formData.get("locale") as string | null) ?? "ru";
    return { status: "error", message: (COPY[locale as Locale] ?? COPY.ru).failed };
  }
}

const field =
  "w-full min-h-14 rounded-xl border border-[color:var(--line)] bg-[var(--paper)] px-4 py-3 text-base text-[var(--ink)] outline-none transition-colors placeholder:text-[var(--muted)]/80 focus:border-[var(--glow)] focus:ring-2 focus:ring-[var(--glow)]/15";
const labelCls =
  "mb-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--muted)]";

/** The cooking rentals, in the order the operator's poster lists them. */
const EXTRA_KEYS = ["kazan", "mangal", "firewood", "charcoal"] as const;

export function TopchanRequestForm({
  locale,
  pricing,
}: {
  locale: Locale;
  /**
 * Live tariff. Defaults to the code's constants, so this component still
 * renders standalone (tests, storybook) without a server round-trip.
 */
  pricing?: LivePricing;
}) {
  const live = pricing ?? resolvePricing();
  const t = COPY[locale] ?? COPY.ru;
  const [state, action, pending] = useActionState(formAction, initialState);

  // Mirrored in the server action, which recomputes everything from the posted
  // fields — this copy exists only so the guest sees the number before sending.
  const [guests, setGuests] = useState(8);
  const [weekend, setWeekend] = useState(false);
  const [extras, setExtras] = useState<Record<string, number>>({});
  const [poolAdults, setPoolAdults] = useState(0);
  const [poolKids, setPoolKids] = useState(0);
  const [towels, setTowels] = useState(0);


  const band = <T extends { weekday: number; weekend: number }>(x: T) =>
    weekend ? x.weekend : x.weekday;

  /**
   * Название — из кода, цена — живая. Раньше здесь стояла цена из кода, а
   * сервер считал по админке: гость видел уголь за 30 000, а в заявку уходило
   * 50 000 (найдено 30.12.2026).
   */
  const extraItem = (key: string) => {
    const item = priceList.find((p) => p.key === key);
    const rate = live.extras.find((p) => p.key === key);
    return item && rate ? { ...item, weekday: rate.weekday, weekend: rate.weekend } : undefined;
  };

  // A party of nine needs two topchans — derived, never asked, so nobody has to
  // work out that the price is per platform rather than per head.
  const topchans = Math.max(Math.ceil(guests / topchanPricing.capacity), 1);

  const total =
    topchans * band(live.topchan) +
    poolAdults * band(live.pool.adult) +
    poolKids * band(live.pool.child) +
    towels * live.pool.extras.towel +
    EXTRA_KEYS.reduce((sum, key) => {
      const item = extraItem(key);
      return item ? sum + (extras[key] ?? 0) * band(item) : sum;
    }, 0);

  useEffect(() => {
    if (state.status === "ok") trackEvent("topchan_request_submitted", { form: "topchan" });
  }, [state.status]);

  if (state.status === "ok") {
    return (
      <div className="rounded-3xl border border-[color:var(--line)] bg-[var(--surface-warm)] p-8 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--green)]/12">
          <svg className="h-7 w-7 text-[var(--green)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <p className="font-serif text-2xl font-semibold text-[var(--ink)]">{t.successTitle}</p>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[var(--muted)]">{t.successText}</p>
        <a
          href={`tel:${contacts.phone.replaceAll(" ", "")}`}
          className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-[var(--accent-ink)] hover:text-[var(--ink)]"
        >
          <Icon name="phone" className="h-4 w-4" />
          {contacts.phone}
        </a>
      </div>
    );
  }

  const allFlat =
    live.topchan.weekday === live.topchan.weekend &&
    EXTRA_KEYS.every((key) => {
      const item = extraItem(key);
      return !item || item.weekday === item.weekend;
    });

  return (
    <div className="rounded-3xl border border-[color:var(--line)] bg-[var(--surface-warm)] p-6 shadow-[var(--shadow-card)] sm:p-9">
      <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--accent-ink)]">{clock(t.eyebrow)}</p>
      <h3 className="mt-3 font-serif text-3xl font-semibold leading-tight text-[var(--ink)] sm:text-4xl">{t.title}</h3>
      <p className="mt-3 max-w-xl text-sm leading-6 text-[var(--muted)] sm:text-base sm:leading-7">{t.lead}</p>

      {/* The topchan and the entry fee double at the weekend; the grill, the
          firewood and the charcoal cost the same seven days a week. Printing
          two identical columns for those reads as a bug, so they collapse to
          one number labelled "all week". */}
      <div className="mt-7">
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--muted)]">{t.priceTitle}</p>
        {/* One grid for the whole table — see the note in PoolRequestForm: a
            per-row grid sizes its `auto` tracks from that row alone, so the
            column headings drifted away from the numbers beneath them. */}
        <div className="mt-3 overflow-hidden rounded-2xl border border-[color:var(--line)] bg-[var(--paper)]">
          <div className="grid grid-cols-[1fr_auto_auto] px-4">
            {/* Будни и выходные в шапке нужны, только когда хоть одна цена
                различается: с единым тарифом заголовки стояли над пустотой. */}
            {allFlat ? null : (
              <>
                <span className="border-b border-[color:var(--line)] py-2.5" />
                <span className="border-b border-[color:var(--line)] py-2.5 pl-4 text-right text-[11px] font-bold uppercase leading-tight tracking-wider text-[var(--muted)]">
                  {text(priceLabels.weekdaysLabel, locale)}
                </span>
                <span className="border-b border-[color:var(--line)] py-2.5 pl-4 text-right text-[11px] font-bold uppercase leading-tight tracking-wider text-[var(--accent-ink)]">
                  {text(priceLabels.weekendLabel, locale)}
                </span>
              </>
            )}

            {[
              [t.topchan, live.topchan] as const,
            ].map(([label, rate]) => {
              // Ровно та же логика, что и у расходников ниже: с 2026-08-08 у
              // топчана единый тариф, и две одинаковые колонки читались бы как
              // ошибка вёрстки, а не как «цена одна на всю неделю».
              const flat = rate.weekday === rate.weekend;
              const cell = "border-b border-[color:var(--line)] py-3";
              return (
                <Fragment key={label}>
                  <span className={`${cell} pr-2 text-sm text-[var(--ink)]`}>{label}</span>
                  {flat ? (
                    <span className={`${cell} col-span-2 pl-4 text-right font-serif lining-nums text-lg font-bold text-[var(--ink)]`}>
                      {money(rate.weekday)}{" "}
                      <span className="font-sans text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
                        {t.allWeek}
                      </span>
                    </span>
                  ) : (
                    <>
                      <span className={`${cell} pl-4 text-right font-serif lining-nums text-lg font-bold text-[var(--ink)]`}>
                        {money(rate.weekday)}
                      </span>
                      <span className={`${cell} pl-4 text-right font-serif lining-nums text-lg font-bold text-[var(--accent-ink)]`}>
                        {money(rate.weekend)}
                      </span>
                    </>
                  )}
                </Fragment>
              );
            })}

            {EXTRA_KEYS.map((key) => {
              const item = extraItem(key);
              if (!item) return null;
              // The grill, the firewood and the charcoal cost the same seven
              // days a week; two identical columns would read as a bug.
              const flat = item.weekday === item.weekend;
              const cell = "border-b border-[color:var(--line)] py-3";
              return (
                <Fragment key={key}>
                  <span className={`${cell} pr-2 text-sm text-[var(--ink)]`}>
                    {item.title[locale]}
                    {item.subtitle ? <span className="text-[var(--muted)]"> · {item.subtitle[locale]}</span> : null}
                  </span>
                  {flat ? (
                    <span className={`${cell} col-span-2 pl-4 text-right font-serif lining-nums text-lg font-bold text-[var(--ink)]`}>
                      {money(item.weekday)}{" "}
                      <span className="font-sans text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">{t.allWeek}</span>
                    </span>
                  ) : (
                    <>
                      <span className={`${cell} pl-4 text-right font-serif lining-nums text-lg font-bold text-[var(--ink)]`}>
                        {money(item.weekday)}
                      </span>
                      <span className={`${cell} pl-4 text-right font-serif lining-nums text-lg font-bold text-[var(--accent-ink)]`}>
                        {money(item.weekend)}
                      </span>
                    </>
                  )}
                </Fragment>
              );
            })}
          </div>
          <div className="px-4 py-3 text-xs leading-5 text-[var(--muted)]">{clock(t.freeNote)}</div>
        </div>
      </div>

      <p className="mt-4 rounded-2xl border border-[color:var(--glow)]/45 bg-[var(--glow)]/10 px-4 py-3 text-sm leading-6 text-[var(--ink)]">
        <strong>{t.parkingNote(money(live.parking), money(live.parkingWeekend))}</strong>
      </p>

      <form onSubmit={submitKeepingFields(action)} className="mt-7 space-y-4">
        <input type="hidden" name="locale" value={locale} />
        <PageContextFields />
        {/* Honeypot — invisible to humans, filled only by bots */}
        <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label>
            Company
            <input type="text" name="company" tabIndex={-1} autoComplete="off" />
          </label>
        </div>

        <DatePicker
          name="date"
          label={t.date}
          locale={locale}
          minToday
          onChange={(iso) => setWeekend(isWeekendISO(iso))}
        />

        {/* Parking is free for topchan visitors — only tubing pays for it. */}
        <div className="grid gap-3">
          <label className="block">
            <span className={labelCls}>{t.guests}</span>
            <CountInput name="guests" min={1} max={240} value={guests} onValue={setGuests} className={field} />
            <span className="mt-1.5 block text-xs font-semibold text-[var(--accent-ink)]">
              {t.guestsHint(topchans)}
            </span>
          </label>
        </div>

        {/* Upsells. Everything here is optional and starts at zero, so the
            total a guest sees before touching them is the plain topchan price. */}
        <div className="rounded-2xl border border-[color:var(--line)] bg-[var(--paper)] p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--muted)]">{t.extrasTitle}</p>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {EXTRA_KEYS.map((key) => {
              const item = extraItem(key);
              if (!item) return null;
              return (
                <label key={key} className="block">
                  <span className={labelCls}>
                    {item.title[locale]} ({money(band(item))})
                  </span>
                  <CountInput
                    name={key}
                    max={50}
                    value={extras[key] ?? 0}
                    onValue={(v) => setExtras((x) => ({ ...x, [key]: v }))}
                    className={field}
                  />
                </label>
              );
            })}
          </div>

          {/* Бассейн закрыт до летнего сезона — добавить его к топчану нельзя.
              Поля вернутся вместе с флагом closed: false. */}
          {!poolClosure.closed && (
          <>
          <p className="mt-5 text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--muted)]">{t.poolTitle}</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <label className="block">
              <span className={labelCls}>{t.poolAdults} ({money(band(live.pool.adult))})</span>
              <CountInput name="poolAdults" max={200} value={poolAdults} onValue={setPoolAdults} className={field} />
            </label>
            <label className="block">
              <span className={labelCls}>{t.poolKids} ({money(band(live.pool.child))})</span>
              <CountInput name="poolKids" max={200} value={poolKids} onValue={setPoolKids} className={field} />
            </label>
            <label className="block">
              <span className={labelCls}>{t.towels} ({money(live.pool.extras.towel)})</span>
              <CountInput name="towels" max={50} value={towels} onValue={setTowels} className={field} />
            </label>

          </div>
          </>
          )}
        </div>

        {/* Running total. The administrator confirms it, but a guest should not
            have to do this arithmetic in their head before pressing send. */}
        <div className="flex items-baseline justify-between rounded-2xl bg-[var(--accent)]/[0.08] px-4 py-3.5">
          <span className="text-sm font-semibold text-[var(--ink)]">{t.total}</span>
          <span className="whitespace-nowrap font-serif lining-nums text-2xl font-bold text-[var(--ink)]">
            {money(total)}{" "}
            <span className="text-sm font-bold text-[var(--muted)]">
              {text(priceLabels.currencyShort, locale)}
            </span>
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className={labelCls}>
              <Icon name="user" className="h-3 w-3" />
              {t.name}
            </span>
            <input name="name" required placeholder={t.namePh} autoComplete="name" className={field} />
          </label>
          <label className="block">
            <span className={labelCls}>
              <Icon name="phone" className="h-3 w-3" />
              {t.phone}
            </span>
            <input name="phone" required type="tel" inputMode="tel" placeholder="+998 __ ___ __ __"
              autoComplete="tel" className={field} />
          </label>
        </div>

        <label className="block">
          <span className={labelCls}>{t.message}</span>
          <textarea name="message" rows={3} placeholder={t.messagePh} className={`${field} resize-none`} />
        </label>

        <LegalConsentFields locale={locale} includeActivityRules />

        {state.status === "error" && state.message && (
          <p role="alert" className="rounded-xl bg-[#c0392b]/10 px-4 py-3 text-sm font-semibold text-[#c0392b]">
            {state.message}
          </p>
        )}

        <div className="pt-1">
          <button
            type="submit"
            disabled={pending}
            className="btn-press w-full rounded-full bg-gradient-to-b from-[var(--sun)] to-[var(--sun-dark)] px-8 py-4.5 text-base font-extrabold text-[var(--on-accent)] shadow-[0_12px_30px_-8px_rgba(220,140,0,0.6)] transition-all hover:brightness-[1.04] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:text-lg"
          >
            {pending ? t.sending : t.send}
          </button>
          <p className="mt-3 max-w-md text-xs leading-5 text-[var(--muted)]">{clock(t.note)}</p>
        </div>
      </form>
    </div>
  );
}
