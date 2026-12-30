import type { Locale } from "@/i18n/config";

type ConsentRequirements = {
  tubingRules?: boolean;
  poolRules?: boolean;
  activityRules?: boolean;
  refund?: boolean;
};

const ERRORS: Record<
  Locale,
  { offer: string; privacy: string; tubingRules: string; poolRules: string; activityRules: string; refund: string }
> = {
  ru: {
    offer: "Подтвердите согласие с публичной офертой",
    privacy: "Подтвердите согласие на обработку персональных данных",
    tubingRules: "Подтвердите согласие с правилами тюбинговой горки",
    poolRules: "Подтвердите согласие с правилами посещения бассейна",
    activityRules: "Подтвердите согласие с правилами безопасности",
    refund: "Подтвердите согласие с правилами отмены и возврата",
  },
  uz: {
    offer: "Ommaviy oferta şartlariga roziligingizni tasdiqlang",
    privacy: "Şaxsiy ma'lumotlarni qayta işlaşga roziligingizni tasdiqlang",
    tubingRules: "Tyubing tepaligi qoidalariga roziligingizni tasdiqlang",
    poolRules: "Basseynga taşrif qoidalariga roziligingizni tasdiqlang",
    activityRules: "Xavfsizlik qoidalariga roziligingizni tasdiqlang",
    refund: "Bekor qiliş va qaytariş qoidalariga roziligingizni tasdiqlang",
  },
  en: {
    offer: "Please confirm that you accept the Public Offer",
    privacy: "Please consent to the processing of your personal data",
    tubingRules: "Please confirm that you accept the Tubing Hill Rules",
    poolRules: "Please confirm that you accept the Pool Rules",
    activityRules: "Please confirm that you accept the safety rules",
    refund: "Please confirm that you accept the cancellation and refund rules",
  },
};

const checked = (formData: FormData, name: string) => formData.get(name) === "on";

/**
 * Server-side counterpart to the required checkboxes in LegalConsentFields.
 * HTML validation improves the form experience, but it can be removed in the
 * browser, so every action rejects a request that lacks explicit consent.
 */
export function validateLegalConsents(
  formData: FormData,
  locale: Locale,
  requirements: ConsentRequirements = {},
): string | null {
  const error = ERRORS[locale];

  if (requirements.tubingRules && !checked(formData, "rulesConsent")) return error.tubingRules;
  if (requirements.poolRules && !checked(formData, "poolRulesConsent")) return error.poolRules;
  if (requirements.activityRules && !checked(formData, "activityRulesConsent")) return error.activityRules;
  if (!checked(formData, "offerConsent")) return error.offer;
  if (requirements.refund && !checked(formData, "refundConsent")) return error.refund;
  if (!checked(formData, "privacyConsent")) return error.privacy;

  return null;
}
