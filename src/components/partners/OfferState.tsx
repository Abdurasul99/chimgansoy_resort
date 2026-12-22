"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { RATES, industryByKey, type IndustryKey, type RateId } from "@/content/partners-offer";
import { mapPoints } from "@/content/partners-map";
import { trackEvent } from "@/lib/analytics";

/**
 * Общее состояние страницы /partners/detail: выбранная отрасль, отмеченные
 * строки ставок и открытая карточка точки. Карта, подборка, ставки и контакт
 * читают одно и то же — партнёру не нужно повторять выбор.
 */
type Mode = "one" | "many" | "all";

type Ctx = {
  industry: IndustryKey | null;
  setIndustry: (k: IndustryKey | null) => void;
  selected: RateId[];
  toggle: (id: RateId) => void;
  /** Последняя отмеченная строка — туда возвращается фокус после закрытия панели выбора. */
  lastRow: RateId | null;
  /** Отметить несколько строк сразу (подборка отрасли) — режим «несколько зон». */
  addMany: (ids: RateId[]) => void;
  mode: Mode;
  setMode: (m: Mode) => void;
  openPoint: string | null;
  setOpenPoint: (id: string | null) => void;
  /** Сезонный фильтр карты: влияет на список точек и на перелистывание в карточке. */
  season: SeasonFilter;
  setSeason: (s: SeasonFilter) => void;
};

export type SeasonFilter = "all" | "summer" | "winter";

const OfferCtx = createContext<Ctx | null>(null);

export function OfferState({ children }: { children: React.ReactNode }) {
  const [industry, setIndustryState] = useState<IndustryKey | null>(null);
  const [selected, setSelected] = useState<RateId[]>([]);
  const [mode, setModeState] = useState<Mode>("many");
  const [openPoint, setOpenPointState] = useState<string | null>(null);
  const [season, setSeason] = useState<SeasonFilter>("all");
  const [lastRow, setLastRow] = useState<RateId | null>(null);

  // Отрасль из адреса (?industry=bank — так ведёт лендинг). Адрес есть только в
  // браузере, поэтому читаем после гидратации.
  useEffect(() => {
    const k = industryByKey(new URLSearchParams(window.location.search).get("industry"))?.key ?? null;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (k) setIndustryState(k);
    // ?zone=gates — ссылка с карточки зоны на лендинге сразу открывает её карточку.
    const zone = new URLSearchParams(window.location.search).get("zone");
    if (zone && mapPoints.some((p) => p.id === zone)) setOpenPointState(zone);
  }, []);

  const setIndustry = useCallback((k: IndustryKey | null) => {
    setIndustryState(k);
    if (k) trackEvent("partner_industry_select", { industry: k });
  }, []);

  const setMode = useCallback((m: Mode) => {
    setModeState(m);
    if (m === "all") setSelected(RATES.map((r) => r.id));
    if (m === "one") setSelected((s) => s.slice(0, 1));
  }, []);

  const toggle = useCallback(
    (id: RateId) => {
      setLastRow(id);
      setSelected((s) => {
        if (s.includes(id)) return s.filter((x) => x !== id);
        if (mode === "one") return [id];
        return [...s, id];
      });
    },
    [mode],
  );

  const addMany = useCallback((ids: RateId[]) => {
    setModeState("many");
    setSelected((s) => [...s, ...ids.filter((id) => !s.includes(id))]);
  }, []);

  // Ручное снятие строки в режиме «весь курорт» переводит в «несколько зон».
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (mode === "all" && selected.length < RATES.length) setModeState("many");
  }, [mode, selected.length]);

  const setOpenPoint = useCallback((id: string | null) => {
    setOpenPointState(id);
    if (id) trackEvent("partner_zone_open", { zone: id });
  }, []);

  const value = useMemo(
    () => ({ industry, setIndustry, selected, toggle, lastRow, addMany, mode, setMode, openPoint, setOpenPoint, season, setSeason }),
    [industry, setIndustry, selected, toggle, lastRow, addMany, mode, setMode, openPoint, setOpenPoint, season],
  );
  return <OfferCtx.Provider value={value}>{children}</OfferCtx.Provider>;
}

/** Для блоков, которые стоят и на лендинге (там состояния нет). */
export function useOfferOptional(): Ctx | null {
  return useContext(OfferCtx);
}

export function useOffer(): Ctx {
  const c = useContext(OfferCtx);
  if (!c) throw new Error("useOffer — только внутри <OfferState>");
  return c;
}
