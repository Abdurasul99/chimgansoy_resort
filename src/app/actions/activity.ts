"use server";

import { getActivity } from "@/content/activities";
import { contacts } from "@/content/contacts";
import { activityRulesVersion } from "@/content/policies-activity";
import { validateLegalConsents } from "@/lib/legal-consent";
import { getPricing } from "@/lib/pricing-live";
import { pageLine, trafficSource } from "@/lib/request-context";
import { deliverRequest, dialable, money, todayTashkent } from "@/lib/request-delivery";
import { getService } from "@/lib/services-live";
import { esc } from "@/lib/telegram";

export type ActivityResult = { ok: true } | { ok: false; error: string };

const MESSAGES = {
  ru: {
    unknown: "Эта активность сейчас недоступна",
    durationRequired: "Выберите время катания",
    nameRequired: "Укажите имя",
    phoneRequired: "Укажите номер телефона",
    phoneInvalid: "Проверьте номер телефона",
    dateRequired: "Выберите дату визита",
    datePast: "Дата уже прошла — выберите другую",
    failed: `Не удалось отправить заявку. Позвоните нам: ${contacts.phone}`,
  },
  uz: {
    unknown: "Bu faoliyat hozir mavjud emas",
    durationRequired: "Sayr vaqtini tanlang",
    nameRequired: "Ismingizni kiriting",
    phoneRequired: "Telefon raqamingizni kiriting",
    phoneInvalid: "Telefon raqamini tekşiring",
    dateRequired: "Taşrif sanasini tanlang",
    datePast: "Bu sana ötib ketgan — boşqasini tanlang",
    failed: `Arizani yuborib bölmadi. Bizga qönğiroq qiling: ${contacts.phone}`,
  },
  en: {
    unknown: "This activity is not available right now",
    durationRequired: "Please choose the ride time",
    nameRequired: "Please enter your name",
    phoneRequired: "Please enter your phone number",
    phoneInvalid: "Please check your phone number",
    dateRequired: "Please pick a visit date",
    datePast: "That date has passed — please pick another",
    failed: `We couldn't send your request. Please call us: ${contacts.phone}`,
  },
} as const;

type Lang = keyof typeof MESSAGES;

const ICON = { buggy: "🏎", snezhok: "⚡️", sanki: "🛷" } as const;

/**
 * Заявка на багги, «Снежок» и санки.
 *
 * Устроена как тюбинг: день, время катания, сколько заездов, имя и телефон.
 * Цена берётся из живого тарифа на сервере, а не из формы — подменить её из
 * браузера нельзя. Скрытая в панели активность заявок не принимает.
 */
export async function submitActivityRequest(formData: FormData): Promise<ActivityResult> {
  // Ловушка для роботов — человек этого поля не видит.
  if (((formData.get("company") as string | null) ?? "").trim()) return { ok: true };

  const read = (key: string) => ((formData.get(key) as string | null) ?? "").trim();
  const localeRaw = read("locale");
  const lang: Lang = localeRaw === "uz" || localeRaw === "en" ? localeRaw : "ru";
  const m = MESSAGES[lang];
  const page = pageLine(formData);
  const source = trafficSource(formData);

  const activity = getActivity(read("activity"));
  if (!activity || !(await getService(activity.slug))) return { ok: false, error: m.unknown };

  const legalError = validateLegalConsents(formData, lang, { activityRules: true });
  if (legalError) return { ok: false, error: legalError };

  const name = read("name");
  const phone = read("phone");
  const date = read("date");
  const message = read("message");

  const { activities } = await getPricing();
  const tariff = activities[activity.slug].find((t) => String(t.minutes) === read("minutes"));
  if (!tariff) return { ok: false, error: m.durationRequired };
  if (!name) return { ok: false, error: m.nameRequired };
  if (!phone) return { ok: false, error: m.phoneRequired };
  if (phone.replace(/\D/g, "").length < 7) return { ok: false, error: m.phoneInvalid };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { ok: false, error: m.dateRequired };
  if (date < todayTashkent()) return { ok: false, error: m.datePast };

  const count = (key: string, max: number) => Math.min(Math.max(parseInt(read(key), 10) || 1, 1), max);
  const quantity = count("quantity", 50);
  const guests = count("guests", 200);
  const total = quantity * tariff.price;
  const tel = dialable(phone);
  const title = activity.title.ru;
  const line = `${title}, ${tariff.minutes} мин`;
  const consentEvidence =
    `Согласие: Правила безопасности на активностях от ${activityRulesVersion.date}, ` +
    "Публичная оферта и Политика конфиденциальности (согласие на обработку персональных данных).";

  const telegramHtml = [
    `<b>${ICON[activity.slug]} Заявка: ${esc(title)}</b>`,
    "",
    `<b>Имя:</b> ${esc(name)}`,
    // Номер целиком на своей строке — Telegram делает его кликабельным.
    `📞 <b>Телефон:</b> ${esc(tel)}`,
    `<b>Дата:</b> ${esc(date)}`,
    `<b>Гостей:</b> ${guests}`,
    "",
    `<b>${esc(line)}:</b> ${quantity} × ${money(tariff.price)} = ${money(total)} сум`,
    "",
    `<b>ИТОГО: ${money(total)} сум</b>`,
    ...(message ? ["", `<b>Комментарий:</b> ${esc(message)}`] : []),
    "",
    `<b>Согласие:</b> правила безопасности на активностях (от ${activityRulesVersion.date}), публичная оферта и обработка персональных данных по Политике конфиденциальности`,
    "",
    `<i>Заявка с сайта chimgandarbaza.uz${page ? ` · страница: ${esc(page)}` : ""}${source ? ` · пришёл из: ${esc(source)}` : ""} · язык гостя: ${lang}</i>`,
  ].join("\n");

  const emailHtml = `<div style="font-family:system-ui,sans-serif;max-width:520px">
      <h2 style="color:#1a4d2e">${ICON[activity.slug]} Заявка: ${esc(title)}</h2>
      <p><b>Имя:</b> ${esc(name)}<br>
         <b>Телефон:</b> <a href="tel:${esc(tel)}">${esc(tel)}</a><br>
         <b>Дата:</b> ${esc(date)}<br>
         <b>Гостей:</b> ${guests}</p>
      <p>${esc(line)}: ${quantity} × ${money(tariff.price)} = ${money(total)} сум</p>
      <p><b>К оплате:</b> ${money(total)} сум</p>
      ${message ? `<p><b>Комментарий:</b> ${esc(message)}</p>` : ""}
      <p><b>Согласие:</b> правила безопасности на активностях (от ${activityRulesVersion.date}), публичная оферта и обработка персональных данных по Политике конфиденциальности.</p>
      <p style="color:#7a7a73;font-size:12px">Отправлено с chimgandarbaza.uz</p>
    </div>`;

  const { telegramOk, emailOk } = await deliverRequest({
    telegramHtml,
    emailSubject: `${title} · ${name} · ${date} · ${tariff.minutes} мин`,
    emailHtml,
    record: {
      service: "activity",
      date,
      name,
      phone: tel,
      adults: guests,
      kids: 0,
      toddlers: 0,
      units: quantity,
      extras: [`${line} ×${quantity}`, consentEvidence],
      total,
      tariff: "единый",
      message: message || undefined,
      locale: lang,
    },
  });

  // Имя в журнал сервера не пишем — только то, что нужно для разбора сбоя.
  console.log(
    `[activity] telegram=${telegramOk ? "sent" : "failed"} email=${emailOk ? "sent" : "skipped/failed"} | ${activity.slug}, ${date}, ${tariff.minutes} min × ${quantity}, total ${total}`,
  );

  if (!telegramOk && !emailOk) return { ok: false, error: m.failed };
  return { ok: true };
}
