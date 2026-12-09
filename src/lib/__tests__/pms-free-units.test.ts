import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/*
 * freeUnits — проверка «есть ли свободный домик» перед заявкой с сайта.
 *
 * 07.12.2026 на сайт добавили юрту, а в таблице units её единиц нет: таблицу
 * заполняет scripts/db-migrate.mjs, и там только 10 глэмпингов и 10 шале.
 * Старый запрос считал свободные единицы и на юрте получал 0 — форма отвечала
 * бы «на эти даты мест нет» на любые даты. Ноль единиц типа в базе значит
 * «база этот тип не ведёт», а не «всё занято».
 */

const db = vi.hoisted(() => ({ rows: [] as unknown[], fail: false, sql: "" }));

vi.mock("@/lib/sql-client", () => ({
  sqlClient: () => ({
    query: async (text: string) => {
      db.sql = text;
      if (db.fail) throw new Error("db down");
      return db.rows;
    },
  }),
}));

import { freeUnits } from "@/lib/pms";

describe("freeUnits", () => {
  beforeEach(() => {
    process.env.DATABASE_URL = "postgres://test";
    db.rows = [];
    db.fail = false;
  });
  afterEach(() => {
    delete process.env.DATABASE_URL;
  });

  it("тип без единиц в базе (юрта) — не «занято»", async () => {
    db.rows = [{ total: 0, n: 0 }];
    expect(await freeUnits("yurt", "2026-12-20", "2026-12-21")).toBeGreaterThan(0);
  });

  it("все домики типа заняты — 0, форма скажет «мест нет»", async () => {
    db.rows = [{ total: 10, n: 0 }];
    expect(await freeUnits("glamping", "2026-12-20", "2026-12-21")).toBe(0);
  });

  it("свободные есть — их число", async () => {
    db.rows = [{ total: 10, n: 3 }];
    expect(await freeUnits("cottage", "2026-12-20", null)).toBe(3);
  });

  it("выключенные домики входят в total: закрытый оператором тип остаётся «занят»", async () => {
    // total считается по всем единицам типа, active — только внутри FILTER.
    db.rows = [{ total: 10, n: 0 }];
    await freeUnits("glamping", "2026-12-20", null);
    expect(db.sql).toMatch(/FILTER\s*\(\s*WHERE u\.active/);
    expect(db.sql).toMatch(/WHERE u\.room_slug = \$1\s*$/);
  });

  it("база недоступна — гостю не мешаем", async () => {
    db.fail = true;
    expect(await freeUnits("glamping", "2026-12-20", null)).toBeGreaterThan(0);
  });
});
