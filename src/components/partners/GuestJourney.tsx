const stages = [
  { title: "Знакомство онлайн", text: "Гость видит курорт и бренд в публикации, когда выбирает, куда поехать." },
  { title: "Визит на курорт", text: "Во время поездки гость встречает бренд в знакомой локации и снимает свои впечатления." },
  { title: "Публикации гостей", text: "Фото и Reels гостей появляются в соцсетях. Бренд в кадре становится частью рассказа о поездке." },
  { title: "Новая аудитория", text: "Публикации и пересылки знакомят с курортом людей, которые могут приехать и повторить этот маршрут." },
];

export function GuestJourney() {
  return (
    <>
      <ol className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stages.map(({ title, text }, index) => (
          <li key={title} className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5">
            <span aria-hidden="true" className="block text-xl font-bold text-[var(--muted)]">{index === 0 ? "↻" : "→"}</span>
            <h3 className="mt-2 font-serif text-xl font-bold">{title}</h3>
            <p className="mt-2 text-sm leading-6">{text}</p>
          </li>
        ))}
      </ol>
      <p className="mt-4 max-w-3xl text-sm leading-6 text-[var(--muted)]">Контент амбассадоров и партнёров дополняет публикации гостей. Их аудитория может увидеть то же размещение ещё до поездки.</p>
    </>
  );
}
