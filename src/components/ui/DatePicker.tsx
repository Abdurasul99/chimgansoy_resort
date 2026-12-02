"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "./Icon";

type Locale = "ru" | "uz" | "en";

type DatePickerProps = {
  name: string;
  label: string;
  defaultValue?: string;
  locale: Locale;
  minToday?: boolean;
  /**
   * Последняя дата, которую можно выбрать (ISO, включительно). Ресторан не
   * принимает заказ дальше двух недель, а бронь стола — двух месяцев: без
   * этого календарь давал выбрать день, который сервер потом отклонял.
   */
  maxDate?: string;
  /**
   * Первая дата, которую можно выбрать (ISO, включительно).
   *
   * Для выезда — день после заезда. Без этого календарь выезда давал выбрать
   * день раньше заезда или сам день заезда, и гость узнавал об ошибке только
   * от сервера, заполнив всю форму (02.12.2026). Если ничего не выбрано,
   * календарь открывается на месяце этой даты, а не на сегодняшнем.
   */
  minDate?: string;
  /**
   * Fires with the ISO date whenever the selection changes ("" when cleared).
   *
   * The value lives in a React-controlled hidden input, and React does not
   * dispatch a DOM change event when it writes that value itself — so a parent
   * listening with `onChange` on a wrapping element never hears anything. The
   * request forms need the day of the week to pick the weekday or weekend
   * tariff, so they need to be told explicitly.
   */
  onChange?: (iso: string) => void;
  /**
   * Цена и занятость по дням — «2026-09-20» → { price, free }.
   *
   * Необязательно: без него календарь остаётся обычным. С ним гость видит
   * стоимость ночи прямо в клетке и не может выбрать занятый день — узнавать
   * об этом после заполнения формы он не должен.
   */
  days?: Record<string, { price: number | null; free: boolean }>;
  /** Месяц, который сейчас на экране — родитель по нему подгружает цены. */
  onMonthChange?: (month: string) => void;
  /**
   * Значение, которое родитель выставляет сам, минуя клик по календарю.
   *
   * Без него календарь держал дату, выбранную при монтировании, и не знал об
   * изменениях снаружи. Кнопка «Продлить на ночь» в форме заявки меняла
   * подсказку на «третья ночь бесплатно», а в скрытое поле — и в заявку —
   * уходил прежний выезд: оператор получал две ночи, гость ждал три.
   * Передавайте вместе с onChange, чтобы выбор гостя возвращался родителю.
   */
  value?: string;
};

const monthNames: Record<Locale, string[]> = {
  ru: ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"],
  uz: ["Yanvar", "Fevral", "Mart", "Aprel", "May", "Iyun", "Iyul", "Avgust", "Sentabr", "Oktabr", "Noyabr", "Dekabr"],
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
};

const monthShort: Record<Locale, string[]> = {
  ru: ["янв", "фев", "мар", "апр", "май", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"],
  uz: ["yan", "fev", "mar", "apr", "may", "iyun", "iyul", "avg", "sen", "okt", "noy", "dek"],
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
};

const weekdayShort: Record<Locale, string[]> = {
  ru: ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"],
  uz: ["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"],
  en: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
};

const placeholders: Record<Locale, string> = {
  ru: "Выбрать дату",
  uz: "Sana tanlash",
  en: "Pick a date",
};

const clearLabels: Record<Locale, string> = { ru: "Сбросить", uz: "Tozalash", en: "Clear" };
const todayLabels: Record<Locale, string> = { ru: "Сегодня", uz: "Bugun", en: "Today" };
const prevLabels: Record<Locale, string> = { ru: "Предыдущий месяц", uz: "Oldingi oy", en: "Previous month" };
const nextLabels: Record<Locale, string> = { ru: "Следующий месяц", uz: "Keyingi oy", en: "Next month" };
/** «1700к» — тысячи под числом. На /uz и /en кириллическая «к» была чужой буквой. */
const thousands: Record<Locale, string> = { ru: "к", uz: "k", en: "k" };

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function toISO(y: number, m: number, d: number): string {
  return `${y}-${pad(m + 1)}-${pad(d)}`;
}

function fromISO(s: string): { y: number; m: number; d: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!match) return null;
  return { y: Number(match[1]), m: Number(match[2]) - 1, d: Number(match[3]) };
}

function displayValue(iso: string, locale: Locale): string {
  const p = fromISO(iso);
  if (!p) return "";
  return `${p.d} ${monthShort[locale][p.m]} ${p.y}`;
}

export function DatePicker({ name, label, defaultValue = "", locale, minToday = false, maxDate, minDate, onChange, days, onMonthChange, value: external }: DatePickerProps) {
  const [value, setValue] = useState(external ?? defaultValue);
  const [open, setOpen] = useState(false);
  // Родитель поменял дату сам — подстраиваемся прямо в рендере (так советует
  // React для «состояния, производного от пропа»), без эффекта и лишнего кадра
  // со старой датой. Сравниваем с прошлым пропом, а не с состоянием: иначе
  // выбор гостя, ещё не дошедший до родителя, откатывался бы назад.
  const [lastExternal, setLastExternal] = useState(external);
  if (external !== lastExternal) {
    setLastExternal(external);
    if (external !== undefined) setValue(external);
  }
  // The calendar renders in a portal (document.body) with fixed positioning, so an
  // ancestor's `overflow-hidden` (e.g. the hero, which clips snow/decorations) can
  // never crop it. `pos` holds the computed viewport coords (set on open + scroll/resize).
  const [pos, setPos] = useState<{ left: number; top: number; width: number } | null>(null);
  const [view, setView] = useState(() => {
    const parsed = fromISO(defaultValue) ?? null;
    if (parsed) return { y: parsed.y, m: parsed.m };
    const now = new Date();
    return { y: now.getFullYear(), m: now.getMonth() };
  });
  // Родитель по этому месяцу подгружает цены. Отдельным эффектом, а не в
  // обработчиках стрелок: месяц меняется ещё и при открытии, и по «сегодня».
  useEffect(() => {
    onMonthChange?.(`${view.y}-${String(view.m + 1).padStart(2, "0")}`);
  }, [view.y, view.m, onMonthChange]);

  const wrapperRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  /**
   * "Today" in Tashkent, not in the browser's timezone.
   *
   * The server actions reject a date before today-in-Tashkent (UTC+5). Using
   * the visitor's local date meant a guest in Moscow at 22:30 saw their own
   * date offered and highlighted, picked it, and got «Дата уже прошла» back —
   * refused on the exact day the calendar had just handed them.
   *
   * Derived once. The cells that use `today` only render inside the portal
   * (client-only, after a click), so there's no SSR hydration mismatch.
   */
  const [today] = useState<string>(() =>
    new Date(Date.now() + 5 * 3600_000).toISOString().slice(0, 10),
  );

  // Compute the popover's fixed-viewport coords. Flips above the field when there's
  // no room below; clamps into the viewport. Called on open and on scroll/resize.
  const place = useCallback(() => {
    const el = wrapperRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const CAL_H = 380; // approx popover height (px)
    const margin = 8;
    const width = Math.min(304, window.innerWidth - 16); // 304px = 19rem
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < CAL_H + margin && rect.top > spaceBelow;
    let left = Math.min(rect.left, window.innerWidth - width - margin);
    left = Math.max(margin, left);
    const top = openUp ? Math.max(margin, rect.top - margin - CAL_H) : rect.bottom + margin;
    setPos({ left, top, width });
  }, []);

  // Measure synchronously on open so the portal appears correctly placed in the
  // same render (no flicker, no setState-in-effect).
  const toggleOpen = () => {
    if (!open) {
      place();
      // Выезд без даты открывается на месяце заезда: заезд 3 января, а
      // календарь показывает декабрь — лишний шаг и повод ошибиться.
      const first = !value && minDate ? fromISO(minDate) : null;
      if (first && (first.y > view.y || (first.y === view.y && first.m > view.m))) setView({ y: first.y, m: first.m });
    }
    setOpen((o) => !o);
  };

  // Keep the popover glued to the trigger while open. These fire from real events,
  // so they don't trigger cascading renders.
  useEffect(() => {
    if (!open) return;
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true); // capture: catch scroll in any ancestor
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, place]);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (wrapperRef.current?.contains(target)) return;
      if (popoverRef.current?.contains(target)) return; // clicks inside the portal stay open
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function navPrev() {
    setView((v) => (v.m === 0 ? { y: v.y - 1, m: 11 } : { y: v.y, m: v.m - 1 }));
  }
  function navNext() {
    setView((v) => (v.m === 11 ? { y: v.y + 1, m: 0 } : { y: v.y, m: v.m + 1 }));
  }
  function commit(iso: string) {
    setValue(iso);
    onChange?.(iso);
  }
  function select(iso: string) {
    commit(iso);
    setOpen(false);
  }
  function clear() {
    commit("");
  }
  // «Сегодня» — только когда сегодня вообще можно выбрать: в календаре выезда
  // кнопка ставила бы выезд раньше заезда.
  const todayAllowed = Boolean(today) && !(minDate && today < minDate) && !(maxDate && today > maxDate) && !(days?.[today] && !days[today].free);
  function goToday() {
    if (!today || !todayAllowed) return;
    const t = fromISO(today)!;
    setView({ y: t.y, m: t.m });
    commit(today);
    setOpen(false);
  }

  // Build calendar grid (42 cells: leading gray + month + trailing gray)
  const firstWeekday = new Date(view.y, view.m, 1).getDay(); // Sun=0
  const startCol = (firstWeekday + 6) % 7; // Mon=0
  const daysThis = new Date(view.y, view.m + 1, 0).getDate();
  const daysPrev = new Date(view.y, view.m, 0).getDate();
  const prev = view.m === 0 ? { y: view.y - 1, m: 11 } : { y: view.y, m: view.m - 1 };
  const next = view.m === 11 ? { y: view.y + 1, m: 0 } : { y: view.y, m: view.m + 1 };

  const cells: Array<{ iso: string; day: number; current: boolean }> = [];
  for (let i = startCol - 1; i >= 0; i--) {
    const d = daysPrev - i;
    cells.push({ iso: toISO(prev.y, prev.m, d), day: d, current: false });
  }
  for (let d = 1; d <= daysThis; d++) cells.push({ iso: toISO(view.y, view.m, d), day: d, current: true });
  while (cells.length < 42) {
    const d = cells.length - startCol - daysThis + 1;
    cells.push({ iso: toISO(next.y, next.m, d), day: d, current: false });
  }

  const labels = weekdayShort[locale];
  const months = monthNames[locale];

  return (
    <div className="relative" ref={wrapperRef}>
      <input type="hidden" name={name} value={value} />

      <button
        type="button"
        onClick={toggleOpen}
        className={`flex w-full min-h-14 flex-col justify-center gap-1 rounded-[6px] border bg-[var(--surface)] px-3.5 py-2.5 text-left transition-colors hover:border-[var(--glow)]/40 ${
          open ? "border-[var(--glow)] ring-2 ring-[var(--glow)]/15" : "border-[color:var(--line)]"
        }`}
      >
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[var(--muted)]">
          <Icon name="calendar" className="h-3.5 w-3.5" />
          {label}
        </span>
        <span className={`text-sm font-bold ${value ? "text-[var(--ink)]" : "text-[var(--muted)]"}`}>
          {value ? displayValue(value, locale) : placeholders[locale]}
        </span>
      </button>

      {open && typeof window !== "undefined" && createPortal(
        <div
          ref={popoverRef}
          style={{
            position: "fixed",
            left: pos?.left ?? 0,
            top: pos?.top ?? 0,
            width: pos?.width ?? 304,
            visibility: pos ? "visible" : "hidden",
          }}
          className="z-[100] rounded-2xl border border-[color:var(--line)] bg-[var(--paper)] p-4 shadow-[0_30px_80px_rgba(0,0,0,0.18)]"
        >
          {/* Header — month / year + nav */}
          <div className="mb-3 flex items-center justify-between">
            <button
              type="button"
              onClick={navPrev}
              className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--muted)] transition-colors hover:bg-[var(--surface)] hover:text-[var(--ink)]"
              aria-label={prevLabels[locale]}
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <p className="font-serif text-sm font-semibold text-[var(--ink)]">
              {months[view.m]} <span className="text-[var(--muted)]">{view.y}</span>
            </p>
            <button
              type="button"
              onClick={navNext}
              className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--muted)] transition-colors hover:bg-[var(--surface)] hover:text-[var(--ink)]"
              aria-label={nextLabels[locale]}
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>

          {/* Weekday labels */}
          <div className="mb-1.5 grid grid-cols-7 gap-1">
            {labels.map((d, i) => (
              <span
                key={d}
                className={`text-center text-[10px] font-bold uppercase tracking-wider ${
                  i >= 5 ? "text-[var(--accent-ink)]/70" : "text-[var(--muted)]"
                }`}
              >
                {d}
              </span>
            ))}
          </div>

          {/* Date grid */}
          <div className="grid grid-cols-7 gap-1">
            {cells.map((cell, idx) => {
              const isSelected = cell.iso === value;
              const isToday = cell.iso === today;
              const info = days?.[cell.iso];
              // Занятый день выбрать нельзя — в этом весь смысл затеи.
              const isBusy = info ? !info.free : false;
              const isDisabled = (minToday && today && cell.iso < today) || (minDate && cell.iso < minDate) || (maxDate && cell.iso > maxDate) || isBusy;
              return (
                <button
                  key={`${cell.iso}-${idx}`}
                  type="button"
                  /* Дата на самой кнопке: по тексту ячейку не выбрать — под числом
                     стоит цена, и «14» с ценой 1500к читается как «141500к». */
                  data-date={cell.iso}
                  disabled={Boolean(isDisabled)}
                  onClick={() => select(cell.iso)}
                  className={`flex ${days ? "h-12 flex-col gap-0.5" : "h-9"} w-full items-center justify-center rounded-lg text-sm font-semibold tabular-nums transition-all ${
                    isSelected
                      ? "bg-[var(--accent)] text-white shadow-sm"
                      : isDisabled
                        ? "cursor-not-allowed text-[var(--muted)]/30"
                        : cell.current
                          ? "text-[var(--ink)] hover:bg-[var(--surface)]"
                          : "text-[var(--muted)]/40 hover:bg-[var(--surface)]"
                  } ${isToday && !isSelected ? "ring-1 ring-[var(--glow)]/40" : ""}`}
                >
                  <span>{cell.day}</span>
                  {/* Цена под числом — мелко и приглушённо: гость выбирает
                      дату, а не читает прайс, но должен видеть, во что она
                      обойдётся, ещё до того как заполнит форму. */}
                  {days && info?.price != null && !isBusy && (
                    <span
                      className={`text-[9px] font-bold leading-none ${
                        isSelected ? "text-white/80" : "text-[var(--accent-ink)]"
                      }`}
                    >
                      {Math.round(info.price / 1000)}
                      {thousands[locale]}
                    </span>
                  )}
                  {days && isBusy && (
                    <span className="text-[9px] font-bold leading-none text-[var(--muted)]/50">×</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Footer actions */}
          <div className="mt-4 flex items-center justify-between border-t border-[color:var(--line)] pt-3">
            <button
              type="button"
              onClick={clear}
              className="text-xs font-semibold text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
            >
              {clearLabels[locale]}
            </button>
            {todayAllowed ? (
              <button
                type="button"
                onClick={goToday}
                className="text-xs font-semibold text-[var(--accent-ink)] transition-colors hover:text-[var(--accent)]"
              >
                {todayLabels[locale]}
              </button>
            ) : null}
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
