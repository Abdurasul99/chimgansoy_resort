/**
 * Акции на зимнем экране — те же, что в блоке акций на главной (27.11.2026:
 * «перенеси все акции туда тоже»): тот же список по тем же срокам, тот же
 * расчёт, кнопки с меткой акции и utm_medium=winter.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { WinterOffers } from "../WinterOffers";
import { OffersSection } from "@/components/sections/OffersSection";

const at = (iso: string) => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(`${iso}T07:00:00Z`)); // полдень по Ташкенту
};

afterEach(() => {
  vi.useRealTimers();
});

const titles = (root: HTMLElement) => [...root.querySelectorAll("h3")].map((h) => h.textContent);

describe("акции на зимнем экране", () => {
  it("27.11: все действующие акции — те же, что на главной", () => {
    at("2026-11-27");
    const winter = render(<WinterOffers locale="ru" title="Действующие акции" lead="…" />);
    const home = render(<OffersSection locale="ru" />);
    expect(titles(winter.container)).toEqual([
      "Новогодний пакет в горах",
      "Раннее бронирование — до −15%",
      "«2+1» — третья ночь в подарок",
      "−20% на Chalet весь ноябрь",
      "Скидка 15% на День Рождения",
    ]);
    expect(titles(winter.container)).toEqual(titles(home.container));
  });

  it("расчёт — из тарифа, как на главной; условия целиком", () => {
    at("2026-11-27");
    render(<WinterOffers locale="ru" title="Действующие акции" lead="…" />);
    expect(screen.getByText("2 400 000")).toBeInTheDocument();
    expect(screen.getByText("Всего 600 000 сум / человек / ночь")).toBeInTheDocument();
    // «Не суммируется» — у каждой из трёх акций, в списке и в корешке.
    expect(screen.getAllByText("Не суммируется с другими акциями и специальными предложениями").length).toBeGreaterThanOrEqual(3);
    expect(screen.getAllByText("Не действует на пакетные праздничные предложения").length).toBeGreaterThan(0);
  });

  it("кнопки — с меткой акции и utm_medium=winter", () => {
    at("2026-11-27");
    render(<WinterOffers locale="uz" title="Amaldagi aksiyalar" lead="…" />);
    const oneClick = screen.getAllByRole("link", { name: /Bir bosishda bron qilish/ }).map((a) => a.getAttribute("href"));
    const engine = screen.getAllByRole("link", { name: "Onlayn bron qilish" }).map((a) => a.getAttribute("href"));
    expect(oneClick).toContain("/uz/nomera/cottage?utm_source=site&utm_medium=winter&utm_content=chalet-october#zayavka");
    expect(engine).toContain("/uz/bron?room-type=5075761&utm_source=site&utm_medium=winter&utm_content=chalet-october");
    expect(oneClick).toContain("/uz/nomera?utm_source=site&utm_medium=winter&utm_content=2plus1");
    expect(oneClick).toContain("/uz/nomera?utm_source=site&utm_medium=winter&utm_content=new-year-package");
    expect(oneClick).toHaveLength(5);
    expect(engine).toHaveLength(5);
  });

  it("01.12: скидка на Chalet ушла сама — и здесь, и на главной", () => {
    at("2026-12-01");
    const winter = render(<WinterOffers locale="ru" title="Действующие акции" lead="…" />);
    expect(titles(winter.container)).toEqual([
      "Новогодний пакет в горах",
      "Раннее бронирование — до −15%",
      "«2+1» — третья ночь в подарок",
      "Скидка 15% на День Рождения",
    ]);
  });

  it("новогодний пакет: цена за весь пакет и с гостя, программа; 01.01 карточки уже нет", () => {
    at("2026-12-10");
    render(<WinterOffers locale="ru" title="Действующие акции" lead="…" />);
    expect(screen.getByText("14 000 000")).toBeInTheDocument();
    expect(screen.getByText("28 000 000")).toBeInTheDocument();
    expect(screen.getAllByText("7 000 000")).toHaveLength(2);
    expect(screen.getByText(/в 14:00 праздничный плов на открытом огне/)).toBeInTheDocument();
    expect(screen.getAllByText(/дети 5–11 лет — 2 500 000 сум, от 12 лет — 4 000 000 сум/).length).toBeGreaterThan(0);
    expect(screen.getByText("−10%")).toBeInTheDocument();
    expect(screen.getByText("за 15–30 дней до заезда")).toBeInTheDocument();
    vi.useRealTimers();
    at("2027-01-01");
    const later = render(<WinterOffers locale="ru" title="Действующие акции" lead="…" />);
    expect(titles(later.container)).not.toContain("Новогодний пакет в горах");
  });
});
