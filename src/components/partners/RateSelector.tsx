"use client";

import { RATES, RATES_TOTAL, fmtSum, industryByKey } from "@/content/partners-offer";
import { useOffer } from "./OfferState";

/**
 * «Форматы и цены»: партнёр выбирает режим (одна зона / несколько / весь курорт),
 * отмечает строки прямо в таблице, открывает фото и детали строки без перехода
 * на карту и внизу видит итог и кнопку «Передать менеджеру».
 */
const MODES = [
  { key: "one", title: "Одна зона", text: "Выберите носители под конкретную задачу. Для зон с поштучной ставкой обсудим нужное количество." },
  { key: "many", title: "Несколько зон", text: "Отметьте нужные строки и добавляйте локации по мере необходимости. Эксклюзив обсуждается для выбранных зон." },
  { key: "all", title: "Весь курорт", text: "Все 13 локаций. Для полного набора предложим пакетную цену — состав и условия согласуем вместе." },
] as const;

export function RateSelector() {
  const { mode, setMode, selected, toggle, setOpenPoint, industry } = useOffer();
  const ind = industryByKey(industry);
  const pickPoints = ind ? ind.picks.map((p) => p.point) : [];

  const chosen = RATES.filter((r) => selected.includes(r.id));
  const monthly = chosen.reduce((s, r) => s + r.monthly * qty(r.stock), 0);
  const total = chosen.reduce((s, r) => s + r.total, 0);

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
          <h3 className="font-serif text-3xl font-bold">Ставки по зонам</h3>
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
                className={`grid cursor-pointer grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2 rounded-2xl border p-4 transition md:grid-cols-[auto_minmax(0,2.2fr)_1.3fr_.7fr_1.2fr_auto] ${
                  on ? "border-[var(--sun)] bg-[var(--sun)]/10" : "border-[var(--line)] bg-white hover:border-[var(--sun)]"
                }`}
                onClick={() => toggle(r.id)}
              >
                <input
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
                <p className="col-start-2 text-sm font-semibold md:col-start-auto">{fmtSum(r.total)}</p>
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
          Стоимость всех строк по отдельности — <b className="text-[var(--ink)]">{fmtSum(RATES_TOTAL)}</b>. Пакетная цена согласовывается отдельно.
        </p>
      </div>

      {/* Итог выбора — закреплён снизу экрана, пока раздел на виду. */}
      <div className="sticky bottom-3 z-30 mt-6">
        <div className="flex flex-col gap-3 rounded-3xl bg-[#1f2a33] p-4 text-white shadow-[var(--shadow-card-hover)] sm:flex-row sm:items-center sm:justify-between sm:p-5">
          {chosen.length === 0 ? (
            <p className="text-sm text-white/80">Отметьте зоны в таблице — здесь появится итог и кнопка для менеджера.</p>
          ) : (
            <div className="text-sm">
              <p className="font-bold">
                {mode === "all" ? "Весь курорт" : `Выбрано зон: ${chosen.length}`}
                <span className="font-normal text-white/70"> · {chosen.map((r) => r.name).join(", ")}</span>
              </p>
              <p className="mt-1 text-white/80">
                {mode === "all" ? (
                  <>Сумма строк {fmtSum(total)} · пакетная цена — по согласованию</>
                ) : (
                  <>
                    ≈ {fmtSum(monthly)} в месяц · {fmtSum(total)} за минимальный срок
                  </>
                )}
              </p>
            </div>
          )}
          <a
            href="#contacts"
            className="shrink-0 rounded-full bg-[var(--sun)] px-6 py-3 text-center text-sm font-bold text-[var(--on-accent)] transition hover:bg-[var(--sun-dark)] hover:text-white"
          >
            Передать заявку менеджеру →
          </a>
        </div>
      </div>
    </div>
  );
}

/** Количество единиц инвентаря из строки «6 рекламных поверхностей» / «40 топчанов…»; локация и блок — 1. */
function qty(stock: string): number {
  const m = stock.match(/^(\d+)\s/);
  return m ? Number(m[1]) : 1;
}
