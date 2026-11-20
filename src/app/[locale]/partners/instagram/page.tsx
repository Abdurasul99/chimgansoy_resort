import Link from "next/link";
import { ResortGallery } from "@/components/partners/ResortGallery";

export const metadata = { title: "Instagram курорта — отчёт для партнёров", robots: { index: false } };

const examples = [
  { title: "Сентябрьское предложение 2+1", views: 208462, shares: 9798, saves: 3282 },
  { title: "Обзор глэмпинга A-frame", views: 123504, shares: 3876, saves: 1131 },
  { title: "Октябрьское предложение 2+1", views: 106468, shares: 3197, saves: 935 },
  { title: "Спуск на тюбинге", views: 97366, shares: 4561, saves: 614 },
  { title: "Романтический отдых", views: 90936, shares: 3887, saves: 825 },
];

const ideas = [
  {
    location: "Тюбинг",
    format: "Первый спуск от лица гостя",
    evidence: "97 366 воспроизведений и 4 561 пересылка у лидера. Другой ролик с той же ценой набрал 9 544 воспроизведения.",
    brief: "Начать с момента старта или реакции на финише. Из одного выезда собрать спуск от первого лица, реакцию друзей и вечерний заезд. Бренд уместен в общем плане старта или финиша.",
    measure: "Пересылки и досмотры",
  },
  {
    location: "Глэмпинг и шале",
    format: "Экскурсия по домику за несколько кадров",
    evidence: "123 504 воспроизведения у обзора A-frame и 19 729 у обзора шале. Сентябрьский и октябрьский ролики 2+1 набрали 208 462 и 106 468.",
    brief: "Открыть дверь в первом кадре и пройти маршрут гостя: спальня, кухня, вид из окна. Выпустить варианты для пары и семьи. Действующее предложение с понятными условиями можно вынести в отдельный ролик.",
    measure: "Сохранения и переходы к проживанию",
  },
  {
    location: "Проживание для двоих",
    format: "Подготовка сюрприза и реакция",
    evidence: "90 936 воспроизведений и 3 887 пересылок у романтического сюжета.",
    brief: "Показать комнату до и после подготовки, затем — реакцию пары. Повторяемый формат для выходных и памятных дат. Бренд может появиться в подготовке сюрприза или в деталях ужина.",
    measure: "Пересылки и сохранения",
  },
  {
    location: "Трасса и зимние виды",
    format: "Одна локация до и после снегопада",
    evidence: "17 901 воспроизведение и 802 пересылки у ролика о первом снежном утре.",
    brief: "Снять одинаковый ракурс в разные дни и добавить практическую информацию о доступных активностях. Выпускать серию при заметной смене погоды.",
    measure: "Пересылки и переходы к информации о визите",
  },
  {
    location: "Бассейн, топчаны и рестораны",
    format: "Готовый маршрут семейного дня",
    evidence: "Семейный отзыв у воды набрал 11 206 воспроизведений, открытие ресторана — 7 836. Потенциал маршрута через топчаны предстоит измерить.",
    brief: "Объединить воду, пикник и обед в один короткий маршрут. Из того же выезда выпустить отдельные истории: чем заняться у воды, как устроен пикник и куда зайти на обед.",
    measure: "Сохранения маршрута и пересылки",
  },
  {
    location: "Ворота и парковки",
    format: "Дорога в Чимган от первого лица",
    evidence: "Ролик об электрозарядке набрал 8 928 воспроизведений и 24 пересылки.",
    brief: "Снять связный маршрут через ворота и парковку к первой активности. Отдельная версия отвечает, где припарковаться и как добраться до нужной зоны. Проезд через ворота даёт естественный кадр для бренда.",
    measure: "Сохранения и переходы к маршруту",
  },
];

const number = new Intl.NumberFormat("ru-RU");

export default function InstagramReport() {
  return (
    <main lang="ru" className="bg-[var(--paper)] text-[var(--ink)]">
      <div className="mx-auto max-w-6xl px-5 py-12 sm:py-16">
        <Link href="/ru/#audience" className="font-semibold underline">← Аудитория курорта</Link>
        <header className="mt-8 rounded-3xl bg-[#1f2a33] p-6 text-white sm:p-10">
          <p className="text-sm font-semibold text-[var(--sun)]">Instagram Insights · 20 августа — 17 ноября 2026</p>
          <h1 className="mt-3 max-w-4xl font-serif text-4xl font-bold sm:text-6xl">Какие сюжеты привлекают внимание к Чимгану</h1>
          <dl className="mt-8 grid gap-5 sm:grid-cols-3">
            {[
              ["1,18 млн", "охваченных аккаунтов", "+126% к предыдущим 90 дням"],
              ["187 367", "пересылок Reels", "90,1% взаимодействий с контентом дали Reels"],
              ["7 520", "нажатий на внешнюю ссылку", "165 110 посещений профиля"],
            ].map(([value, label, detail]) => (
              <div key={label} className="border-t border-white/30 pt-4">
                <dt className="font-serif text-4xl text-[var(--sun)]">{value}</dt>
                <dd className="mt-2 font-semibold">{label}</dd>
                <dd className="mt-1 text-sm text-white/80">{detail}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-7">
            <p className="mb-2 text-sm font-semibold">97,4% охвата пришлись на аккаунты вне числа подписчиков</p>
            <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-white/30"><div style={{ width: "97.4%" }} className="h-full bg-[var(--sun)]" /></div>
          </div>
        </header>

        <section className="mt-10" aria-labelledby="reel-results">
          <h2 id="reel-results" className="font-serif text-3xl font-bold">Пять самых просматриваемых Reels</h2>
          <p className="mt-2 text-[var(--muted)]">Два предложения по проживанию вошли в тройку по воспроизведениям. Среди роликов без акции тюбинг собрал больше всего пересылок в этой пятёрке.</p>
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

        <section className="mt-10" aria-labelledby="series">
          <h2 id="series" className="font-serif text-3xl font-bold">Что снимать в следующей серии</h2>
          <p className="mt-2 max-w-3xl text-[var(--muted)]">Начать со спуска, обзора домика и сюжета для пары. Для каждой локации предлагаем формат, который можно повторять с новыми гостями, ракурсами или по сезону.</p>
          <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {ideas.map(({ location, format, evidence, brief, measure }) => (
              <article key={location} className="rounded-2xl border border-[var(--line)] bg-white p-5">
                <p className="text-sm font-semibold text-[var(--muted)]">{location}</p>
                <h3 className="mt-1 font-serif text-2xl font-bold">{format}</h3>
                <p className="mt-3 rounded-xl bg-[var(--surface)] p-3 text-sm leading-6">{evidence}</p>
                <p className="mt-3 leading-7">{brief}</p>
                <p className="mt-4 border-t border-[var(--line)] pt-3 text-sm"><strong>Показатели серии.</strong> {measure}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-10 rounded-2xl bg-[var(--surface)] p-6 sm:p-8">
          <h2 className="font-serif text-3xl font-bold">Как оценить совместную серию</h2>
          <p className="mt-3 max-w-3xl leading-7">Сравнить через семь дней после публикации охват каждого ролика, пересылки и сохранения на 1 000 охваченных аккаунтов. Для переходов использовать отдельную размеченную ссылку. Если цель — публикации гостей, считать доступные публичные отметки курорта отдельно.</p>
          <p className="mt-4 max-w-3xl text-sm text-[var(--muted)]">Источник — Instagram Insights и карточки Reels за отчётный период. Темы определены по подписям. Воспроизведения включают повторные просмотры. Возраст роликов на момент выгрузки различается.</p>
          <Link href="/ru/detail#contacts" className="mt-5 inline-block rounded-full bg-[var(--sun)] px-6 py-3 font-bold">Обсудить совместную съёмку →</Link>
        </section>
      </div>
    </main>
  );
}
