import Link from "next/link";
import Image from "next/image";
import { ResortGallery } from "@/components/partners/ResortGallery";
import { ContactBlock } from "@/components/partners/ContactBlock";

export const metadata = { title: "О проекте — CHIMGAN DARBAZA", robots: { index: false } };

export default function ProjectPage() {
  return (
    <main lang="ru" className="bg-[var(--paper)]">
      <section className="mx-auto grid max-w-6xl items-center gap-8 px-5 py-12 lg:grid-cols-2 lg:py-20">
        <div><Image src="/images/partners/placements/project-logo.webp" alt="" width={360} height={224} className="mb-5 h-16 w-auto rounded-xl bg-[#1f2a33] p-2" /><p className="text-sm font-bold text-[var(--muted)]">О проекте · Чимган, Узбекистан</p>
          <h1 className="mt-4 font-serif text-5xl font-bold sm:text-6xl">CHIMGAN DARBAZA</h1>
          <p className="mt-5 text-lg leading-8">Круглогодний горный курорт на высоте 1700 м. На девяти гектарах соседствуют домики для проживания, ресторан, семейные пикники и тюбинг. Летом день можно провести у бассейна, зимой — на трассе.</p>
        </div>
        <Image src="/images/resort/2026-08/chalet-peaks.jpg" alt="Шале у подножия гор" width={900} height={675} className="w-full rounded-3xl" />
      </section>
      <section className="mx-auto max-w-6xl px-5 pb-12" aria-labelledby="resort-stats">
        <h2 id="resort-stats" className="font-serif text-3xl font-bold">Курорт в цифрах</h2>
        <dl className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            ["9 га", "территории"],
            ["1 700 м", "над уровнем моря"],
            ["20", "отдельных домиков"],
            ["≈ 250 тыс.", "гостей в год · оценка курорта"],
          ].map(([value, label]) => (
            <div key={label} className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 sm:p-6">
              <dt className="text-sm text-[var(--muted)]">{label}</dt>
              <dd className="mt-2 font-serif text-2xl font-bold sm:text-3xl">{value}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="mx-auto max-w-6xl px-5 pb-12">
        <h2 className="font-serif text-4xl font-bold">Проживание в горах</h2>
        <p className="mt-4 max-w-3xl leading-7">Глэмпинг A-frame площадью 32 м² рассчитан на двоих. В шале — две отдельные спальни и кухня-гостиная для семьи или компании. Базовое размещение в шале — четверо гостей, с дополнительными местами — до шести.</p>
        <a href="https://chimgandarbaza.uz/ru/nomera" className="mt-3 inline-block font-semibold underline">Подробности о размещении на сайте курорта</a>
      </section>
      <ResortGallery />
      <section className="mx-auto max-w-6xl px-5 pb-12"><h2 className="font-serif text-4xl font-bold">Возможности для партнёров</h2><p className="my-4 max-w-3xl leading-7">Гости знакомятся с курортом и через публикации. Среди материалов в отчёте Instagram за август — ноябрь 2026 года ролик о глэмпинге набрал 123 504 воспроизведения, а ролик о тюбинге — 97 366. На карте можно посмотреть, где бренд впишется в такие сцены.</p><Link href="/ru/detail#map" className="inline-block rounded-full bg-[var(--sun)] px-6 py-3 font-bold">Доступные зоны размещения →</Link></section>
      <section id="contacts" className="mx-auto max-w-6xl scroll-mt-32 px-5 py-12"><ContactBlock /></section>
    </main>
  );
}
