import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DynamicRequestForm } from "../DynamicRequestForm";
import { StayRequestForm } from "../StayRequestForm";
import { ActivityRequestForm } from "../ActivityRequestForm";
import { TopchanRequestForm } from "../TopchanRequestForm";
import { activityPricing } from "@/content/pricing";

vi.mock("@/app/actions/stay-request", () => ({
  submitStayRequest: vi.fn(async () => ({})),
}));

vi.mock("@/app/actions/service-request", () => ({
  submitServiceRequest: vi.fn(async () => ({})),
}));

vi.mock("@/app/actions/activity", () => ({
  submitActivityRequest: vi.fn(async () => ({ ok: true })),
}));

vi.mock("@/app/actions/topchan", () => ({
  submitTopchanRequest: vi.fn(async () => ({ ok: true })),
}));

function expectCoreConsents(container: HTMLElement, locale: "ru" | "uz" | "en") {
  const offer = container.querySelector<HTMLInputElement>('input[name="offerConsent"]');
  const privacy = container.querySelector<HTMLInputElement>('input[name="privacyConsent"]');

  expect(offer).not.toBeNull();
  expect(privacy).not.toBeNull();
  expect(offer?.required).toBe(true);
  expect(privacy?.required).toBe(true);
  expect(container.querySelector(`a[href="/${locale}/legal/public-offer"]`)).not.toBeNull();
  expect(container.querySelector(`a[href="/${locale}/legal/privacy-policy"]`)).not.toBeNull();
}

describe("stay request legal consents", () => {
  for (const room of ["glamping", "cottage"] as const) {
    it(`${room}: requires offer, privacy and cancellation consents`, () => {
      const { container } = render(<StayRequestForm locale="ru" room={room} maxGuests={8} />);

      expectCoreConsents(container, "ru");
      const refund = container.querySelector<HTMLInputElement>('input[name="refundConsent"]');
      expect(refund).not.toBeNull();
      expect(refund?.required).toBe(true);
      expect(container.querySelector('a[href="/ru/legal/payment-refund"]')).not.toBeNull();
    });
  }
});

describe("dynamic service request legal consents", () => {
  it("requires offer and privacy consent", () => {
    const { container } = render(
      <DynamicRequestForm locale="uz" slug="test-service" title="Test" fields={[]} />,
    );

    expectCoreConsents(container, "uz");
  });
});

describe("активности и топчан: согласие с правилами безопасности", () => {
  const expectRules = (container: HTMLElement, locale: string) => {
    const rules = container.querySelector<HTMLInputElement>('input[name="activityRulesConsent"]');
    expect(rules?.required).toBe(true);
    expect(container.querySelector(`a[href="/${locale}/legal/activity-rules"]`)).not.toBeNull();
  };

  for (const locale of ["ru", "uz", "en"] as const) {
    it(`${locale}: форма активности — оферта, данные, правила и все цены`, () => {
      const { container } = render(
        <ActivityRequestForm
          locale={locale}
          activity="buggy"
          eyebrow="Багги"
          tariff={activityPricing.buggy}
          parking={{ weekday: 50_000, weekend: 100_000 }}
        />,
      );
      expectCoreConsents(container, locale);
      expectRules(container, locale);
      expect(container.querySelectorAll('input[name="minutes"]')).toHaveLength(3);
      expect(container.textContent).toMatch(/250.000/);
    });
  }

  it("форма топчана тоже просит согласие с правилами", () => {
    const { container } = render(<TopchanRequestForm locale="ru" />);
    expectCoreConsents(container, "ru");
    expectRules(container, "ru");
  });
});
