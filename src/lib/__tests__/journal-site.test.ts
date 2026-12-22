import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/*
 * journal-site/ — страница журнала для отдельного хостинга (Netlify и т. п.).
 * Тексты гостей приходят с сервера как есть: попади они в innerHTML, гость
 * мог бы прислать боту скрипт, который выполнится у менеджера.
 */

const dir = join(process.cwd(), "journal-site");
const read = (f: string) => readFileSync(join(dir, f), "utf8");

describe("страница журнала на отдельном хостинге", () => {
  const js = read("app.js");

  it("берёт данные только с нашего API", () => {
    expect(js).toContain('var API = "https://chimgandarbaza.uz/api/journal"');
    expect(read("_headers")).toContain("connect-src https://chimgandarbaza.uz;");
    expect(read("index.html")).toContain("connect-src https://chimgandarbaza.uz;");
  });

  it("не вставляет HTML: никаких innerHTML / insertAdjacentHTML / document.write / eval", () => {
    expect(js).not.toMatch(/innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(|new Function/);
  });

  it("закрыта от поисковиков и от встраивания в чужие страницы", () => {
    expect(read("robots.txt")).toContain("Disallow: /");
    expect(read("index.html")).toContain('name="robots" content="noindex, nofollow"');
    expect(read("_headers")).toMatch(/frame-ancestors 'none'/);
    expect(read("_headers")).toMatch(/X-Frame-Options: DENY/);
  });

  it("в ней нет ни паролей, ни токенов, ни данных гостей", () => {
    for (const f of ["app.js", "index.html", "_headers", "netlify.toml"]) {
      expect(read(f)).not.toMatch(/PASSWORD=|AUTH_SECRET|DATABASE_URL|Bearer [A-Za-z0-9]/);
    }
  });

  it("длинное имя гостя не растягивает карточки за экран (22.12.2026)", () => {
    const css = read("style.css");
    for (const cls of ["chats", "log"]) {
      expect(css).toMatch(new RegExp(`\\.${cls} \\{[^}]*grid-template-columns: minmax\\(0, 1fr\\)`));
    }
    expect(css).toMatch(/\.card-name \{[^}]*overflow-wrap: anywhere/);
  });
});
