import Link from "next/link";

export const metadata = { title: "Instagram курорта — отчёт для партнёров", robots: { index: false } };

const figures = [
  ["1 180 419", "аккаунтов увидели контент", "Охват вырос на 126% к предыдущим 90 дням. 97,4% охваченных аккаунтов увидели материалы, будучи вне числа подписчиков."],
  ["187 367", "раз зрители поделились Reels", "Ролики дали 90,1% из 598 398 взаимодействий с контентом курорта. Зрители сами пересылали сюжеты другим людям."],
  ["7 520", "нажатий на внешнюю ссылку", "За период профиль посетили 165 110 раз. На каждые 100 посещений пришлось 4,55 нажатия. Эти данные описывают действия в профиле курорта."],
];

const scenes = [
  ["Глэмпинг · выбор проживания", "123 504 воспроизведения", "В ролике от 3 сентября зрители знакомились с домиком A-frame. Для следующей съёмки предлагаем сюжет от входа до обустроенного интерьера. Размещение партнёра можно увидеть в той же обстановке, в которой его встретит гость."],
  ["Тюбинг · эмоция в движении", "97 366 воспроизведений", "Ролик о спуске от 27 октября собрал 7 468 действий. Стоит испытать два начала ролика — ожидание на старте и реакцию после спуска. Видимость бренда проверить на общем плане трассы."],
  ["Пикник и бассейн · день с семьёй", "Идея для следующей серии", "Снять, как семья переходит от отдыха у воды к обеду на топчане. Проверить, сохраняют ли зрители такой маршрут и делятся ли им при планировании поездки."],
];

export default function InstagramReport() {
  return <main lang="ru" className="bg-[var(--paper)] text-[var(--ink)]">
    <div className="mx-auto max-w-6xl px-5 py-12 sm:py-16">
      <Link href="/ru/#audience" className="font-semibold underline">← Аудитория курорта</Link>
      <p className="mt-8 text-sm font-semibold">Instagram Insights · 20 августа — 17 ноября 2026</p>
      <h1 className="mt-3 max-w-4xl font-serif text-4xl font-bold sm:text-6xl">Как гости знакомятся с Чимганом через Instagram</h1>
      <p className="my-6 max-w-3xl text-lg leading-8">За 90 дней контент CHIMGAN DARBAZA увидели более миллиона аккаунтов. Для партнёра особенно интересны две сцены, уже привлёкшие внимание зрителей, — знакомство с домиком и спуск на тюбинге.</p>
      <div className="grid gap-4 md:grid-cols-3">{figures.map(([value,label,note]) => <article key={label} className="rounded-3xl bg-[#1f2a33] p-6 text-white"><p className="font-serif text-4xl">{value}</p><h2 className="mt-2 font-bold">{label}</h2><p className="mt-4 leading-7">{note}</p></article>)}</div>
      <h2 className="mt-12 font-serif text-3xl font-bold">Где снимать с партнёром</h2>
      <div className="mt-5 grid gap-4 md:grid-cols-3">{scenes.map(([title,result,copy]) => <article key={title} className="rounded-3xl border border-[var(--line)] bg-white p-6"><h3 className="font-serif text-2xl font-bold">{title}</h3><p className="my-3 font-semibold">{result}</p><p className="leading-7">{copy}</p></article>)}</div>
      <section className="mt-10 max-w-3xl space-y-4 leading-7"><h2 className="font-serif text-3xl font-bold">Что улучшить в следующей серии</h2><p>За последние 30 дней периода вышло 38 роликов против 20 за предыдущие 30 дней. Сумма воспроизведений выросла, а медиана одного ролика снизилась с 13 957 до 9 823. У более свежих публикаций было меньше времени собрать просмотры.</p><p>Предлагаем начать с двух роликов об одной локации. Согласуем с партнёром место в кадре и задачу съёмки. Через семь дней после каждой публикации сравним охват, пересылки и сохранения на 1 000 охваченных аккаунтов. Так можно выбрать сюжет для продолжения серии.</p><p className="text-sm text-[var(--muted)]">Источник — сводка аккаунта Instagram Insights и карточки 72 Reels за отчётный период. Воспроизведения могут включать повторные просмотры. Результат совместной публикации оценивается отдельно после выхода.</p></section>
      <Link href="/ru/detail#contacts" className="mt-7 inline-block rounded-full bg-[var(--sun)] px-6 py-3 font-bold">Обсудить совместную съёмку →</Link>
    </div>
  </main>;
}
