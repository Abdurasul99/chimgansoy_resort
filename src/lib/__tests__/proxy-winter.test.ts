import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { proxy } from "@/proxy";
import nextConfig from "../../../next.config";

/**
 * Зимний экран /novyi-god снят (владелец, 02.12.2026: «почему обычный сайт и
 * qish тот же… убери qish вообще»). Главная зимой — своя, без переадресации;
 * старые ссылки на экран ведут на главную.
 */

const GUEST = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";

// host — запрещённый заголовок для Request: подставляем готовому объекту
// (так же, как в proxy-hosts.test.ts).
const req = (path: string) => {
  const r = new NextRequest(new URL(path, "https://chimgandarbaza.uz"));
  Object.defineProperty(r, "headers", { value: new Headers({ host: "chimgandarbaza.uz", "user-agent": GUEST }) });
  return r;
};

/** Момент по Ташкенту (UTC+5). */
const at = (tashkent: string) => vi.spyOn(Date, "now").mockReturnValue(Date.parse(`${tashkent}+05:00`));

afterEach(() => {
  vi.restoreAllMocks();
});

describe("без зимнего экрана", () => {
  it("в сезон главная — своя, на каждом языке", () => {
    at("2026-12-15T12:00:00");
    for (const l of ["ru", "uz", "en"]) expect(proxy(req(`/${l}`))).toBeUndefined();
    expect(proxy(req("/ru/"))).toBeUndefined();
  });

  it("корень сайта — на главную языка, не на зимний экран", () => {
    at("2026-12-15T12:00:00");
    const location = proxy(req("/"))?.headers.get("location") ?? "";
    expect(new URL(location).pathname).toMatch(/^\/(ru|uz|en)$/);
  });

  it("старый адрес /novyi-god ведёт на главную того же языка", async () => {
    const redirects = await nextConfig.redirects!();
    const rule = redirects.find((r) => r.source.endsWith("/novyi-god"));
    expect(rule).toMatchObject({ source: "/:locale(ru|uz|en)/novyi-god", destination: "/:locale", permanent: false });
  });
});
