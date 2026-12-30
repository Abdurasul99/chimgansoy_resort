import { beforeEach, describe, expect, it, vi } from "vitest";

const { deliverRequest, readOverrides } = vi.hoisted(() => ({
  deliverRequest: vi.fn(async () => ({ telegramOk: true, emailOk: true })),
  readOverrides: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/site-overrides", async (orig) => ({ ...(await orig<Record<string, unknown>>()), readOverrides }));
vi.mock("@/lib/request-delivery", async (orig) => ({ ...(await orig<Record<string, unknown>>()), deliverRequest }));

import { submitActivityRequest } from "@/app/actions/activity";
import { todayTashkent } from "@/lib/request-delivery";

const EMPTY = { prices: {}, services: {}, customServices: [], rooms: {}, photos: [], news: [] };

function form(over: Record<string, string | null> = {}): FormData {
  const fd = new FormData();
  const base: Record<string, string | null> = {
    locale: "ru",
    activity: "buggy",
    minutes: "20",
    quantity: "2",
    guests: "3",
    name: "Тест",
    phone: "+998901234567",
    date: todayTashkent(),
    offerConsent: "on",
    privacyConsent: "on",
    activityRulesConsent: "on",
    ...over,
  };
  for (const [k, v] of Object.entries(base)) if (v !== null) fd.set(k, v);
  return fd;
}

type Sent = { telegramHtml: string; record: { service: string; total: number; units: number; adults: number; extras: string[] } };
const sent = () => (deliverRequest.mock.calls as unknown as [Sent][]).at(-1)![0];

beforeEach(() => {
  deliverRequest.mockClear();
  readOverrides.mockResolvedValue(EMPTY);
});

describe("заявка на активность", () => {
  it("считает сумму по тарифу и пишет её оператору", async () => {
    expect(await submitActivityRequest(form())).toEqual({ ok: true });
    const { record, telegramHtml } = sent();
    expect(record).toMatchObject({ service: "activity", total: 400_000, units: 2, adults: 3 });
    expect(record.extras[0]).toBe("Багги для взрослых, 20 мин ×2");
    expect(record.extras[1]).toContain("18.12.2026");
    expect(telegramHtml).toContain("Багги для взрослых");
  });

  it("берёт цену из админки, а не из формы", async () => {
    readOverrides.mockResolvedValue({ ...EMPTY, prices: { "activity.buggy.20": 150_000 } });
    await submitActivityRequest(form({ price: "1", total: "1" }));
    expect(sent().record.total).toBe(300_000);
  });

  it("без согласия с правилами не принимает — на языке гостя", async () => {
    for (const [locale, re] of [["ru", /правилами безопасности/], ["uz", /Xavfsizlik/], ["en", /safety rules/]] as const) {
      expect(await submitActivityRequest(form({ locale, activityRulesConsent: null }))).toEqual({
        ok: false,
        error: expect.stringMatching(re),
      });
    }
    expect(deliverRequest).not.toHaveBeenCalled();
  });

  it("чужие минуты, прошлая дата и неизвестная активность — отказ", async () => {
    expect((await submitActivityRequest(form({ minutes: "15" }))).ok).toBe(false);
    expect((await submitActivityRequest(form({ activity: "sanki", minutes: "10" }))).ok).toBe(false);
    expect((await submitActivityRequest(form({ date: "2026-01-01" }))).ok).toBe(false);
    expect((await submitActivityRequest(form({ activity: "helicopter" }))).ok).toBe(false);
    expect(deliverRequest).not.toHaveBeenCalled();
  });

  it("скрытая в панели активность заявок не принимает", async () => {
    readOverrides.mockResolvedValue({ ...EMPTY, services: { buggy: { hidden: true } } });
    expect(await submitActivityRequest(form())).toEqual({ ok: false, error: expect.stringMatching(/недоступна/) });
    expect(deliverRequest).not.toHaveBeenCalled();
  });

  it("робот в поле-ловушке получает тишину", async () => {
    expect(await submitActivityRequest(form({ company: "x" }))).toEqual({ ok: true });
    expect(deliverRequest).not.toHaveBeenCalled();
  });
});
