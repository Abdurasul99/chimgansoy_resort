import { afterEach, describe, expect, it, vi } from "vitest";
import { _resetLock, lock, unlock } from "@/lib/scroll-lock";

/**
 * Возврат прокрутки после окна — мгновенный.
 *
 * 04.12.2026: в globals.css стоит `html { scroll-behavior: smooth }`, и там, где
 * Lenis выключен (/bron, телефоны), window.scrollTo в unlock() анимировался —
 * окно закрывалось, страница улетала наверх и ~0,7 с ехала обратно.
 */
describe("scroll-lock", () => {
  afterEach(() => {
    _resetLock();
    vi.restoreAllMocks();
    document.documentElement.style.scrollBehavior = "";
    document.body.style.cssText = "";
  });

  it("возвращает страницу на место без плавной прокрутки и не трогает чужой стиль", () => {
    document.documentElement.style.scrollBehavior = "smooth";
    const seen: string[] = [];
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {
      seen.push(document.documentElement.style.scrollBehavior);
    });
    Object.defineProperty(window, "scrollY", { configurable: true, value: 1385 });

    lock();
    expect(document.body.style.position).toBe("fixed");
    expect(document.body.style.top).toBe("-1385px");
    unlock();

    expect(scrollTo).toHaveBeenCalledWith(0, 1385);
    expect(seen).toEqual(["auto"]);
    expect(document.documentElement.style.scrollBehavior).toBe("smooth");
    expect(document.body.style.position).toBe("");
  });

  it("два окна сразу: страница отпускается только после второго unlock", () => {
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    lock();
    lock();
    unlock();
    expect(document.body.style.position).toBe("fixed");
    expect(scrollTo).not.toHaveBeenCalled();
    unlock();
    expect(document.body.style.position).toBe("");
    expect(scrollTo).toHaveBeenCalledTimes(1);
  });
});
