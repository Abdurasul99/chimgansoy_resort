"use client";

// Body scroll-lock helper with reference counting and iOS-safe behavior.
// Multiple components can lock concurrently — body is only released when
// every locker has called unlock(). Used by the LogoIntro overlay and the
// Header mobile-drawer; they must not clobber each other.

let lockCount = 0;
let savedCssText = "";
let savedScrollY = 0;

export function lock(): void {
  if (typeof document === "undefined") return;
  if (lockCount === 0) {
    savedScrollY = window.scrollY;
    savedCssText = document.body.style.cssText;
    // iOS Safari requires position:fixed to actually stop body scroll.
    document.body.style.cssText +=
      `;position:fixed;top:-${savedScrollY}px;left:0;right:0;width:100%;overflow:hidden;`;
    // Smooth scrolling has to stand down too, otherwise it keeps easing towards
    // a target while the body is pinned — and lands somewhere else on release.
    window.__lenis?.stop();
  }
  lockCount += 1;
}

export function unlock(): void {
  if (typeof document === "undefined") return;
  if (lockCount <= 0) return;
  lockCount -= 1;
  if (lockCount === 0) {
    document.body.style.cssText = savedCssText;
    // Мгновенно, мимо `html { scroll-behavior: smooth }` из globals.css. Без
    // этого там, где Lenis выключен (/bron, телефоны), браузер анимировал возврат:
    // окно закрывалось, страница улетала наверх (scrollY 0) и за ~0,7 с ехала
    // обратно — замер 04.12.2026 на окне условий отмены. Этим же путём
    // закрываются меню, галерея и карточка блюда.
    const root = document.documentElement;
    const behavior = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    window.scrollTo(0, savedScrollY);
    root.style.scrollBehavior = behavior;
    // The document height was collapsed while pinned; re-measure before handing
    // control back, then snap (not animate) to where the user actually was.
    const lenis = window.__lenis;
    if (lenis) {
      lenis.resize();
      lenis.start();
      lenis.scrollTo(savedScrollY, { immediate: true, force: true });
    }
  }
}

// Test/debug only — never call from production code.
export function _resetLock(): void {
  lockCount = 0;
  savedCssText = "";
  savedScrollY = 0;
}
