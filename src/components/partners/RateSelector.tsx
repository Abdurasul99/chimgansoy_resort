"use client";

import { useEffect, useState } from "react";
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

      <SelectedZones chosen={chosen} monthly={monthly} total={total} all={mode === "all"} />
    </div>
  );
}

/**
 * Круглая кнопка «Выбранные зоны» с числом (пакет Codex 02) вместо широкой
 * плашки. Появляется после первого выбора, справа внизу с учётом безопасной зоны.
 * Телефон — нижняя панель, ПК — компактное окно над кнопкой. Закрытие сохраняет
 * выбор и возвращает фокус к строке, где он был сделан. Пока открыта карточка
 * локации, кнопка скрыта, чтобы её не перекрывать.
 */
function SelectedZones({ chosen, monthly, total, all }: { chosen: typeof RATES; monthly: number; total: number; all: boolean }) {
  const { toggle, openPoint, lastRow } = useOffer();
  const [open, setOpen] = useState(false);

  const close = () => {
    setOpen(false);
    const id = lastRow ?? chosen[0]?.id;
    if (id) document.getElementById(`rate-${id}`)?.focus({ preventScroll: false });
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (chosen.length === 0) setOpen(false);
  }, [chosen.length]);

  if (chosen.length === 0 || openPoint) return null;

  return (
    <>
      {open && <div className="fixed inset-0 z-[60] bg-[#1f2a33]/30 sm:bg-transparent" onClick={close} aria-hidden />}
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cd-sel-title"
          className="fixed inset-x-0 bottom-0 z-[61] max-h-[80vh] overflow-y-auto rounded-t-3xl bg-[var(--paper)] p-5 shadow-[var(--shadow-card-hover)] sm:inset-x-auto sm:bottom-[calc(5.5rem+env(safe-area-inset-bottom))] sm:right-[max(1rem,env(safe-area-inset-right))] sm:w-[380px] sm:rounded-3xl"
          style={{ paddingBottom: "calc(1.25rem + env(safe-area-inset-bottom))" }}
        >
          <div className="flex items-center justify-between">
            <h3 id="cd-sel-title" className="font-serif text-2xl font-bold">
              Ваш выбор · {chosen.length}
            </h3>
            <button type="button" onClick={close} aria-label="Закрыть" className="rounded-full px-3 py-1.5 text-lg hover:bg-[var(--surface-warm)]">
              ✕
            </button>
          </div>
          <ul className="mt-3 divide-y divide-[var(--line)]">
            {chosen.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <span>
                  <span className="block font-semibold">{r.name}</span>
                  <span className="text-xs text-[var(--muted)]">
                    {fmtSum(r.monthly)} / {r.unit} в мес. · от {r.months} мес.
                  </span>
                </span>
                <button type="button" onClick={() => toggle(r.id)} className="shrink-0 rounded-full border border-[var(--line)] px-3 py-1 text-xs font-semibold hover:border-[var(--sun)]">
                  Убрать
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-3 rounded-2xl bg-[var(--surface-warm)] p-3 text-sm">
            {all ? (
              <p>
                Сумма строк <b>{fmtSum(total)}</b> · пакетная цена — по согласованию
              </p>
            ) : (
              <p>
                ≈ <b>{fmtSum(monthly)}</b> в месяц · <b>{fmtSum(total)}</b> за минимальный срок
              </p>
            )}
            <p className="mt-1 text-xs text-[var(--muted)]">Без НДС, монтажа и печати.</p>
          </div>
          <a
            href="#contacts"
            onClick={() => setOpen(false)}
            className="mt-4 block rounded-full bg-[var(--sun)] px-6 py-3 text-center font-bold text-[var(--on-accent)] transition hover:bg-[var(--sun-dark)] hover:text-white"
          >
            Подготовить сообщение
          </a>
        </div>
      )}
      <button
        type="button"
        onClick={() => (open ? close() : setOpen(true))}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`Выбранные зоны: ${chosen.length}`}
        className={`fixed z-[62] h-14 w-14 items-center justify-center rounded-full bg-[#1f2a33] text-white shadow-[var(--shadow-card-hover)] transition hover:scale-105 ${open ? "hidden sm:flex" : "flex"}`}
        style={{ right: "max(1rem, env(safe-area-inset-right))", bottom: "calc(1rem + env(safe-area-inset-bottom))" }}
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
        </svg>
        <span className="absolute -right-1 -top-1 min-w-6 rounded-full bg-[var(--sun)] px-1.5 text-center text-sm font-bold leading-6 text-[var(--on-accent)]">{chosen.length}</span>
      </button>
    </>
  );
}

/** Количество единиц инвентаря из строки «6 рекламных поверхностей» / «40 топчанов…»; локация и блок — 1. */
function qty(stock: string): number {
  const m = stock.match(/^(\d+)\s/);
  return m ? Number(m[1]) : 1;
}
