"use client";

import { useRef } from "react";

const opportunities = [
  ["Тюбинг", "Драйв", "≈ 6,6 млн просмотров у 11 Reels", "Старт → трасса → финиш"],
  ["Глэмпинги", "Выходные вдвоём", "124 тыс. просмотров Reels", "Архитектура → интерьер → вид"],
  ["Шале", "Семейный отдых", "20 тыс. просмотров обзора", "Заселение → день вместе"],
  ["Зимняя трасса", "Сезонный интерес", "18 тыс. просмотров снежного утра", "Снег → катание → впечатления"],
  ["Аквазона", "Летний досуг", "Часы у воды", "Бассейн → отдых → фото"],
  ["Топчаны", "Семейный пикник", "Долгий контакт", "Общий стол → общие кадры"],
  ["Ворота", "Весь поток гостей", "Въезд и выезд", "Первое впечатление → узнавание"],
  ["Электрозарядка", "Автомобильная аудитория", "9 тыс. просмотров Reels", "Приезд → зарядка → отдых"],
  ["Парковка вдоль аллеи", "Пешеходный маршрут", "Последовательная видимость", "Автомобиль → аллея → локации"],
  ["Верхняя парковка", "Начало прогулки", "Контакт на подходе", "Остановка → путь к отдыху"],
  ["Ресторан", "Обед и ужин", "Время за общим столом", "Встреча → еда → фотографии"],
  ["Летний ресторан", "Горный фон", "Открытая площадка", "Обед → пейзаж → кадр"],
  ["Юрты", "Национальный колорит", "Терраса с видом на закат", "Купол → интерьер → закат"],
];

export function CreativeOpportunities() {
  const rail = useRef<HTMLDivElement>(null);
  return (
    <section className="mt-10" aria-labelledby="placements">
      <h2 id="placements" className="font-serif text-3xl font-bold">Креативные возможности размещения</h2>
      <p className="mt-3 text-sm text-[var(--muted)]">Сначала — локации с заметными результатами Reels в исследовании, далее — точки контакта на маршруте гостя. У тюбинга — сумма 11 роликов из подборки на 22 декабря 2026 года, у остальных зон — отдельные ролики за 20 августа – 17 ноября.</p>
      <div className="mt-4 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2">
        <button aria-label="Предыдущие возможности" onClick={() => rail.current?.scrollBy({ left: -rail.current.clientWidth, behavior: "smooth" })} className="size-10 rounded-full border bg-white">←</button>
        <div ref={rail} role="region" aria-label="Возможности 13 локаций" tabIndex={0} className="grid grid-flow-col grid-rows-2 auto-cols-[100%] gap-3 overflow-x-auto snap-x snap-mandatory sm:auto-cols-[calc((100%_-_0.75rem)/2)] lg:auto-cols-[calc((100%_-_1.5rem)/3)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {opportunities.map(([title, strength, fact, journey]) => (
            <article key={title} className="snap-start rounded-2xl border border-[var(--line)] bg-white p-4">
              <p className="text-xs font-semibold text-[var(--muted)]">{strength}</p>
              <h3 className="mt-1 font-serif text-xl font-bold">{title}</h3>
              <p className="mt-4 border-l-4 border-[var(--sun)] pl-3 font-semibold">{fact}</p>
              <p className="mt-3 text-xs leading-5 text-[var(--muted)]">{journey}</p>
            </article>
          ))}
        </div>
        <button aria-label="Следующие возможности" onClick={() => rail.current?.scrollBy({ left: rail.current.clientWidth, behavior: "smooth" })} className="size-10 rounded-full border bg-white">→</button>
      </div>
    </section>
  );
}
