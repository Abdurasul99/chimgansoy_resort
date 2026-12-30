"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";
import { lock, unlock } from "@/lib/scroll-lock";

/**
 * Плашка со сводкой и окно с полным текстом условий.
 *
 * 04.12.2026, Роман (CMO/CEO): «плашка с общими значениями — и при тыке —
 * всплывающее окно, где прям всё указано». Окно открывается и от кнопки, и от
 * нажатия на саму плашку.
 *
 * Нативный <dialog>: Esc, удержание фокуса, затемнение и возврат фокуса на
 * кнопку браузер делает сам. Закрытое окно лежит в HTML страницы — полный текст
 * условий видят поисковики и тесты.
 * Прокрутку страницы держит scroll-lock (тот же, что у меню и галереи):
 * без него Lenis продолжал бы крутить страницу под окном.
 */
export function TermsDialog({
  summary,
  title,
  more,
  done,
  close,
  children,
}: {
  /** Плашка: видна всегда, нажатие открывает окно. */
  summary: ReactNode;
  title: string;
  /** Подпись кнопки «Все условия…». */
  more: string;
  /** Кнопка внизу окна («Понятно»). */
  done: string;
  /** aria-label крестика. */
  close: string;
  /** Полный текст — содержимое окна. */
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const dialogId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || !open) return;
    lock();
    if (!dialog.open) {
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
    }
    return () => {
      // Сначала вернуть странице прокрутку, потом закрыть: браузер возвращает
      // фокус на кнопку уже на странице, стоящей на своём месте.
      unlock();
      if (dialog.open) {
        if (typeof dialog.close === "function") dialog.close();
        else dialog.removeAttribute("open");
      }
    };
  }, [open]);

  return (
    <>
      {/* Нажатие на плашку — то же, что на кнопку; с клавиатуры — кнопка ниже. */}
      <div
        className="cursor-pointer rounded-2xl transition-colors"
        onClick={(e) => {
          // Ссылки внутри плашки (если появятся) работают как ссылки.
          if ((e.target as HTMLElement).closest("a")) return;
          setOpen(true);
        }}
      >
        {summary}
      </div>

      <button
        type="button"
        aria-haspopup="dialog"
        aria-controls={dialogId}
        onClick={() => setOpen(true)}
        className="btn-press mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-[color:var(--line-strong)] px-4 py-2.5 text-[var(--ink)] transition-colors hover:border-[var(--glow)] hover:text-[var(--accent-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sun)]/55 sm:w-auto"
      >
        {/* Шрифт — на span: глобальное `button { font: inherit }` в globals.css
            стоит вне слоёв Tailwind и перебивает text-sm/font-semibold на кнопке. */}
        <span className="text-sm font-semibold">{more}</span>
      </button>

      <dialog
        ref={ref}
        id={dialogId}
        aria-labelledby={titleId}
        // Esc закрываем сами — тем же путём и в том же порядке, что и кнопки.
        onCancel={(e) => {
          e.preventDefault();
          setOpen(false);
        }}
        onClose={() => setOpen(false)}
        // Нажатие на затемнение вокруг окна приходит в сам <dialog>.
        onClick={(e) => {
          if (e.target === e.currentTarget) setOpen(false);
        }}
        data-lenis-prevent
        className="terms-dialog fixed inset-x-0 bottom-0 top-auto m-0 max-h-[88dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-[1.75rem] border border-[color:var(--line-strong)] bg-[var(--surface-warm)] p-0 text-[var(--ink)] shadow-2xl backdrop:bg-black/65 sm:inset-0 sm:m-auto sm:max-h-[85vh] sm:max-w-xl sm:rounded-[1.75rem]"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-[color:var(--line)] bg-[var(--surface-warm)] px-5 py-4 sm:px-7">
          <h2 id={titleId} className="font-serif text-xl font-semibold text-[var(--ink)] sm:text-2xl">
            {title}
          </h2>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label={close}
            className="btn-press -mr-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[var(--muted)] transition-colors hover:bg-[var(--glow)]/10 hover:text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sun)]/55"
          >
            <Icon name="close" className="h-5 w-5" />
          </button>
        </div>

        <div className="px-5 pb-2 pt-1 sm:px-7">{children}</div>

        <div className="sticky bottom-0 border-t border-[color:var(--line)] bg-[var(--surface-warm)] px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-7">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="btn-press min-h-12 w-full rounded-full bg-[var(--accent)] px-5 py-3 text-[var(--on-accent)] transition-colors hover:bg-[var(--accent-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sun)]/55"
          >
            <span className="text-sm font-semibold">{done}</span>
          </button>
        </div>
      </dialog>
    </>
  );
}
