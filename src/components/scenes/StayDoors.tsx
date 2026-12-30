import type { StayText, StayView } from "@/lib/home-scenes";
import { RevealTitle } from "./Reveal";

/** Три двери: глэмпинг, шале и юрта. Нажатие ведёт к входу в домик. */
export function StayDoors({ stays, copy }: { stays: StayView[]; copy: StayText }) {
  return (
    <section className="sc sc-stays-intro" id="stay">
      <div className="sc-sec-head">
        <p className="sc-eyebrow">{copy.eyebrow}</p>
        <RevealTitle text={copy.title} />
      </div>
      <div className="sc-doors">
        {stays.map((r, i) => (
          <a key={r.slug} className="sc-door motion-reveal" data-delay={String(i * 110)} href={`#stay-${r.slug}`}>
            <span className="sc-door-img">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={r.card.src}
                srcSet={r.card.srcSet}
                sizes={r.card.sizes}
                alt={r.card.alt}
                loading="lazy"
                decoding="async"
                style={{ objectPosition: r.door ? "50% 55%" : r.card.position }}
              />
            </span>
            <span className="sc-door-num" aria-hidden="true">
              {r.num}
            </span>
            <span className="sc-door-body">
              <b>
                {r.name}
                {r.isNew ? <em className="sc-badge-new">{copy.isNew}</em> : null}
              </b>
              <i>{r.price}</i>
            </span>
            <span className="sc-door-go">{copy.enter}</span>
          </a>
        ))}
      </div>
    </section>
  );
}
