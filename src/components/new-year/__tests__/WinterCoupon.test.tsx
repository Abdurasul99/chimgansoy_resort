/**
 * Карточки акций «Ночи в горах» в блоке акций главной (WinterCoupon): список
 * по срокам, расчёт из тарифа, кнопки с меткой акции и utm_medium=offers.
 * До 02.12.2026 те же карточки стояли на зимнем экране (снят).
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { OffersSection } from "@/components/sections/OffersSection";

const at = (iso: string) => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(`${iso}T07:00:00Z`)); // полдень по Ташкенту
};

afterEach(() => {
  vi.useRealTimers();
});

const titles = (root: HTMLElement) => [...root.querySelectorAll("h3")].map((h) => h.textContent);

describe("карточки акций на главной", () => {
  it("27.11: все действующие акции", () => {
    at("2026-11-27");
    const home = render(<OffersSection locale="ru" />);
    // «2+1» снята (срок 30.11, последний заезд 24.11) — 27.11 её уже нет.
    expect(titles(home.container)).toEqual([
      "Новогодний пакет в горах",
      "Раннее бронирование — скидка до 15%",
      "−20% на Chalet весь ноябрь",
      "Скидка 15% на день рождения (на одну ночь)",
    ]);
  });

  it("расчёт — из тарифа; условия целиком", () => {
    at("2026-11-27");
    render(<OffersSection locale="ru" />);
    expect(screen.getByText("2 400 000")).toBeInTheDocument();
    expect(screen.getByText("Всего 600 000 сум / человек / ночь")).toBeInTheDocument();
    // «Не суммируется» — у каждой из трёх акций, в списке и в корешке.
    expect(screen.getAllByText("Не суммируется с другими акциями и специальными предложениями").length).toBeGreaterThanOrEqual(3);
    // Памятка владельца 12.12.2026: день рождения действует и 2–10 января, но не на пакеты.
    expect(screen.getAllByText("Действует и в праздники 2–10 января; на пакетные предложения не действует").length).toBeGreaterThan(0);
  });

  it("кнопки — с меткой акции и utm_medium=offers", () => {
    at("2026-11-27");
    render(<OffersSection locale="uz" />);
    const oneClick = screen.getAllByRole("link", { name: /Bir bosişda bron qiliş/ }).map((a) => a.getAttribute("href"));
    const engine = screen.getAllByRole("link", { name: "Onlayn bron qiliş" }).map((a) => a.getAttribute("href"));
    expect(oneClick).toContain("/uz/nomera/cottage?utm_source=site&utm_medium=offers&utm_content=chalet-october#zayavka");
    expect(engine).toContain("/uz/bron?room-type=5075761&utm_source=site&utm_medium=offers&utm_content=chalet-october");
    expect(oneClick).toContain("/uz/nomera?utm_source=site&utm_medium=offers&utm_content=new-year-package");
    expect(oneClick).toHaveLength(4);
    expect(engine).toHaveLength(4);
  });

  it("01.12: скидка на Chalet ушла сама", () => {
    at("2026-12-01");
    const home = render(<OffersSection locale="ru" />);
    expect(titles(home.container)).toEqual([
      "Новогодний пакет в горах",
      "Раннее бронирование — скидка до 15%",
      "Скидка 15% на день рождения (на одну ночь)",
    ]);
  });

  it("новогодний пакет: цена за весь пакет и с гостя, программа; 01.01 карточки уже нет", () => {
    at("2026-12-10");
    render(<OffersSection locale="ru" />);
    // Глэмпинг и юрта (с 10.12.2026, когда вышла страница юрты) — по
    // 14 000 000 на двоих, шале — 28 000 000 на четверых: с гостя у всех 7 млн.
    expect(screen.getAllByText("14 000 000")).toHaveLength(2);
    expect(screen.getByText("28 000 000")).toBeInTheDocument();
    expect(screen.getAllByText("7 000 000")).toHaveLength(3);
    expect(screen.getByText("Юрта")).toBeInTheDocument();
    expect(screen.getByText(/в 14:00 праздничный плов на открытом огне/)).toBeInTheDocument();
    expect(screen.getAllByText(/дети 5–11 лет — 2 500 000 сум, от 12 лет — 4 000 000 сум/).length).toBeGreaterThan(0);
    expect(screen.getByText("−10%")).toBeInTheDocument();
    expect(screen.getByText("за 15–30 дней до заезда")).toBeInTheDocument();
    vi.useRealTimers();
    at("2027-01-01");
    const later = render(<OffersSection locale="ru" />);
    expect(titles(later.container)).not.toContain("Новогодний пакет в горах");
  });
});
