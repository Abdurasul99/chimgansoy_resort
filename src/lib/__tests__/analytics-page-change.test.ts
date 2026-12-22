import { beforeEach, describe, expect, it, vi } from "vitest";

/* Метрика не видит переходы Next без перезагрузки — их шлёт trackPageChange. */

describe("trackPageChange", () => {
  const ym = vi.fn();

  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv("NEXT_PUBLIC_YANDEX_METRICA_ID", "111294737");
    ym.mockClear();
    window.ym = ym;
  });

  it("первую страницу не дублирует, переход шлёт один раз", async () => {
    const { trackPageChange } = await import("@/lib/analytics");
    trackPageChange("/ru/nomera");
    expect(ym).not.toHaveBeenCalled();
    trackPageChange("/ru/nomera/yurt");
    trackPageChange("/ru/nomera/yurt");
    expect(ym).toHaveBeenCalledTimes(1);
    expect(ym.mock.calls[0].slice(0, 2)).toEqual([111294737, "hit"]);
    expect(ym.mock.calls[0][3].referer).toMatch(/\/ru\/nomera$/);
  });
});
