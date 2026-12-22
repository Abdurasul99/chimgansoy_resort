import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { EventArt } from "@/components/partners/EventArt";
import { EventMap } from "@/components/partners/EventMap";
import { EventRequest } from "@/components/partners/EventRequest";
import { TicketSample } from "@/components/partners/TicketSample";
import { CYCLE, EVENT_GUESTS, EVENT_IDEAS, EVENT_MODELS, EVENT_TERMS, EVENT_ZONES, SPONSOR_PLACES, WEEKEND } from "@/content/partners-events";
import { instagramReportHref, instagramSnapshot } from "@/content/partners-instagram";
import { BRAND_MIX } from "@/content/partners-offer";
import { getLocaleParam } from "@/lib/content";
import { buildMetadata } from "@/lib/metadata";

type PageProps = { params: Promise<{ locale: string }> };

/** Большие летние мероприятия: площадка, сценарии и полный цикл от рекламы до отчёта. noindex, как весь раздел. */
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const locale = await getLocaleParam(params);
  const t = "Мероприятия в горах — CHIMGAN DARBAZA";
  const d = `Летняя площадка для фестивалей, праздников и корпоративных событий на ${EVENT_GUESTS} гостей в течение дня: аквазона, два ресторана, большая открытая площадка, проживание, реклама и билеты.`;
  return buildMetadata(locale, { title: { ru: t, uz: t, en: t }, description: { ru: d, uz: d, en: d } }, "/partners/events", { noindex: true });
}

const wrap = "mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8";
const h2 = "font-serif text-4xl font-bold leading-[1.05] sm:text-5xl";
const lead = "mt-3 max-w-2xl text-base leading-7";

export default function PartnersEvents() {
  return (
    <div lang="ru" className="bg-[var(--paper)] text-[var(--ink)]">
      <section className="relative isolate overflow-hidden bg-[#1f2a33]" aria-labelledby="events-title">
        <Image src="/images/resort/2026-08/pool-panorama.jpg" alt="Летняя площадка CHIMGAN DARBAZA: бассейн и бар на фоне гор" fill preload sizes="100vw" className="-z-20 object-cover object-[60%_center]" />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(13,22,27,0.1),rgba(13,22,27,0.55)_45%,rgba(13,22,27,0.94))]" />
        <div className={`${wrap} flex min-h-[72svh] flex-col justify-end pb-10 pt-28 text-white sm:pb-16`}>
          <h1 id="events-title" className="max-w-4xl font-serif text-5xl font-bold leading-[0.98] sm:text-7xl">Соберите своё событие в горах Чимгана</h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed sm:text-lg">Проведите фестиваль, вечеринку или праздник компании либо войдите в готовое событие спонсором. Летом курорт может принять {EVENT_GUESTS} гостей в течение дня.</p>
          <div className="mt-7 grid gap-3 sm:flex">
            <a href="#contacts" className="inline-flex items-center justify-center rounded-full bg-[var(--sun)] px-7 py-3.5 font-bold text-[var(--on-accent)] transition hover:bg-[var(--sun-dark)] hover:text-white">Обсудить мероприятие</a>
            <a href="#map" className="inline-flex items-center justify-center rounded-full border border-white/60 bg-black/25 px-6 py-3 font-bold hover:bg-black/50">Посмотреть сценарий</a>
          </div>
        </div>
      </section>

      <section className={`${wrap} py-14 sm:py-20`} aria-labelledby="events-media">
        <h2 id="events-media" className={h2}>Площадка, о которой рассказывают сами гости</h2>
        <p className={`${lead} text-[var(--muted)]`}>На курорт приезжают отдыхать и снимать. Блогеры и гости публикуют поездки по собственному желанию, и событие получает новые публикации вместе с рекламой.</p>
        <dl className="mt-7 grid grid-cols-2 gap-x-6 gap-y-7 border-y border-[var(--line)] py-7 lg:grid-cols-4">
          {[
            [instagramSnapshot.views, "просмотров в Instagram за 90 дней"],
            [`${instagramSnapshot.nonFollowerViews.toLocaleString("ru-RU")}%`, "просмотров от тех, кто не подписан"],
            [instagramSnapshot.followers, "подписчиков"],
            ["≈ 250 тыс.", "гостей в год, оценка курорта"],
          ].map(([value, label]) => (
            <div key={label} className="flex flex-col-reverse justify-end">
              <dt className="mt-1 text-sm text-[var(--muted)]">{label}</dt>
              <dd className="font-serif text-3xl font-bold sm:text-4xl">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-sm text-[var(--muted)]">Instagram Insights, {instagramSnapshot.period}. <Link href={instagramReportHref} className="font-semibold underline">Открыть отчёт</Link></p>
      </section>

      <section id="map" className="scroll-mt-20 bg-[#1f2a33] py-14 text-white sm:py-20" aria-labelledby="events-map">
        <div className={wrap}>
          <h2 id="events-map" className={h2}>День гостя на карте</h2>
          <p className={`${lead} text-white/85`}>От ворот до вечернего шоу. Выберите остановку и посмотрите, что происходит с гостем, что получает организатор и где место спонсора.</p>
          <div className="mt-8"><EventMap /></div>
        </div>
      </section>

      <section className="bg-[var(--surface-warm)] py-14 sm:py-20" aria-labelledby="events-zones">
        <div className={wrap}>
          <h2 id="events-zones" className={h2}>Где проходит главная программа</h2>
          <p className={`${lead} text-[var(--muted)]`}>Гости приезжают и уезжают в разное время, переходят от воды к еде и музыке. За день курорт может принять {EVENT_GUESTS} человек.</p>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {EVENT_ZONES.map((z) => (
              <article key={z.title}>
                {z.photo
                  ? <Image src={z.photo} alt={z.alt ?? ""} width={800} height={600} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw" className="aspect-[4/3] w-full rounded-2xl object-cover" />
                  : z.art && <EventArt scene={z.art} className="aspect-[4/3] rounded-2xl" />}
                <h3 className="mt-4 font-serif text-2xl font-bold leading-tight">{z.title}</h3>
                <p className="mt-1 leading-7 text-[var(--ink)]/80">{z.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={`${wrap} py-14 sm:py-20`} aria-labelledby="events-models">
        <h2 id="events-models" className={h2}>Кто организует мероприятие</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {EVENT_MODELS.map((m) => (
            <article key={m.key} className="rounded-2xl border border-[var(--line)] bg-white p-6">
              <h3 className="font-serif text-2xl font-bold">{m.title}</h3>
              <p className="mt-2 leading-7">{m.text}</p>
              <dl className="mt-4 space-y-3 border-t border-[var(--line)] pt-4 text-sm leading-6">
                <div><dt className="font-bold">С нашей стороны</dt><dd>{m.ours}</dd></div>
                <div><dt className="font-bold">С вашей стороны</dt><dd>{m.yours}</dd></div>
              </dl>
            </article>
          ))}
        </div>

        <p className="mt-5 max-w-3xl leading-7">{EVENT_TERMS}</p>

        <h3 className="mt-14 font-serif text-3xl font-bold">Что можно провести</h3>
        <dl className="mt-5 grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
          {EVENT_IDEAS.map((idea) => (
            <div key={idea.title} className="border-t border-[var(--line-strong)] pt-3">
              <dt className="font-bold">{idea.title}</dt>
              <dd className="mt-1 text-sm leading-6 text-[var(--ink)]/80">{idea.text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="bg-[#e0ebe1] py-14 sm:py-20" aria-labelledby="events-weekend">
        <div className={wrap}>
          <h2 id="events-weekend" className={h2}>Три дня и две ночи</h2>
          <p className={`${lead} text-[var(--ink)]/80`}>Проведите один день или займите весь курорт с пятницы по воскресенье. Это пример программы: формат, артистов и время музыки выбираем вместе.</p>
          <ol className="mt-8 grid gap-4 md:grid-cols-[1fr_1.4fr_1fr]">
            {WEEKEND.map((d) => (
              <li key={d.day} className="rounded-2xl bg-white p-6">
                <p className="text-sm font-semibold text-[var(--muted)]">{d.day}</p>
                <h3 className="font-serif text-2xl font-bold">{d.title}</h3>
                <ul className="mt-3 space-y-2 text-[15px] leading-6">
                  {d.items.map((i) => <li key={i} className="border-t border-[var(--line)] pt-2">{i}</li>)}
                </ul>
                {d.night && <p className="mt-4 rounded-lg bg-[#1f2a33] px-3 py-2 text-sm font-semibold text-white">{d.night}</p>}
              </li>
            ))}
          </ol>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <article className="overflow-hidden rounded-2xl bg-white">
              <EventArt scene="stage" className="aspect-[2/1]" />
              <div className="p-6">
                <h3 className="font-serif text-2xl font-bold">Музыка весь день</h3>
                <p className="mt-2 leading-7">Диджейская зона у бассейна и вторая сцена на большой площадке. Между сетами гости выбирают еду, интерактив, тюбинг или отдых у воды.</p>
              </div>
            </article>
            <article className="overflow-hidden rounded-2xl bg-white">
              <EventArt scene="stay" className="aspect-[2/1]" />
              <div className="p-6">
                <h3 className="font-serif text-2xl font-bold">Номера для гостей бренда</h3>
                <p className="mt-2 leading-7">Поселите партнёров, блогеров и артистов в шале, глэмпингах и юртах. Несколько номеров можно разыграть среди покупателей билетов: это повод для публикаций ещё до события.</p>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section id="cycle" className="scroll-mt-20 bg-[#1f2a33] py-14 text-white sm:py-20" aria-labelledby="events-cycle">
        <div className={wrap}>
          <h2 id="events-cycle" className={h2}>От первого ролика до итогового отчёта</h2>
          <p className={`${lead} text-white/85`}>Событие начинает работать на бренды задолго до первого гостя и остаётся в публикациях после финала. Цифровую часть готовим под каждое мероприятие, её состав и сроки согласуем до старта продаж.</p>
          <div className="mt-10 grid gap-12 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
            <div className="space-y-10">
              {CYCLE.map((c) => (
                <div key={c.stage}>
                  <h3 className="font-serif text-3xl font-bold text-[var(--sun)]">{c.stage}</h3>
                  <p className="mt-1 text-white/80">{c.aim}</p>
                  <ol className="mt-4">
                    {c.steps.map((s) => (
                      <li key={s.title} className="grid gap-x-6 border-t border-white/20 py-3 sm:grid-cols-[11rem_1fr]">
                        <p className="font-bold">{s.title}</p>
                        <p className="text-[15px] leading-6 text-white/85">{s.text}</p>
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>
            <div className="lg:sticky lg:top-24 lg:self-start"><TicketSample /></div>
          </div>
        </div>
      </section>

      <section className={`${wrap} grid gap-10 py-14 sm:py-20 lg:grid-cols-2`} aria-labelledby="events-sponsors">
        <div>
          <h2 id="events-sponsors" className={h2}>Место для нескольких спонсоров</h2>
          <p className="mt-4 leading-7">{BRAND_MIX.short}</p>
          <p className="mt-3 leading-7">{BRAND_MIX.price}</p>
          <p className="mt-3 leading-7">Например, напитки отвечают за бар, банк — за удобную оплату, а технологичный бренд — за зону для съёмки.</p>
        </div>
        <dl className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
          {SPONSOR_PLACES.map((s) => (
            <div key={s.place} className="flex flex-wrap justify-between gap-x-6 py-3.5">
              <dt className="font-bold">{s.place}</dt>
              <dd className="text-[var(--ink)]/80">{s.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="contacts" className="scroll-mt-24 border-t border-[var(--line)] bg-[var(--surface)] py-14 sm:py-20">
        <div className={wrap}><EventRequest /></div>
      </section>
    </div>
  );
}
