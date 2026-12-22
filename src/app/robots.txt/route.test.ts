import { describe, expect, it } from "vitest";
import { GET } from "./route";

describe("robots.txt", () => {
  it("закрывает панель, склеивает параметры, указывает карту сайта", async () => {
    const t = await GET().text();
    expect(t).toMatch(/^User-agent: \*$/m);
    expect(t).toMatch(/^Disallow: \/admin$/m);
    expect(t).toMatch(/^Clean-param: room-type&/m);
    expect(t).toMatch(/^Sitemap: https:\/\/chimgandarbaza\.uz\/sitemap\.xml$/m);
  });
});
