"use client";

import { useState } from "react";
import { EVENT_MODELS, EVENT_TERMS } from "@/content/partners-events";
import { PARTNER_CONTACTS as C } from "@/content/partners-offer";
import { trackEvent } from "@/lib/analytics";

/** Заявка на мероприятие: собирает черновик в Telegram, отправляет сам партнёр. */
export function EventRequest() {
  const [model, setModel] = useState<string>(EVENT_MODELS[0].title);
  const [form, setForm] = useState({ idea: "", date: "", guests: "", company: "", reply: "" });
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const message = [
    "Здравствуйте! Хочу обсудить мероприятие на CHIMGAN DARBAZA.",
    `Формат участия: ${model}`,
    form.idea && `Мероприятие: ${form.idea}`,
    form.date && `Когда: ${form.date}`,
    form.guests && `Гостей: ${form.guests}`,
    form.company && `Имя и компания: ${form.company}`,
    form.reply && `Контакт: ${form.reply}`,
  ].filter(Boolean).join("\n");

  const field = "mt-1.5 w-full rounded-xl border border-[var(--line)] bg-white px-4 py-3 text-base outline-none transition focus:border-[var(--sun)] focus:ring-2 focus:ring-[var(--sun)]/30";

  return (
    <div className="grid gap-10 lg:grid-cols-2">
      <div>
        <h2 className="font-serif text-4xl font-bold leading-[1.05] sm:text-5xl">Обсудим ваше мероприятие</h2>
        <p className="mt-4 max-w-xl leading-7 text-[var(--muted)]">Расскажите об идее, дате и числе гостей. Предложим зоны и программу. {EVENT_TERMS}</p>
        <ul className="mt-6 space-y-2">
          <li><a className="font-bold underline" href={C.telegram} target="_blank" rel="noopener noreferrer">Telegram {C.telegramLabel}</a></li>
          <li><a className="font-bold underline" href={C.tel}>{C.phoneLabel}</a></li>
          <li><a className="break-all font-bold underline" href={`mailto:${C.email}`}>{C.email}</a></li>
        </ul>
        <p className="mt-4 text-sm text-[var(--muted)]">{C.hours}</p>
      </div>
      <form
        className="rounded-3xl bg-white p-6 shadow-[var(--shadow-card)] sm:p-8"
        onSubmit={(e) => {
          e.preventDefault();
          trackEvent("partner_event_request", { model });
          window.open(`${C.telegram}?text=${encodeURIComponent(message)}`, "_blank", "noopener");
        }}
      >
        <label className="block text-sm font-semibold">
          Формат участия
          <select className={field} value={model} onChange={(e) => setModel(e.target.value)}>
            {EVENT_MODELS.map((m) => <option key={m.key}>{m.title}</option>)}
          </select>
        </label>
        <label className="mt-4 block text-sm font-semibold">
          Что хотите провести
          <textarea className={field} rows={2} value={form.idea} onChange={set("idea")} placeholder="Фестиваль, праздник компании, вечеринка" />
        </label>
        <div className="grid gap-x-4 sm:grid-cols-2">
          <label className="mt-4 block text-sm font-semibold">
            Желаемая дата
            <input className={field} value={form.date} onChange={set("date")} placeholder="Например, июль, выходные" />
          </label>
          <label className="mt-4 block text-sm font-semibold">
            Число гостей
            <input className={field} value={form.guests} onChange={set("guests")} inputMode="numeric" placeholder="Например, 600" />
          </label>
        </div>
        <label className="mt-4 block text-sm font-semibold">
          Имя и компания
          <input className={field} value={form.company} onChange={set("company")} autoComplete="organization" />
        </label>
        <label className="mt-4 block text-sm font-semibold">
          Удобный контакт
          <input className={field} value={form.reply} onChange={set("reply")} placeholder="Телефон, почта или Telegram" />
        </label>
        <button type="submit" className="mt-6 w-full rounded-full bg-[var(--sun)] px-6 py-3.5 font-bold text-[var(--on-accent)] transition hover:bg-[var(--sun-dark)] hover:text-white">Открыть заявку в Telegram</button>
        <p className="mt-3 text-center text-xs text-[var(--muted)]">Черновик откроется в Telegram. Проверьте и отправьте.</p>
      </form>
    </div>
  );
}
