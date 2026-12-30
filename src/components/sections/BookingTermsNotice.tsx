import Link from "next/link";
import type { Locale } from "@/i18n/config";
import { localizePath } from "@/i18n/routing";
import { bookingTermsCopy as COPY } from "@/content/booking-terms";
import { clock } from "@/components/ui/Clock";
import { TermsDialog } from "@/components/ui/TermsDialog";

/**
 * Цвет карточки: полный возврат → 50 % → 100 % удержания, затем раннее
 * бронирование (удержание, но даты переносятся) и праздники (ни возврата, ни переноса).
 */
const STEP_TONE = ["bg-[var(--green)]", "bg-[var(--sun)]", "bg-rose-400", "bg-sky-400", "bg-rose-600"] as const;

/**
 * Что заявка значит, а чего не значит.
 *
 * Отдельным блоком, а не строкой в списке условий: гость читает список, чтобы
 * прикинуть стоимость, и «заявка — ещё не бронь» там теряется. А теряться ей
 * нельзя — иначе человек уезжает в горы, уверенный, что домик за ним, и узнаёт
 * обратное на ресепшене.
 *
 * Ссылки ведут на оферту и на правила отмены: сказать «ознакомьтесь с
 * условиями» и не дать их — то же самое, что не сказать ничего.
 *
 * Текст — в content/booking-terms.ts: его же пересказывает ИИ-консьерж.
 */

export function BookingTermsNotice({
  locale,
  variant = "request",
  className = "",
  levy: levy_,
}: {
  locale: Locale;
  /**
   * request — под формой заявки: заявка бронью не является вовсе.
   * booking — на странице бронирования: движок бронь оформляет, но держится
   * она всё равно на оплате. Писать там «это не бронирование» было бы неправдой.
   */
  variant?: "request" | "booking";
  className?: string;
  /**
   * Туристский сбор с иностранцев за ночь (живое число из /admin → Цены).
   * Передан — блок показывает раздел «Туристский сбор» (страница бронирования,
   * черновик владельца 18.12.2026); не передан — раздела нет.
   */
  levy?: number;
}) {
  const t = COPY[locale];
  const booking = variant === "booking";
  const title = booking ? t.bookingTitle : t.title;
  // Порядок — как в черновике владельца 18.12.2026: «действительна после
  // оплаты», условия оплаты, и последним — «с вами свяжется сотрудник».
  const lines = booking
    ? [t.firstBooking, ...t.bookingLines, t.contactBooking]
    : [t.first, t.contact, ...t.lines];
  const levy = typeof levy_ === "number" && levy_ > 0 ? levy_.toLocaleString("ru-RU").replace(/[\u00a0\u202f ]/g, "\u00a0") : null;
  const link =
    "font-semibold text-[var(--accent-ink)] underline underline-offset-2 transition-colors hover:text-[var(--ink)]";

  const list = (items: readonly string[]) => (
    <ul className="mt-3 space-y-2">
      {items.map((line) => (
        <li key={line} className="flex gap-2.5 text-sm leading-6 text-[var(--ink)]">
          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--sun)]" />
          <span>{clock(line)}</span>
        </li>
      ))}
    </ul>
  );

  return (
    <div
      data-terms-notice
      className={`rounded-2xl border border-[color:var(--glow)]/40 bg-[var(--surface-warm)] p-5 sm:p-6 ${className}`}
    >
      <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--accent-ink)]">
        {title}
      </p>

      {list(lines)}

      {/* Сами правила, а не только ссылка на них: гость решает здесь, и узнать
          про 5 суток и раннее бронирование после оплаты — значит узнать слишком поздно.
          С 04.12.2026 (Роман) на виду — плашка с тремя ступенями и исключениями,
          а все семь пунктов целиком — в окне «Все условия отмены». */}
      <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--accent-ink)]">
        {t.refundTitle}
      </p>
      <p className="mt-2 text-sm leading-6 text-[var(--ink)]">{clock(t.refundIntro)}</p>
      <TermsDialog
        title={t.refundTitle}
        more={t.refundMore}
        done={t.refundDone}
        close={t.refundClose}
        summary={
          <div data-refund-summary>
            {/* Три ступени по сроку — в ряд, под ними раннее бронирование и праздники. */}
            <ol className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-6">
              {t.refundSteps.map((step, i) => (
                <li
                  key={step.when}
                  className={`relative overflow-hidden rounded-xl border border-[color:var(--line)] bg-[var(--surface)] py-3 pl-4 pr-3 sm:px-3.5 sm:pb-3.5 sm:pt-4 ${i < 3 ? "sm:col-span-2" : "sm:col-span-3"}`}
                >
                  <span aria-hidden className={`absolute left-0 top-0 h-full w-1 sm:h-1 sm:w-full ${STEP_TONE[i]}`} />
                  <span className="block text-xs leading-5 text-[var(--muted)]">{step.when}</span>
                  <span className="mt-0.5 block text-sm font-semibold leading-5 text-[var(--ink)]">{step.what}</span>
                </li>
              ))}
            </ol>
            {list([t.refundWritten])}
          </div>
        }
      >
        {list(t.refundLines)}
        <p className="mt-4 text-sm leading-6">
          <Link href={localizePath(locale, "/legal/payment-refund")} prefetch={false} className={link}>
            {t.refundFullText}
          </Link>
        </p>
      </TermsDialog>

      <p className="mt-4 border-t border-[color:var(--line)] pt-3 text-sm leading-6 text-[var(--muted)]">
        {booking ? t.readBooking : t.read}{" "}
        <Link href={localizePath(locale, "/legal/public-offer")} prefetch={false} className={link}>
          {t.offer}
        </Link>{" "}
        {t.and}{" "}
        <Link href={localizePath(locale, "/legal/payment-refund")} prefetch={false} className={link}>
          {t.refund}
        </Link>
        . {booking ? t.agreeBooking : t.agree}
      </p>

      {levy && (
        <>
          <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--accent-ink)]">{t.taxTitle}</p>
          {list(t.taxLines(levy))}
        </>
      )}
    </div>
  );
}
