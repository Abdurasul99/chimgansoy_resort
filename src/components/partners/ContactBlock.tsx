"use client";

import { useState } from "react";
import { EARLY_PRICE, PARTNER_CONTACTS as C, RATES, industryByKey, selectedRateTotals, fmtSum } from "@/content/partners-offer";
import { trackEvent } from "@/lib/analytics";
import { useOfferOptional } from "./OfferState";

/**
 * Прямой контакт с командой партнёрств (макет Codex): Telegram, WhatsApp,
 * звонок, почта. Быстрая форма собирает текст с выбранными зонами и отраслью
 * и открывает Telegram — партнёр проверяет сообщение и отправляет сам.
 */
export function ContactBlock() {
  const offer = useOfferOptional();
  const [company, setCompany] = useState("");
  const [task, setTask] = useState("");
  const [reply, setReply] = useState("");

  const zones = offer ? RATES.filter((r) => offer.selected.includes(r.id)).map((r) => r.name) : [];
  const totals = selectedRateTotals(offer?.selected ?? []);
  const ind = industryByKey(offer?.industry);
  const all = offer?.mode === "all" && zones.length === RATES.length;

  const message = [
    "Здравствуйте! Хочу обсудить размещение бренда на CHIMGAN DARBAZA.",
    company && `Имя и компания: ${company}`,
    ind && `Отрасль: ${ind.title}`,
    all ? "Интересует: весь курорт (полный набор)" : zones.length > 0 && `Локации: ${zones.join(", ")}`,
    totals.chosen.length > 0 && `Выбрано локаций: ${totals.zones}`,
    ...totals.chosen.map(rate => `${rate.name}: ${fmtSum(rate.total)} за ${rate.months} мес.`),
    totals.chosen.length > 0 && `Итого в месяц: ${fmtSum(totals.monthly)}. За минимальные сроки: ${fmtSum(totals.total)}. ${EARLY_PRICE.title}, ${EARLY_PRICE.badge}. Без НДС, монтажа и печати.`,
    totals.chosen.length > 0 && "Итоговую стоимость пакета согласуем на переговорах.",
    task && `Задача: ${task}`,
    reply && `Контакт: ${reply}`,
  ]
    .filter(Boolean)
    .join("\n");

  const links = [
    { href: C.telegram, title: "Telegram", sub: C.telegramLabel, ev: "telegram" },
    { href: C.whatsapp, title: "WhatsApp", sub: C.phoneLabel, ev: "whatsapp" },
    { href: C.tel, title: "Позвонить", sub: C.phoneLabel, ev: "call" },
    { href: `mailto:${C.email}`, title: "Написать на почту", sub: C.email, ev: "email" },
  ];
  const field = "mt-1.5 w-full rounded-xl border border-[var(--line)] bg-white px-4 py-3 text-base outline-none transition focus:border-[var(--sun)] focus:ring-2 focus:ring-[var(--sun)]/30";

  return (
    <div className="grid gap-10 lg:grid-cols-2">
      <div>
        <h2 className="font-serif text-4xl font-bold leading-[1.05] sm:text-5xl">Обсудим размещение для вашего бренда</h2>
        <p className="mt-4 max-w-xl text-base leading-7 text-[var(--muted)]">Расскажите, что хотите продвигать. Подберём локации, формат и сезон под вашу задачу.</p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {links.map((l) => (
            <a
              key={l.title}
              href={l.href}
              target={l.href.startsWith("http") ? "_blank" : undefined}
              rel={l.href.startsWith("http") ? "noopener noreferrer" : undefined}
              onClick={() => trackEvent("partner_contact", { channel: l.ev })}
              className="rounded-2xl border border-[var(--line)] bg-white p-4 transition hover:-translate-y-0.5 hover:border-[var(--sun)]"
            >
              <span className="block font-bold">{l.title}</span>
              <span className="block break-all text-sm text-[var(--muted)]">{l.sub}</span>
            </a>
          ))}
        </div>
        <p className="mt-4 text-sm text-[var(--muted)]">
          {C.hours} · {C.address}
        </p>
      </div>

      <form id="request-form"
        className="scroll-mt-44 rounded-3xl bg-white p-6 shadow-[var(--shadow-card)] sm:p-8"
        onSubmit={(e) => {
          e.preventDefault();
          trackEvent("partner_request_telegram", { zones: zones.length, industry: ind?.key ?? null });
          // Черновик в Telegram (public username link + text); отправляет сам пользователь.
          window.open(`${C.telegram}?text=${encodeURIComponent(message)}`, "_blank", "noopener");
        }}
      >
        <h3 className="font-serif text-2xl font-bold">Оформить заявку</h3>
        {(zones.length > 0 || ind) && (
          <p className="mt-3 rounded-2xl bg-[var(--sun)]/12 px-4 py-3 text-sm" aria-live="polite">
            {ind && (
              <>
                Отрасль: <b>{ind.title}</b>
                <br />
              </>
            )}
            {all ? (
              <>
                Выбрано: <b>весь курорт</b>
              </>
            ) : (
              zones.length > 0 && (
                <>
                  Локации: <b>{zones.join(", ")}</b>
                </>
              )
            )}
          </p>
        )}
        {totals.chosen.length > 0 && <div className="mt-4 rounded-2xl bg-[var(--surface)] p-4" aria-live="polite">
          <p className="font-bold">Выбрано локаций · {totals.zones}</p>
          <p>{fmtSum(totals.monthly)} в месяц</p>
          <p className="font-bold">{fmtSum(totals.total)} за минимальные сроки</p>
          <p className="mt-1 text-xs">{EARLY_PRICE.title}, {EARLY_PRICE.badge}. Без НДС, монтажа и печати. Итоговую стоимость согласуем на переговорах.</p>
        </div>}
        <label className="mt-4 block text-sm font-semibold">
          Имя и компания
          <input className={field} value={company} onChange={(e) => setCompany(e.target.value)} autoComplete="organization" placeholder="Например, Анна, компания …" />
        </label>
        <label className="mt-4 block text-sm font-semibold">
          Что хотите разместить
          <textarea className={field} rows={3} value={task} onChange={(e) => setTask(e.target.value)} placeholder="Продукт, сезон или интересующие локации" />
        </label>
        <label className="mt-4 block text-sm font-semibold">
          Удобный контакт
          <input className={field} value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Телефон, рабочая почта или Telegram" />
        </label>
        <button type="submit" className="mt-6 w-full rounded-full bg-[var(--sun)] px-6 py-3.5 font-bold text-[var(--on-accent)] transition hover:bg-[var(--sun-dark)] hover:text-white">
          Открыть заявку в Telegram
        </button>
        <p className="mt-3 text-center text-xs text-[var(--muted)]">
          Черновик откроется в Telegram — проверьте и отправьте.
        </p>
        <details className="mt-3 text-xs text-[var(--muted)]">
          <summary className="cursor-pointer">Показать текст сообщения</summary>
          <pre className="mt-2 whitespace-pre-wrap rounded-xl bg-[var(--surface)] p-3 font-sans text-[var(--ink)]">{message}</pre>
        </details>
      </form>
    </div>
  );
}
