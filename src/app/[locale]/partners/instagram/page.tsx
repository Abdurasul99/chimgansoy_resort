import Link from "next/link";
import { CreativeOpportunities } from "@/components/partners/CreativeOpportunities";
import { InstagramGrowth } from "@/components/partners/InstagramGrowth";
import { ReelsReport } from "@/components/partners/ReelsReport";
import { instagramSnapshot } from "@/content/partners-instagram";
import { ResortGallery } from "@/components/partners/ResortGallery";

export const metadata = { title: "Instagram курорта — отчёт для партнёров", robots: { index: false } };

const number = new Intl.NumberFormat("ru-RU");

export default function InstagramReport() {
  return (
    <main lang="ru" className="bg-[var(--paper)] text-[var(--ink)]">
      <div className="mx-auto max-w-6xl px-5 py-12 sm:py-16">
        <Link href="/ru/#audience" className="font-semibold underline">← Аудитория курорта</Link>
        <header className="mt-8 rounded-3xl bg-[#1f2a33] p-6 text-white sm:p-10">
          <p className="text-sm font-semibold text-[var(--sun)]">Instagram Insights · 90 дней: {instagramSnapshot.period}</p>
          <h1 className="mt-3 max-w-4xl font-serif text-4xl font-bold sm:text-6xl">Какие сюжеты привлекают внимание к Чимгану</h1>
          <dl className="mt-8 grid gap-5 sm:grid-cols-3">
            {[
              [instagramSnapshot.views, "просмотров контента", `${instagramSnapshot.viewers} зритель по данным Insights`],
              [instagramSnapshot.interactions, "взаимодействий с контентом", `${instagramSnapshot.engaged} вовлечённых аккаунтов`],
              [instagramSnapshot.profileVisits, "посещений профиля", `${instagramSnapshot.linkClicks} нажатий на внешние ссылки · ${instagramSnapshot.followers} подписчиков`],
            ].map(([value, label, detail]) => (
              <div key={label} className="border-t border-white/30 pt-4">
                <dt className="font-serif text-4xl text-[var(--sun)]">{value}</dt>
                <dd className="mt-2 font-semibold">{label}</dd>
                <dd className="mt-1 text-sm text-white/80">{detail}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-7">
            <p className="mb-2 text-sm font-semibold">{number.format(instagramSnapshot.nonFollowerViews)}% просмотров пришлось на тех, кто не подписан на профиль</p>
            <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-white/30"><div style={{ width: instagramSnapshot.nonFollowerViews + "%" }} className="h-full bg-[var(--sun)]" /></div>
          </div>
        </header>

        <div className="mt-8"><InstagramGrowth /></div>

        <section className="mt-8 grid gap-4 md:grid-cols-2" aria-label="Статистика по форматам">
          {[
            { title: "Доля просмотров", values: instagramSnapshot.viewShares, detail: `Всего ${number.format(instagramSnapshot.viewsExact)} просмотра. Reels — ${instagramSnapshot.reelsViews} просмотров по доле формата. Доли округлены в Insights.` },
            { title: "Доля взаимодействий", values: instagramSnapshot.interactionShares, detail: `${instagramSnapshot.nonFollowerInteractions}% взаимодействий пришлись на аккаунты вне числа подписчиков.` },
          ].map(({ title, values, detail }) => (
            <article key={title} className="rounded-2xl border border-[var(--line)] bg-white p-5">
              <h2 className="font-serif text-2xl font-bold">{title}</h2>
              <dl className="mt-4 space-y-3">
                {["Reels", "Stories", "Публикации"].map((label, index) => (
                  <div key={label} className="grid grid-cols-[7rem_minmax(0,1fr)_3.5rem] items-center gap-2 text-sm">
                    <dt>{label}</dt>
                    <div aria-hidden="true" className="h-2 rounded-full bg-[var(--surface)]">
                      <div style={{ width: values[index] + "%" }} className="h-full min-w-px rounded-full bg-[var(--sun)]" />
                    </div>
                    <dd className="text-right tabular-nums">{number.format(values[index])}%</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-4 text-sm text-[var(--muted)]">{detail}</p>
            </article>
          ))}
        </section>

        <ReelsReport />

        <div className="mt-10"><ResortGallery tubing /></div>

        <CreativeOpportunities />

        <section className="mt-10 rounded-2xl bg-[var(--surface)] p-6 sm:p-8">
          <h2 className="font-serif text-3xl font-bold">Спонсорство CHIMGAN DARBAZA</h2>
          <p className="mt-3 max-w-3xl leading-7">Партнёрство даёт бренду присутствие на курорте. Выберите локации, которые подходят вашей аудитории и задачам продвижения.</p>
          <p className="mt-4 max-w-3xl text-sm text-[var(--muted)]">Источники — профессиональный дашборд Instagram и публичные счётчики роликов на {instagramSnapshot.date}. Просмотры включают повторные, а в дашборде — и показы в рекламе. Число зрителей и вовлечённых аккаунтов — оценка Instagram.</p>
          <Link href="/ru/detail#contacts" className="mt-5 inline-block rounded-full bg-[var(--sun)] px-6 py-3 font-bold">Обсудить спонсорство →</Link>
        </section>
      </div>
    </main>
  );
}
