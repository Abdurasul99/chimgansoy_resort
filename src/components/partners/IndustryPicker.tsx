"use client";

import Link from "next/link";
import { useState } from "react";
import { mapPoints } from "@/content/partners-map";
import { INDUSTRIES, type IndustryKey } from "@/content/partners-offer";
import { trackEvent } from "@/lib/analytics";

/**
 * Выбор отрасли на лендинге (пакет Codex 02): плашки — группа с одним выбором
 * (радиокнопки), сетка 3 / 2 / 1 колонки. Выбор меняет описание на этой же
 * странице; под группой одна кнопка «Смотреть на карте», активная после выбора.
 */
const pointLabel = (id: string) => {
  const p = mapPoints.find((m) => m.id === id);
  if (!p) return id;
  return p.name === "Парковка" && p.subtitle ? `${p.name} ${p.subtitle}` : p.name;
};

export function IndustryPicker({ detailHref }: { detailHref: string }) {
  const [key, setKey] = useState<IndustryKey | null>(null);
  const ind = INDUSTRIES.find((i) => i.key === key) ?? null;

  return (
    <div>
      <fieldset>
        <legend className="mb-4 text-base text-[var(--muted)]">Выберите отрасль, чтобы увидеть подходящие локации и моменты, когда гость встречает бренд.</legend>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 lg:gap-6">
          {INDUSTRIES.map((i) => {
            const on = key === i.key;
            return (
              <label
                key={i.key}
                className={`relative block cursor-pointer rounded-2xl border bg-white px-5 py-4 transition hover:border-[var(--sun)] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--sun-dark)] ${
                  on ? "border-2 border-[var(--sun-dark)] bg-[#fff7ea] px-[19px] py-[15px]" : "border-[var(--line)]"
                }`}
              >
                <input
                  type="radio"
                  name="industry"
                  value={i.key}
                  checked={on}
                  onChange={() => {
                    setKey(i.key);
                    trackEvent("partner_industry_pick", { industry: i.key });
                  }}
                  className="absolute right-4 top-5 h-5 w-5 accent-[#d98a14]"
                />
                <span className="block pr-8 font-serif text-2xl font-bold">{i.title}</span>
                <span className="mt-1 block text-sm leading-6 text-[var(--ink)]/75">{i.route}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="mt-6 min-h-[5rem]" aria-live="polite">
        {ind ? (
          <div>
            <p className="text-sm font-semibold text-[var(--muted)]">13 локаций для отрасли «{ind.title}». Приоритетные точки:</p>
            <p className="mt-1 text-base font-semibold">{ind.picks.map((p) => pointLabel(p.point)).join(" · ")}</p>
          </div>
        ) : (
          <p className="text-sm text-[var(--muted)]">Подборка появится после выбора.</p>
        )}
        <Link
          href={ind ? `${detailHref}?industry=${ind.key}#map` : "#industries"}
          aria-disabled={!ind}
          tabIndex={ind ? 0 : -1}
          onClick={(e) => {
            if (!ind) e.preventDefault();
          }}
          className={`mt-4 inline-flex rounded-full px-7 py-3.5 font-bold transition ${
            ind ? "bg-[var(--sun)] text-[var(--on-accent)] hover:bg-[var(--sun-dark)] hover:text-white" : "cursor-not-allowed bg-[var(--line)] text-[var(--muted)]"
          }`}
        >
          Смотреть на карте →
        </Link>
      </div>
    </div>
  );
}
