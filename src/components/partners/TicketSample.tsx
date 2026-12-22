import Image from "next/image";

/** Рисунок в духе QR: три метки по углам и узор. Это образец — код не считывается. */
const N = 21;
const CELLS = Array.from({ length: N * N }, (_, i) => {
  const x = i % N;
  const y = Math.floor(i / N);
  const corner = [[0, 0], [N - 7, 0], [0, N - 7]].find(([cx, cy]) => x >= cx - 1 && x <= cx + 7 && y >= cy - 1 && y <= cy + 7);
  if (corner) {
    const d = Math.max(Math.abs(x - corner[0] - 3), Math.abs(y - corner[1] - 3));
    return d === 3 || d <= 1;
  }
  return (x * 7 + y * 11 + x * y * 3) % 5 < 2;
});

/** Пример электронного билета: так он выглядит в Telegram и в письме. */
export function TicketSample() {
  return (
    <figure className="mx-auto w-full max-w-sm">
      <div className="overflow-hidden rounded-3xl bg-white text-[#1f2a33] shadow-[var(--shadow-card-hover)]">
        <div className="relative h-40">
          <Image src="/images/resort/2026-08/pool-panorama.jpg" alt="" fill sizes="384px" className="object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0d161b]/90 to-transparent" />
          <p className="absolute bottom-4 left-5 right-5 font-serif text-3xl font-bold leading-none text-white">Летний фестиваль в Чимгане</p>
        </div>
        <dl className="grid grid-cols-2 gap-4 p-5 text-sm">
          {[["Гость", "Имя Фамилия"], ["Билет", "Суббота"], ["Дата", "Лето 2027"], ["Место", "CHIMGAN DARBAZA"]].map(([k, v]) => (
            <div key={k}><dt className="text-xs text-[#5b666d]">{k}</dt><dd className="font-bold">{v}</dd></div>
          ))}
        </dl>
        <div className="flex items-center gap-5 border-t-2 border-dashed border-[#d9d4c7] p-5">
          <svg viewBox={`0 0 ${N} ${N}`} className="size-28 shrink-0" shapeRendering="crispEdges" aria-hidden="true">
            {CELLS.map((on, i) => on && <rect key={i} x={i % N} y={Math.floor(i / N)} width="1" height="1" fill="#1f2a33" />)}
          </svg>
          <div className="text-sm">
            <p className="font-bold">Покажите код на входе</p>
            <p className="mt-2 text-xs text-[#5b666d]">Партнёры события</p>
            <p className="mt-1 flex flex-wrap gap-1.5 text-xs font-semibold">
              {["Бренд 1", "Бренд 2", "Бренд 3"].map((b) => <span key={b} className="rounded border border-[#d9d4c7] px-2 py-1">{b}</span>)}
            </p>
          </div>
        </div>
      </div>
      <figcaption className="mt-3 text-center text-sm text-white/75">Образец билета. Оформим его в стиле вашего события.</figcaption>
    </figure>
  );
}
