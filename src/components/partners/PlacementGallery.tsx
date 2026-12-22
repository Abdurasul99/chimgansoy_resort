import Image from "next/image";
import Link from "next/link";
import { mapPoints } from "@/content/partners-map";
import { EARLY_PRICE, fmtSum, rateForPoint } from "@/content/partners-offer";
import { ZONES } from "@/content/partners-zones";
import { CardRail } from "./CardRail";

/** Все 13 зон на лендинге. Кадр с примером оформления важнее обычного фото. Карточка ведёт в карточку зоны на карте. */
export function PlacementGallery({ detail }: { detail: string }) {
  return (
    <section className="mt-8" aria-labelledby="placement-gallery-title">
      <h3 id="placement-gallery-title" className="font-serif text-2xl font-bold sm:text-3xl">13 зон размещения</h3>
      <p className="mb-5 mt-2 max-w-3xl text-sm leading-6 text-[var(--muted)]">{EARLY_PRICE.title} {EARLY_PRICE.badge}. {EARLY_PRICE.terms}</p>
      <CardRail label="Зоны размещения">
        {mapPoints.map((p) => {
          const photo = p.photos.find((ph) => ph.kind === "visual") ?? p.photos[0];
          const rate = rateForPoint(p.id);
          return (
            <Link key={p.id} href={`${detail}?zone=${p.id}#map`} className="group flex h-full flex-col overflow-hidden rounded-3xl border border-[var(--line)] bg-white transition hover:border-[var(--sun)]">
              <div className="relative aspect-video bg-[#1f2a33]">
                {photo ? (
                  <Image src={photo.src} alt={p.name} fill sizes="(min-width: 1024px) 340px, (min-width: 640px) 45vw, 80vw" className="object-cover" />
                ) : (
                  <span className="grid h-full place-items-center px-6 text-center font-serif text-2xl font-bold text-white">{p.name}</span>
                )}
                {photo?.kind === "visual" && <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-bold">Пример оформления</span>}
              </div>
              <div className="flex flex-1 flex-col p-5">
                <h4 className="font-serif text-2xl font-bold">{p.name}{p.subtitle && <span className="block font-sans text-sm font-semibold text-[var(--muted)]">{p.subtitle}</span>}</h4>
                <p className="mt-2 text-sm leading-6 text-[var(--muted)]">{ZONES[p.id].headline}</p>
                {rate && (
                  <p className="mt-auto pt-4 text-sm"><b className="text-base">{fmtSum(rate.monthly)}</b> / {rate.unit} в мес.{rate.points.length > 1 && <span className="block text-xs text-[var(--muted)]">за глэмпинги, шале и юрты вместе</span>}</p>
                )}
                <span className="mt-3 text-sm font-bold group-hover:underline">Подробнее о зоне →</span>
              </div>
            </Link>
          );
        })}
      </CardRail>
    </section>
  );
}
