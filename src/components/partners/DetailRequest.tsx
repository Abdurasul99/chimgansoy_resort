"use client";

import { useEffect, useState } from "react";
import { PartnerRequestForm } from "@/components/sections/PartnerRequestForm";
import type { Locale } from "@/i18n/config";
import { SHOW_PRICING } from "@/content/partners-b2b";
import { PACKAGES } from "@/lib/partners/economics";
import { useWorkbench } from "./Workbench";
import { summaryText } from "./rows";

/**
 * Заявка с рабочей панели. С расчётом (SHOW_PRICING) к сообщению прикладывается
 * сводка калькулятора; без него — пакет и точка, выбранная кнопкой
 * «Обсудить эту точку» в паспорте (событие "cd-point" из ZoneMap).
 */
export function DetailRequest({ locale }: { locale: Locale }) {
  const { state, result } = useWorkbench();
  const [point, setPoint] = useState<string | null>(null);

  useEffect(() => {
    const on = (e: Event) => setPoint((e as CustomEvent<string>).detail);
    window.addEventListener("cd-point", on);
    return () => window.removeEventListener("cd-point", on);
  }, []);

  const summary = SHOW_PRICING
    ? summaryText(state, result)
    : [point && `Точка: ${point}`, `Интерес: ${PACKAGES[state.pkg].label}`].filter(Boolean).join("\n");

  return (
    <>
      {point && (
        <p className="mb-5 flex items-center justify-between gap-3 rounded-2xl bg-[var(--sun)]/12 px-4 py-3 text-sm">
          <span>
            Вы выбрали точку: <b>{point}</b>
          </span>
          <button type="button" onClick={() => setPoint(null)} className="text-[var(--muted)] hover:text-[var(--ink)]" aria-label="Убрать выбранную точку">
            ✕
          </button>
        </p>
      )}
      <PartnerRequestForm locale={locale} calcSummary={summary} hideProgram />
    </>
  );
}
