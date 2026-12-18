/**
 * Хранилище на своём сервере подключено по BLOB_DIR, а не по ключу Vercel.
 *
 * Прод 05–17.12.2026: в /etc/chimgandarbaza.env нет BLOB_READ_WRITE_TOKEN (и не
 * нужно — Vercel Blob не используется с 15.09), а проверки смотрели на него.
 * Архив заявок /zayavki не пополнялся (41 «[store] … not archived»), формы
 * панели «Цены», «Услуги», «Новости», «Домики» стояли заблокированными.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { blobStoreConfigured } from "@/lib/blob-store";
import { storeConfigured } from "@/lib/requests-store";

afterEach(() => vi.unstubAllEnvs());

describe("хранилище подключено", () => {
  it("есть BLOB_DIR, ключа Vercel нет — как на сервере: подключено", () => {
    vi.stubEnv("BLOB_DIR", "/var/lib/chimgan-blob");
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "");
    expect(blobStoreConfigured()).toBe(true);
    expect(storeConfigured()).toBe(true);
  });

  it("только ключ Vercel без BLOB_DIR — не подключено: ключ больше ничего не значит", () => {
    vi.stubEnv("BLOB_DIR", "");
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "vercel_blob_rw_x");
    expect(blobStoreConfigured()).toBe(false);
    expect(storeConfigured()).toBe(false);
  });

  it("BLOB_DIR из пробелов — не подключено", () => {
    vi.stubEnv("BLOB_DIR", "   ");
    expect(blobStoreConfigured()).toBe(false);
  });
});

/** Все .ts/.tsx под папкой, без тестов. */
function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return name === "__tests__" ? [] : sources(full);
    return /\.(ts|tsx)$/.test(name) ? [full] : [];
  });
}

describe("никто не проверяет ключ Vercel Blob", () => {
  it("в коде сайта нет process.env.BLOB_READ_WRITE_TOKEN — только blobStoreConfigured()", () => {
    const root = path.resolve(__dirname, "../..");
    const offenders = sources(root).filter((f) => readFileSync(f, "utf8").includes("process.env.BLOB_READ_WRITE_TOKEN"));
    expect(offenders.map((f) => path.relative(root, f))).toEqual([]);
  });
});
