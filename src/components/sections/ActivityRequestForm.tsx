"use client";

import { useActionState, useEffect, useState } from "react";
import { submitActivityRequest } from "@/app/actions/activity";
import { contacts } from "@/content/contacts";
import type { ActivitySlug } from "@/content/activity-slugs";
import type { ActivityTariff } from "@/content/pricing";
import type { Locale } from "@/i18n/config";
import { CountInput } from "@/components/ui/CountInput";
import { DatePicker } from "@/components/ui/DatePicker";
import { Icon } from "@/components/ui/Icon";
import { LegalConsentFields } from "@/components/ui/LegalConsentFields";
import { PageContextFields } from "@/components/ui/PageContextFields";
import { CURRENCY, minutesLabel } from "@/lib/activity-price";
import { trackEvent } from "@/lib/analytics";
import { submitKeepingFields } from "@/lib/form-submit";
import { money } from "@/lib/tariff";

type Copy = {
  title: string;
  lead: string;
  duration: string;
  date: string;
  guests: string;
  rides: string;
  sleds: string;
  name: string;
  namePh: string;
  phone: string;
  message: string;
  messagePh: string;
  total: string;
  parking: (weekday: string, weekend: string) => string;
  send: string;
  sending: string;
  successTitle: string;
  successText: string;
  note: string;
  failed: string;
};

const COPY: Record<Locale, Copy> = {
  ru: {
    title: "Оставить заявку",
    lead: "Выберите время катания и дату. Администратор перезвонит, подтвердит время и состояние трассы.",
    duration: "Время катания",
    date: "Дата визита",
    guests: "Гостей",
    rides: "Сколько заездов",
    sleds: "Сколько санок",
    name: "Ваше имя",
    namePh: "Как к вам обращаться",
    phone: "Телефон",
    message: "Комментарий",
    messagePh: "Во сколько приедете, возраст детей…",
    total: "Предварительно к оплате",
    parking: (a, b) =>
      `Парковка оплачивается отдельно: ${a} сум за автомобиль в Пн–Чт, ${b} сум в Пт–Вс и праздничные дни.`,
    send: "Отправить заявку",
    sending: "Отправляем…",
    successTitle: "Заявка принята",
    successText: "Администратор свяжется с вами в ближайшее время и подтвердит время.",
    note: "Заявка — это ещё не оплата. Время подтверждает администратор, допуск к катанию — оператор на месте.",
    failed: `Не удалось отправить заявку. Позвоните нам: ${contacts.phone}`,
  },
  uz: {
    title: "Ariza qoldiring",
    lead: "Sayr vaqti va sanani tanlang. Administrator qönğiroq qilib, vaqtni va trassa holatini tasdiqlaydi.",
    duration: "Sayr vaqti",
    date: "Taşrif sanasi",
    guests: "Mehmonlar",
    rides: "Neça marta yuriş",
    sleds: "Neçta çana",
    name: "Ismingiz",
    namePh: "Sizga qanday murojaat qilaylik",
    phone: "Telefon",
    message: "Izoh",
    messagePh: "Soat neçada kelasiz, bolalar yoşi…",
    total: "Taxminiy tölov",
    parking: (a, b) =>
      `Avtoturargoh alohida tölanadi: Du–Pa har bir avtomobil uçun ${a} söm, Ju–Ya va bayram kunlari ${b} söm.`,
    send: "Arizani yuboriş",
    sending: "Yuborilmoqda…",
    successTitle: "Ariza qabul qilindi",
    successText: "Administrator tez orada boğlanib, vaqtni tasdiqlaydi.",
    note: "Ariza — bu hali tölov emas. Vaqtni administrator, sayrga ruxsatni joydagi operator tasdiqlaydi.",
    failed: `Arizani yuborib bölmadi. Bizga qönğiroq qiling: ${contacts.phone}`,
  },
  en: {
    title: "Send a request",
    lead: "Choose the ride time and a date. Our administrator will call back to confirm the time and the state of the track.",
    duration: "Ride time",
    date: "Visit date",
    guests: "Guests",
    rides: "Number of rides",
    sleds: "Number of sleds",
    name: "Your name",
    namePh: "What should we call you",
    phone: "Phone",
    message: "Comment",
    messagePh: "Arrival time, children's ages…",
    total: "Estimated total",
    parking: (a, b) =>
      `Parking is paid separately: ${a} UZS per car Mon–Thu, ${b} UZS Fri–Sun and on public holidays.`,
    send: "Send request",
    sending: "Sending…",
    successTitle: "Request received",
    successText: "Our administrator will contact you shortly to confirm the time.",
    note: "A request is not a payment. The administrator confirms the time; the operator on site decides who may ride.",
    failed: `We couldn't send your request. Please call us: ${contacts.phone}`,
  },
};

type State = { status: "idle" | "ok" | "error"; message?: string };
const initialState: State = { status: "idle" };

/** Обрыв связи не должен стереть заполненную форму — см. TopchanRequestForm. */
async function formAction(_prev: State, formData: FormData): Promise<State> {
  try {
    const res = await submitActivityRequest(formData);
    return res.ok ? { status: "ok" } : { status: "error", message: res.error };
  } catch (e) {
    console.error("[activity] submit failed:", e);
    const locale = (formData.get("locale") as string | null) ?? "ru";
    return { status: "error", message: (COPY[locale as Locale] ?? COPY.ru).failed };
  }
}

const field =
  "w-full min-h-14 rounded-xl border border-[color:var(--line)] bg-[var(--paper)] px-4 py-3 text-base text-[var(--ink)] outline-none transition-colors placeholder:text-[var(--muted)]/80 focus:border-[var(--glow)] focus:ring-2 focus:ring-[var(--glow)]/15";
const labelCls =
  "mb-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--muted)]";

export function ActivityRequestForm({
  locale,
  activity,
  eyebrow,
  tariff,
  parking,
}: {
  locale: Locale;
  activity: ActivitySlug;
  /** Название активности над заголовком формы. */
  eyebrow: string;
  /** Живой тариф: страница получила его на сервере. */
  tariff: ActivityTariff[];
  parking: { weekday: number; weekend: number };
}) {
  const t = COPY[locale] ?? COPY.ru;
  const [state, action, pending] = useActionState(formAction, initialState);
  const [minutes, setMinutes] = useState(tariff[0].minutes);
  const [quantity, setQuantity] = useState(1);
  const [guests, setGuests] = useState(activity === "sanki" ? 2 : 1);

  const price = tariff.find((x) => x.minutes === minutes)?.price ?? 0;
  const total = price * Math.max(quantity, 1);

  useEffect(() => {
    if (state.status === "ok") trackEvent("activity_request_submitted", { form: activity });
  }, [state.status, activity]);

  if (state.status === "ok") {
    return (
      <div role="status" className="rounded-3xl border border-[color:var(--line)] bg-[var(--surface-warm)] p-8 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--green)]/12">
          <Icon name="check" className="h-7 w-7 text-[var(--green)]" />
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

  return (
    <div className="rounded-3xl border border-[color:var(--line)] bg-[var(--surface-warm)] p-6 shadow-[var(--shadow-card)] sm:p-9">
      <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--accent-ink)]">{eyebrow}</p>
      <h2 className="mt-3 font-serif text-3xl font-semibold leading-tight text-[var(--ink)] sm:text-4xl">{t.title}</h2>
      <p className="mt-3 max-w-xl text-sm leading-6 text-[var(--muted)] sm:text-base sm:leading-7">{t.lead}</p>

      <form onSubmit={submitKeepingFields(action)} className="mt-7 space-y-4">
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="activity" value={activity} />
        <PageContextFields />
        <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label>
            Company
            <input type="text" name="company" tabIndex={-1} autoComplete="off" />
          </label>
        </div>

        {/* Тариф и есть выбор: цена стоит на самой кнопке времени, отдельная
            таблица над формой повторяла бы то же самое. */}
        <fieldset>
          <legend className={labelCls}>{t.duration}</legend>
          <div className={`grid grid-cols-1 gap-3 ${tariff.length > 2 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
            {tariff.map((x) => (
              <label
                key={x.minutes}
                className="flex min-h-14 cursor-pointer items-baseline justify-between gap-3 rounded-2xl border border-[color:var(--line)] bg-[var(--paper)] px-4 py-3.5 transition-colors has-[:checked]:border-[var(--glow)] has-[:checked]:bg-[var(--glow)]/10 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[var(--glow)]/60 sm:flex-col sm:justify-start sm:gap-1"
              >
                <input
                  type="radio"
                  name="minutes"
                  value={x.minutes}
                  checked={minutes === x.minutes}
                  onChange={() => setMinutes(x.minutes)}
                  className="sr-only"
                />
                <span className="text-sm font-semibold text-[var(--ink)]">{minutesLabel(x.minutes, locale)}</span>
                <span className="whitespace-nowrap font-serif lining-nums text-lg font-bold text-[var(--ink)]">
                  {money(x.price)} <span className="text-xs font-bold text-[var(--muted)]">{CURRENCY[locale]}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <DatePicker name="date" label={t.date} locale={locale} minToday />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block">
            <span className={labelCls}>{activity === "sanki" ? t.sleds : t.rides}</span>
            <CountInput name="quantity" min={1} max={50} value={quantity} onValue={setQuantity} className={field} />
          </label>
          <label className="block">
            <span className={labelCls}>{t.guests}</span>
            <CountInput name="guests" min={1} max={200} value={guests} onValue={setGuests} className={field} />
          </label>
        </div>

        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 rounded-2xl bg-[var(--accent)]/[0.08] px-4 py-3.5">
          <span className="text-sm font-semibold text-[var(--ink)]">{t.total}</span>
          <span className="whitespace-nowrap font-serif lining-nums text-2xl font-bold text-[var(--ink)]" aria-live="polite">
            {money(total)} <span className="text-sm font-bold text-[var(--muted)]">{CURRENCY[locale]}</span>
          </span>
        </div>
        <p className="text-xs leading-5 text-[var(--muted)]">{t.parking(money(parking.weekday), money(parking.weekend))}</p>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
            <input
              name="phone"
              required
              type="tel"
              inputMode="tel"
              placeholder="+998 __ ___ __ __"
              autoComplete="tel"
              className={field}
            />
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
          <p className="mt-3 max-w-md text-xs leading-5 text-[var(--muted)]">{t.note}</p>
        </div>
      </form>
    </div>
  );
}
