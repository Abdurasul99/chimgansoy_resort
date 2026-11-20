import Link from "next/link";
import { instagramSnapshot, novemberReels } from "@/content/partners-instagram";
import { GuestJourney } from "@/components/partners/GuestJourney";
import { ResortGallery } from "@/components/partners/ResortGallery";

export const metadata = { title: "Instagram курорта — отчёт для партнёров", robots: { index: false } };

const examples = [
  { title: "Сентябрьское предложение 2+1", views: 208462, shares: 9798, saves: 3282 },
  { title: "Обзор глэмпинга A-frame", views: 123504, shares: 3876, saves: 1131 },
  { title: "Октябрьское предложение 2+1", views: 106468, shares: 3197, saves: 935 },
  { title: "Спуск на тюбинге", views: 97366, shares: 4561, saves: 614 },
  { title: "Романтический отдых", views: 90936, shares: 3887, saves: 825 },
];

const placements = [
  [
    "Въездные ворота",
    "Прибытие и отъезд",
    "Бренд виден на въезде и в кадрах дороги."
  ],
  [
    "Парковка и электрозарядка",
    "Остановка перед отдыхом",
    "Визуальный контакт рядом с автомобилем и зарядной станцией."
  ],
  [
    "Парковка вдоль аллеи",
    "Путь к локациям",
    "Флаги и оформление видны вдоль пешеходного маршрута."
  ],
  [
    "Верхняя парковка",
    "Переход от машины к отдыху",
    "Размещение видно на подходе к локациям."
  ],
  [
    "Тюбинг",
    "Старт, спуск и финиш",
    "Бренд может быть заметен в динамичных кадрах трассы."
  ],
  [
    "Зимняя трасса",
    "Катание на снегу",
    "Размещение считывается на фоне зимнего маршрута."
  ],
  [
    "Аквазона",
    "День у воды",
    "Бренд виден гостям во время отдыха и на общих планах бассейна."
  ],
  [
    "Пикник-зона / Топчаны",
    "Семейный пикник",
    "Размещение сопровождает отдых за общим столом."
  ],
  [
    "Ресторан",
    "Обед или ужин",
    "Бренд присутствует там, где гости надолго остаются за столом."
  ],
  [
    "Летний ресторан",
    "Обед на открытом воздухе",
    "В одном кадре могут встретиться стол, горный фон и бренд."
  ],
  [
    "Глэмпинги",
    "Выходные вдвоём",
    "Панорамные окна и узнаваемый силуэт домика дают контекст для размещения."
  ],
  [
    "Шале",
    "Отдых с семьёй и друзьями",
    "Бренд встречается в пространстве, где гости проводят день и остаются на ночь."
  ],
  [
    "Юрты",
    "Отдых с национальным колоритом",
    "Узнаваемая архитектура создаёт фон для фото гостей."
  ]
];

const number = new Intl.NumberFormat("ru-RU");
const shortNumber = new Intl.NumberFormat("ru-RU", { notation: "compact", maximumFractionDigits: 1 });

export default function InstagramReport() {
  return (
    <main lang="ru" className="bg-[var(--paper)] text-[var(--ink)]">
      <div className="mx-auto max-w-6xl px-5 py-12 sm:py-16">
        <Link href="/ru/#audience" className="font-semibold underline">← Аудитория курорта</Link>
        <header className="mt-8 rounded-3xl bg-[#1f2a33] p-6 text-white sm:p-10">
          <p className="text-sm font-semibold text-[var(--sun)]">Instagram Insights · последние 90 дней на {instagramSnapshot.date}</p>
          <h1 className="mt-3 max-w-4xl font-serif text-4xl font-bold sm:text-6xl">Какие сюжеты привлекают внимание к Чимгану</h1>
          <dl className="mt-8 grid gap-5 sm:grid-cols-3">
            {[
              [instagramSnapshot.views, "просмотров контента", "1 130 983 зрителя по данным Insights"],
              [instagramSnapshot.interactions, "взаимодействие с контентом", "270 060 вовлечённых аккаунтов"],
              ["7 391", "нажатие на внешнюю ссылку", "171 071 действие в профиле, из них 163 680 посещений и 7 391 нажатие"],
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

        <section className="mt-8 grid gap-4 md:grid-cols-2" aria-label="Статистика по форматам">
          {[
            { title: "Доля просмотров", values: [73.8, 25.6, 0.7], detail: "Всего 10 698 117 просмотров. Reels — около 7,9 млн просмотров по доле формата. Instagram — 10 698 108, Facebook — 9. Доли округлены в Insights." },
            { title: "Доля взаимодействий", values: [97.3, 2.4, 0.3], detail: "56,5% взаимодействий пришлись на аккаунты вне числа подписчиков." },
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

        <section id="creators" className="mt-10 scroll-mt-32" aria-labelledby="creator-title">
          <h2 id="creator-title" className="font-serif text-3xl font-bold">От первого просмотра к новому визиту</h2>
          <GuestJourney />
          <h3 className="mt-8 font-serif text-2xl font-bold">9 Reels авторов и курорта</h3>
          <p className="mt-2 text-sm leading-6 text-[var(--muted)]">Снимок показателей на {instagramSnapshot.date}. В подборке есть ролики на 3,3 млн и 2,5 млн просмотров. У второго — 103,2 тыс. пересылок. Значения с K и M округлены Instagram.</p>
          <p className="mt-3 text-sm sm:hidden">Прокрутите таблицу, чтобы увидеть все показатели →</p>
          <div tabIndex={0} role="region" aria-label="Подборка Reels по просмотрам" className="mt-4 overflow-x-auto rounded-2xl border border-[var(--line)] bg-white">
            <table className="w-full min-w-[730px] text-left text-sm">
              <thead className="bg-[var(--surface)]">
                <tr>
                  {["Ролик", "Просмотры", "Лайки", "Комментарии", "Репосты", "Пересылки"].map(label => <th scope="col" key={label} className="p-3">{label}</th>)}
                </tr>
              </thead>
              <tbody>
                {novemberReels.map(({ author, id, day, views, likes, comments, reposts, shares }) => (
                  <tr key={id} className="border-t border-[var(--line)] tabular-nums">
                    <th scope="row" className="p-3">
                      <a className="font-semibold underline" href={`https://www.instagram.com/${author}/reel/${id}/`} target="_blank" rel="noreferrer">@{author} ↗</a>
                      <span className="block text-xs font-normal text-[var(--muted)]">{day}</span>
                    </th>
                    <td className="p-3">{shortNumber.format(views)}
                      <div aria-hidden="true" className="mt-1 h-1.5 rounded-full bg-[var(--surface)]">
                        <div style={{ width: (views / novemberReels[0].views) * 100 + "%" }} className="h-full rounded-full bg-[var(--sun)]" />
                      </div>
                    </td>
                    {[likes, comments, reposts, shares].map((value, index) => <td key={index} className="p-3 whitespace-nowrap">{value}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>


        <section className="mt-10" aria-labelledby="reel-results">
          <h2 id="reel-results" className="font-serif text-3xl font-bold">Ролики-лидеры в выгрузке курорта</h2>
          <p className="mt-2 text-[var(--muted)]">В выгрузке за 20 августа — 17 ноября 2026 года два предложения по проживанию вошли в тройку по воспроизведениям. Среди роликов без акции тюбинг собрал больше всего пересылок в этой пятёрке.</p>
          <p className="mt-4 text-sm sm:hidden">Прокрутите таблицу, чтобы увидеть пересылки и сохранения →</p>
          <div tabIndex={0} role="region" aria-labelledby="reel-results" className="mt-4 overflow-x-auto rounded-2xl border border-[var(--line)] bg-white">
            <table className="w-full min-w-[570px] text-left text-sm">
              <thead className="bg-[var(--surface)]">
                <tr><th scope="col" className="p-4">Сюжет</th><th scope="col" className="p-4">Воспроизведения</th><th scope="col" className="p-4 text-right">Пересылки</th><th scope="col" className="p-4 text-right">Сохранения</th></tr>
              </thead>
              <tbody>
                {examples.map(({ title, views, shares, saves }) => (
                  <tr key={title} className="border-t border-[var(--line)]">
                    <th scope="row" className="p-4 font-semibold">{title}</th>
                    <td className="p-4 tabular-nums">{number.format(views)}
                      <div aria-hidden="true" className="mt-1 h-1.5 rounded-full bg-[var(--surface)]"><div style={{ width: (views / examples[0].views) * 100 + "%" }} className="h-full rounded-full bg-[var(--sun)]" /></div>
                    </td>
                    <td className="p-4 text-right tabular-nums">{number.format(shares)}</td>
                    <td className="p-4 text-right tabular-nums">{number.format(saves)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <div className="mt-10"><ResortGallery tubing /></div>

        <section className="mt-10" aria-labelledby="placements">
          <h2 id="placements" className="font-serif text-3xl font-bold">Креативные возможности размещения</h2>
          <p className="mt-3 max-w-3xl text-[var(--muted)]">13 локаций дают бренду разные точки контакта. В каждой карточке показан момент визита и то, за счёт чего размещение становится заметным на площадке или в кадре.</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {placements.map(([location, moment, opportunity]) => (
              <article key={location} className="rounded-2xl border border-[var(--line)] bg-white p-5">
                <h3 className="font-serif text-xl font-bold">{location}</h3>
                <p className="mt-2 text-sm font-semibold">{moment}</p>
                <p className="mt-1 text-sm leading-6 text-[var(--muted)]">{opportunity}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-10 rounded-2xl bg-[var(--surface)] p-6 sm:p-8">
          <h2 className="font-serif text-3xl font-bold">Спонсорство CHIMGAN DARBAZA</h2>
          <p className="mt-3 max-w-3xl leading-7">Партнёрство даёт бренду присутствие на курорте. Выберите локации, которые подходят вашей аудитории и задачам продвижения.</p>
          <p className="mt-4 max-w-3xl text-sm text-[var(--muted)]">Источники — профессиональный дашборд Instagram, показатели отдельных публикаций на 20 ноября и архивная выгрузка курорта. Просмотры могут быть повторными. Темы архивных роликов определены по подписям.</p>
          <Link href="/ru/detail#contacts" className="mt-5 inline-block rounded-full bg-[var(--sun)] px-6 py-3 font-bold">Обсудить спонсорство →</Link>
        </section>
      </div>
    </main>
  );
}
