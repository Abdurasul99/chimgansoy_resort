"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import type { StaySlug } from "@/content/scenes";

/** Выбранный домик — общий для глав «войти внутрь» и календаря брони. */
const Ctx = createContext<{ room: StaySlug; setRoom: (r: StaySlug) => void }>({ room: "glamping", setRoom: () => {} });

export function ScenesProvider({ children }: { children: ReactNode }) {
  const [room, setRoom] = useState<StaySlug>("glamping");
  return <Ctx.Provider value={{ room, setRoom }}>{children}</Ctx.Provider>;
}

export const useScenes = () => useContext(Ctx);

/** Плавно к месту на странице: через Lenis, если он включён. */
export function scrollToY(top: number) {
  if (window.__lenis) window.__lenis.scrollTo(top);
  else window.scrollTo({ top, behavior: "smooth" });
}
