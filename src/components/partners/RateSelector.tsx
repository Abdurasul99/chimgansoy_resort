"use client";

import { EARLY_PRICE, PARTNER_CONTACTS, RATES, RATES_TOTAL, fmtSum, industryByKey, selectedRateTotals } from "@/content/partners-offer";
import { useOffer } from "./OfferState";

/**
 * «Форматы и цены»: партнёр выбирает режим (одна зона / несколько / весь курорт),
 * отмечает строки прямо в таблице, открывает фото и детали строки без перехода
 * на карту и внизу видит итог и кнопку «Передать менеджеру».
 */
const MODES = [
  { key: "one", title: "Одна зона", text: "Выберите носители под конкретную задачу. Условия для одной зоны вне пакета обсудим отдельно." },
  { key: "many", title: "Несколько зон", text: "Соберите пакет из зон, которые подходят вашей аудитории. В одной зоне могут работать несколько брендов из разных категорий." },
  { key: "all", title: "Весь курорт", text: "Все 13 локаций и присутствие бренда на всём пути гостя. Состав и условия согласуем вместе." },
] as const;

export function RateSelector() {
  const { mode, setMode, selected, toggle, setOpenPoint, industry } = useOffer();
  const ind = industryByKey(industry);
  const pickPoints = ind ? ind.picks.map((p) => p.point) : [];

  const { chosen, zones, monthly, total, saving } = selectedRateTotals(selected);
  const message = [
    "Здравствуйте! Хочу обсудить размещение бренда на CHIMGAN DARBAZA.",
    `Выбрано локаций: ${zones}.`,
    ...chosen.map(rate => `${rate.name}: ${fmtSum(rate.total)} за ${rate.months} мес.`),
    `Итого в месяц: ${fmtSum(monthly)}.`,
    `За минимальные сроки: ${fmtSum(total)}.`,
    `${EARLY_PRICE.title}, ${EARLY_PRICE.badge}. Без НДС, монтажа и печати.`,
    "Итоговую стоимость пакета согласуем на переговорах.",
  ].filter(Boolean).join("\n");
  const telegramRequest = `${PARTNER_CONTACTS.telegram}?text=${encodeURIComponent(message)}`;


  return (
    <div>
      <div className="grid gap-3 md:grid-cols-3" role="radiogroup" aria-label="Формат размещения">
        {MODES.map((m) => {
          const on = mode === m.key;
          return (
            <button
              key={m.key}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setMode(m.key)}
              className={`rounded-3xl border p-5 text-left transition hover:-translate-y-0.5 ${
                on ? "border-[var(--sun)] bg-[var(--sun)]/12 shadow-[var(--shadow-card)]" : "border-[var(--line)] bg-white hover:border-[var(--sun)]"
              }`}
            >
              <span className="flex items-center gap-2">
                <span className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${on ? "border-[var(--sun-dark)]" : "border-[var(--line-strong)]"}`}>
                  {on && <span className="h-2.5 w-2.5 rounded-full bg-[var(--sun-dark)]" />}
                </span>
                <span className="font-serif text-2xl font-bold">{m.title}</span>
              </span>
              <span className="mt-2 block text-sm leading-6 text-[var(--ink)]/75">{m.text}</span>
            </button>
          );
        })}
      </div>

      <div id="rates" className="mt-8 scroll-mt-40">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="flex flex-wrap items-center gap-3 font-serif text-3xl font-bold">Ставки по зонам <span className="rounded-full bg-[var(--sun)] px-3 py-1 font-sans text-xs font-bold text-[var(--on-accent)]">первым партнёрам {EARLY_PRICE.badge}</span></h3>
          <p className="text-sm text-[var(--muted)]">Без НДС, монтажа и печати. Итог — на весь инвентарь за минимальный срок.</p>
        </div>
        <p className="mt-1 text-sm text-[var(--muted)]">
          {mode === "one" ? "Отметьте одну строку." : "Отметьте строки — итог посчитается внизу."} «Фото и детали» открывает карточку локации.
        </p>

        <ul className="mt-4 space-y-2">
          {RATES.map((r) => {
            const on = selected.includes(r.id);
            const fits = r.points.some((p) => pickPoints.includes(p));
            return (
              <li
                key={r.id}
                data-row={r.id}
                className={`grid cursor-pointer grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2 rounded-2xl border p-4 transition md:grid-cols-[auto_minmax(0,2.2fr)_1.3fr_.7fr_1.2fr_auto] ${
                  on ? "border-[var(--sun)] bg-[var(--sun)]/10" : "border-[var(--line)] bg-white hover:border-[var(--sun)]"
                }`}
                onClick={() => toggle(r.id)}
              >
                <input
                  id={`rate-${r.id}`}
                  type="checkbox"
                  checked={on}
                  onChange={() => toggle(r.id)}
                  onClick={(e) => e.stopPropagation()}
                  aria-label={`Выбрать: ${r.name}`}
                  className="h-5 w-5 accent-[#d98a14]"
                />
                <div>
                  <p className="font-bold leading-snug">
                    {r.name}
                    {fits && <span className="ml-2 rounded-full bg-[var(--sun)] px-2 py-0.5 align-middle text-[10px] font-bold uppercase tracking-wide text-[var(--on-accent)]">{ind?.title}</span>}
                  </p>
                  <p className="text-xs text-[var(--muted)]">{r.stock}</p>
                </div>
                <p className="col-start-2 text-sm md:col-start-auto">
                  <b>{fmtSum(r.monthly)}</b> / {r.unit} в мес.
                </p>
                <p className="col-start-2 text-sm text-[var(--muted)] md:col-start-auto">от {r.months} мес.</p>
                <p className="col-start-2 text-sm font-semibold md:col-start-auto">{fmtSum(r.total)}<span className="block text-xs font-normal text-[var(--muted)]">{on ? "Включено в расчёт" : "За минимальный срок"}</span></p>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpenPoint(r.points[0]);
                  }}
                  className="col-start-2 justify-self-start rounded-full border border-[var(--line)] px-3 py-1.5 text-xs font-semibold transition hover:border-[var(--sun)] md:col-start-auto"
                >
                  Фото и детали
                </button>
              </li>
            );
          })}
        </ul>
        <p className="mt-3 text-sm text-[var(--muted)]">
          Все зоны вместе — <b className="text-[var(--ink)]">{fmtSum(RATES_TOTAL)}</b> за минимальные сроки. {EARLY_PRICE.terms}
        </p>
      </div>

      <div className="mt-6 rounded-2xl border border-[var(--sun)] bg-[var(--paper)] p-4 shadow-lg" aria-label="Итог выбора" aria-live="polite">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-bold">Выбрано локаций · {zones}</p>
            <p className="text-sm">{fmtSum(monthly)} в месяц</p>
            <p className="text-sm font-bold">{fmtSum(total)} за минимальные сроки</p>
            {saving > 0 && <p className="mt-1 text-sm">Выгода первого партнёра — {fmtSum(saving)} к плановым ставкам</p>}
          </div>
          <a href={telegramRequest} target="_blank" rel="noopener noreferrer" aria-disabled={chosen.length === 0} onClick={(event) => {
            if (chosen.length === 0) event.preventDefault();
          }} className={`rounded-full px-5 py-3 text-center text-sm font-bold ${chosen.length ? "bg-[var(--sun)]" : "pointer-events-none bg-[var(--surface)] text-[var(--muted)]"}`}>
            Отправить заявку в Telegram
          </a>
        </div>
        <p className="mt-2 text-xs text-[var(--muted)]">Без НДС, монтажа и печати. Для каждой строки учтён её минимальный срок. {EARLY_PRICE.terms}</p>
      </div>

    </div>
  );
}
