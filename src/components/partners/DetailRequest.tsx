"use client";

import { PartnerRequestForm } from "@/components/sections/PartnerRequestForm";
import type { Locale } from "@/i18n/config";
import { SHOW_PRICING } from "@/content/partners-b2b";
import { PACKAGES } from "@/lib/partners/economics";
import { useWorkbench } from "./Workbench";
import { summaryText } from "./rows";

/**
 * Заявка с рабочей панели. С расчётом (SHOW_PRICING) к сообщению прикладывается
 * сводка калькулятора; без него — только пакет, который партнёр смотрел последним.
 */
export function DetailRequest({ locale }: { locale: Locale }) {
  const { state, result } = useWorkbench();
  const summary = SHOW_PRICING ? summaryText(state, result) : `Интерес: ${PACKAGES[state.pkg].label}`;
  return <PartnerRequestForm locale={locale} calcSummary={summary} hideProgram />;
}
