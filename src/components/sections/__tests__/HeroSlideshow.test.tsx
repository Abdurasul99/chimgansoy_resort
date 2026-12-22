/**
 * HeroSlideshow: rotates on desktop, stands still everywhere else.
 *
 * The static case is the one the operator asked for (2026-08-04, "чтобы
 * постоянно картинки не менялись") and it is the case a phone gets, so it is
 * tested for what actually costs money if it regresses: exactly ONE slide in
 * the DOM. A background image is fetched as soon as it is painted, opacity:0
 * or not, so three slides means three hero photos downloaded on a phone that
 * will only ever show the first.
 */
import { describe, expect, it, beforeEach, afterEach, vi } from "vitest";
import { render, screen, act, fireEvent } from "@testing-library/react";
import { HERO_SLIDES } from "@/content/hero-slides";
import { HeroSlideshow } from "../HeroSlideshow";

// Indicator dots live in an aria-hidden container ({hidden:true} required to query)
const getDotButtons = () => screen.getAllByRole("button", { hidden: true });

/**
 * Slide layers are plain divs; count them by the background variable. Since
 * 18.11.2026 the photo is set as --bg-sm/--bg-lg (optimizer URLs, the CSS rule
 * in globals.css picks one), not as an inline background-image.
 */
const countSlides = (container: HTMLElement) =>
  Array.from(container.querySelectorAll<HTMLElement>("div[style]")).filter((el) =>
    el.style.getPropertyValue("--bg-sm").includes(encodeURIComponent("/images/resort/")),
  ).length;

/**
 * happy-dom's matchMedia answers `false` to everything, which would make every
 * test run the mobile path. This drives both queries the component listens to.
 */
function mockMedia({ wide, calm = false }: { wide: boolean; calm?: boolean }) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      matches: query.includes("prefers-reduced-motion") ? calm : wide,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      onchange: null,
      dispatchEvent: vi.fn(),
    })),
  );
}

describe("HeroSlideshow", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    document.documentElement.removeAttribute("data-season");
    window.localStorage.clear();
    mockMedia({ wide: true });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  describe("desktop", () => {
    // С 02.12.2026 («Ночь в горах») кадров два — оба вечерние.
    it("renders every slide and one indicator dot per slide", () => {
      const { container } = render(<HeroSlideshow />);
      expect(countSlides(container)).toBe(HERO_SLIDES.length);
      expect(getDotButtons()).toHaveLength(HERO_SLIDES.length);
    });

    it("clicking a dot switches to that slide", () => {
      render(<HeroSlideshow />);
      const buttons = getDotButtons();
      // Slide 0 active initially — first dot has w-8 class
      expect(buttons[0].querySelector(".w-8")).toBeInTheDocument();

      fireEvent.click(buttons[1]);
      expect(buttons[1].querySelector(".w-8")).toBeInTheDocument();
      expect(buttons[0].querySelector(".w-8")).not.toBeInTheDocument();
    });

    it("auto-advances slides on the 5.5s interval", () => {
      render(<HeroSlideshow />);
      expect(getDotButtons()[0].querySelector(".w-8")).toBeInTheDocument();
      act(() => vi.advanceTimersByTime(5_600));
      expect(getDotButtons()[1].querySelector(".w-8")).toBeInTheDocument();
    });
  });

  describe("phone", () => {
    beforeEach(() => mockMedia({ wide: false }));

    it("renders a single slide and no dots", () => {
      const { container } = render(<HeroSlideshow />);
      expect(countSlides(container)).toBe(1);
      expect(screen.queryAllByRole("button", { hidden: true })).toHaveLength(0);
    });

    it("never advances, however long the page is left open", () => {
      const { container } = render(<HeroSlideshow />);
      const before = container.innerHTML;
      act(() => vi.advanceTimersByTime(60_000));
      expect(container.innerHTML).toBe(before);
    });
  });

  it("respects prefers-reduced-motion on a wide screen", () => {
    mockMedia({ wide: true, calm: true });
    const { container } = render(<HeroSlideshow />);
    expect(countSlides(container)).toBe(1);
    act(() => vi.advanceTimersByTime(12_000));
    expect(countSlides(container)).toBe(1);
  });

  it("сезон больше ни на что не влияет", () => {
    // Зимняя тема снята оператором 09.09.2026: слайдер показывает те же
    // летние кадры независимо от того, что осталось в localStorage у гостя,
    // который заходил сюда зимой.
    window.localStorage.setItem("cgs_season", "winter");
    render(<HeroSlideshow />);
    expect(countSlides(document.body)).toBeGreaterThan(0);
  });
});
