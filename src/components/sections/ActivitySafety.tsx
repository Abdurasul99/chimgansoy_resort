import { activitySafety } from "@/content/activities";
import type { Locale } from "@/i18n/config";
import { localizePath } from "@/i18n/routing";
import { Icon } from "@/components/ui/Icon";
import { list, text } from "@/lib/localize";

/** «Главное о безопасности» — на «Услугах» и на странице каждой активности. */
export function ActivitySafety({ locale }: { locale: Locale }) {
  return (
    <div className="rounded-3xl border border-[color:var(--line)] bg-[var(--surface-warm)] p-6 sm:p-8">
      <h2 className="font-serif text-2xl font-semibold leading-tight text-[var(--ink)] sm:text-3xl">
        {text(activitySafety.title, locale)}
      </h2>
      <ul className="mt-5 space-y-3">
        {list(activitySafety.items, locale).map((item) => (
          <li key={item} className="flex items-start gap-3 text-sm leading-6 text-[var(--ink)]">
            <Icon name="check" className="mt-1 h-4 w-4 shrink-0 text-[var(--accent-ink)]" />
            <span className="min-w-0">{item}</span>
          </li>
        ))}
      </ul>
      <p className="mt-5 text-xs leading-5 text-[var(--muted)]">{text(activitySafety.note, locale)}</p>
      <a
        href={localizePath(locale, "/legal/activity-rules")}
        className="mt-4 inline-flex min-h-10 items-center text-sm font-bold text-[var(--accent-ink)] underline decoration-[var(--accent-ink)]/40 underline-offset-4 hover:decoration-[var(--accent-ink)]"
      >
        {text(activitySafety.link, locale)}
      </a>
    </div>
  );
}
