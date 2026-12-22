import { BRAND_MIX } from "@/content/partners-offer";
import { STAY_MIX } from "@/content/partners-zones";

/** Условие соседства брендов: правило, пример номера и три ограничения. */
export function BrandMix() {
  return (
    <article id="brand-mix" className="mt-4 scroll-mt-24 rounded-3xl bg-[#1f2a33] p-6 text-white sm:p-8">
      <div className="grid gap-6 lg:grid-cols-2 lg:gap-10">
        <div>
          <h3 className="font-serif text-3xl font-bold">{BRAND_MIX.title}</h3>
          <p className="mt-3 text-[15px] leading-7 text-white/85">{BRAND_MIX.lead}</p>
        </div>
        <div>
          <p className="font-bold text-[var(--sun)]">{BRAND_MIX.exampleTitle}</p>
          <dl className="mt-2 divide-y divide-white/15">
            {STAY_MIX.map((m) => (
              <div key={m.place} className="flex flex-wrap justify-between gap-x-4 py-2.5 text-[15px]">
                <dt>{m.place}</dt>
                <dd className="font-bold">{m.brand}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <ul className="mt-6 grid gap-5 border-t border-white/20 pt-6 md:grid-cols-3">
        {BRAND_MIX.rules.map((r) => (
          <li key={r.title}>
            <p className="font-bold">{r.title}</p>
            <p className="mt-1 text-sm leading-6 text-white/80">{r.text}</p>
          </li>
        ))}
      </ul>
      <p className="mt-6 max-w-3xl border-t border-white/20 pt-5 text-[15px] leading-7 text-white/85">{BRAND_MIX.price}</p>
    </article>
  );
}
