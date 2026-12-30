"use server";

import { contacts } from "@/content/contacts";
import { poolClosure } from "@/content/pool-closure";
import { topchanPricing } from "@/content/pricing";
import { getPricing } from "@/lib/pricing-live";
import { esc } from "@/lib/telegram";
import { validateLegalConsents } from "@/lib/legal-consent";
import {
  deliverRequest,
  dialable,
  isWeekend,
  money,
  todayTashkent,
} from "@/lib/request-delivery";
import { pageLine, trafficSource } from "@/lib/request-context";
import { activityRulesVersion } from "@/content/policies-activity";
import { topchanClosure } from "@/content/topchan-closure";
import { text } from "@/lib/localize";

export type TopchanResult = { ok: true } | { ok: false; error: string };

const MESSAGES = {
  ru: {
    nameRequired: "Укажите имя",
    phoneRequired: "Укажите номер телефона",
    phoneInvalid: "Проверьте номер телефона",
    dateRequired: "Выберите дату визита",
    datePast: "Дата уже прошла — выберите другую",
    failed: `Не удалось отправить заявку. Позвоните нам: ${contacts.phone}`,
  },
  uz: {
    nameRequired: "Ismingizni kiriting",
    phoneRequired: "Telefon raqamingizni kiriting",
    phoneInvalid: "Telefon raqamini tekşiring",
    dateRequired: "Taşrif sanasini tanlang",
    datePast: "Bu sana ötib ketgan — boşqasini tanlang",
    failed: `Arizani yuborib bölmadi. Bizga qönğiroq qiling: ${contacts.phone}`,
  },
  en: {
    nameRequired: "Please enter your name",
    phoneRequired: "Please enter your phone number",
    phoneInvalid: "Please check your phone number",
    dateRequired: "Please pick a visit date",
    datePast: "That date has passed — please pick another",
    failed: `We couldn't send your request. Please call us: ${contacts.phone}`,
  },
} as const;

type Lang = keyof typeof MESSAGES;

/** The cooking rentals, looked up by key so a price change lands in one place. */
function extraRate(
  live: { extras: { key: string; weekday: number; weekend: number }[] },
  key: string,
  weekend: boolean,
): number {
  const item = live.extras.find((p) => p.key === key);
  if (!item) return 0;
  return weekend ? item.weekend : item.weekday;
}

/**
 * Topchan day booking.
 *
 * Priced per topchan, not per guest — the single most expensive mistake this
 * form could make. One seats up to eight, so the number of topchans is derived
 * from the party size rather than typed in, and a party of nine quietly becomes
 * two topchans instead of being told to book again.
 */
export async function submitTopchanRequest(formData: FormData): Promise<TopchanResult> {
  // Honeypot — a field no human sees. Bots that fill it get a silent success.
  if (((formData.get("company") as string | null) ?? "").trim()) return { ok: true };

  const localeRaw = ((formData.get("locale") as string | null) ?? "").trim();
  const lang: Lang = localeRaw === "uz" || localeRaw === "en" ? localeRaw : "ru";
  // Топчаны закрыты (topchan-closure.ts): страница формы не показывает, но
  // открытая до закрытия вкладка ещё может её отправить.
  if (topchanClosure.closed) return { ok: false, error: text(topchanClosure.formError, lang) };
  // Откуда пришла заявка: контекст обращения для оператора.
  const page = pageLine(formData);
  // Метки utm — словами: «визитка из шапки Instagram», а не три параметра.
  const source = trafficSource(formData);
  const m = MESSAGES[lang];

  const legalError = validateLegalConsents(formData, lang, { activityRules: true });
  if (legalError) return { ok: false, error: legalError };

  const name = ((formData.get("name") as string | null) ?? "").trim();
  const phone = ((formData.get("phone") as string | null) ?? "").trim();
  const date = ((formData.get("date") as string | null) ?? "").trim();
  const message = ((formData.get("message") as string | null) ?? "").trim();

  if (!name) return { ok: false, error: m.nameRequired };
  if (!phone) return { ok: false, error: m.phoneRequired };
  if (phone.replace(/\D/g, "").length < 7) return { ok: false, error: m.phoneInvalid };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { ok: false, error: m.dateRequired };
  if (date < todayTashkent()) return { ok: false, error: m.datePast };

  // 240 = the whole property's thirty topchans at eight each; a sanity bound so
  // a typo can't produce a nonsense total, not a booking limit anyone will hit.
  const num = (v: string, max = 240) => Math.min(Math.max(parseInt(v, 10) || 0, 0), max);
  const guests = Math.max(num(((formData.get("guests") as string | null) ?? "").trim()), 1);
  // These caps must match the form's max= exactly. A lower one here silently
  // truncates the quantity: the guest sees a total for 40 kazans and the
  // operator is sent an invoice for 30.
  const kazan = num(((formData.get("kazan") as string | null) ?? "").trim(), 50);
  const mangal = num(((formData.get("mangal") as string | null) ?? "").trim(), 50);
  const firewood = num(((formData.get("firewood") as string | null) ?? "").trim(), 50);
  const charcoal = num(((formData.get("charcoal") as string | null) ?? "").trim(), 50);
  // Бассейн закрыт (pool-closure.ts): его строки в заявку не попадают.
  const poolOpen = !poolClosure.closed;
  const towels = poolOpen ? num(((formData.get("towels") as string | null) ?? "").trim(), 50) : 0;
  // Pool upsell — the CMO's «Добавить доступ в бассейн». Charged per head at the
  // published pool tariff, so it has to know the age split.
  const poolAdults = poolOpen ? num(((formData.get("poolAdults") as string | null) ?? "").trim(), 200) : 0;
  const poolKids = poolOpen ? num(((formData.get("poolKids") as string | null) ?? "").trim(), 200) : 0;

  const weekend = isWeekend(date);
  const consentEvidence =
    `Согласие: Правила безопасности на активностях от ${activityRulesVersion.date} (раздел о топчане), ` +
    "Публичная оферта и Политика конфиденциальности (согласие на обработку персональных данных).";

  // Capacity stays a code constant: it is a divisor, and furniture, not a price.
  const live = await getPricing();
  const topchans = Math.max(Math.ceil(guests / topchanPricing.capacity), 1);
  const rent = weekend ? live.topchan.weekend : live.topchan.weekday;
  // Цена одна всю неделю (прайс 18.12.2026) — так и пишем оператору.
  const tariff = live.topchan.weekday === live.topchan.weekend ? "единый" : weekend ? "Пт–Вс" : "Пн–Чт";

  const kazanRate = extraRate(live, "kazan", weekend);
  const mangalRate = extraRate(live, "mangal", weekend);
  const firewoodRate = extraRate(live, "firewood", weekend);
  const charcoalRate = extraRate(live, "charcoal", weekend);
  const poolAdultRate = weekend ? live.pool.adult.weekend : live.pool.adult.weekday;
  const poolKidRate = weekend ? live.pool.child.weekend : live.pool.child.weekday;

  const lines: { label: string; qty: number; rate: number }[] = [
    /**
     * «Аренда топчана», а не «Топчан (до 8 чел.)».
     *
     * Оператор прочитал в телеграме строку «(до 8 чел.)» и решил, что бот
     * посчитал бунгало — у которого вместимость 4. Вместимость топчана и так
     * стоит строкой выше, в «Гостей: 8 · топчанов: 1», а рядом с суммой она
     * читается как характеристика оплаченного объекта и путает.
     */
    { label: "Аренда топчана", qty: topchans, rate: rent },
    { label: "Бассейн, взрослые и 15+", qty: poolAdults, rate: poolAdultRate },
    { label: "Бассейн, дети 5–15", qty: poolKids, rate: poolKidRate },
    { label: "Аренда казана", qty: kazan, rate: kazanRate },
    { label: "Аренда мангала", qty: mangal, rate: mangalRate },
    { label: "Дрова, вязанка", qty: firewood, rate: firewoodRate },
    { label: "Уголь, кг", qty: charcoal, rate: charcoalRate },
    { label: "Полотенце", qty: towels, rate: live.pool.extras.towel },
  ].filter((l) => l.qty > 0);

  const total = lines.reduce((sum, l) => sum + l.qty * l.rate, 0);
  const tel = dialable(phone);

  const telegramHtml = [
    "<b>🛖 Заявка на топчан</b>",
    "",
    `<b>Имя:</b> ${esc(name)}`,
    // Bare international number on its own line: Telegram rejects tel: links in
    // both HTML and inline buttons, but recognises a plain number and offers to
    // call. Anything appended to this line can break that detection.
    `📞 <b>Телефон:</b> ${esc(tel)}`,
    `<b>Дата:</b> ${esc(date)} · тариф ${tariff}`,
    `<b>Гостей:</b> ${guests} · <b>топчанов:</b> ${topchans}`,
    "",
    ...lines.map(
      (l) => `<b>${esc(l.label)}:</b> ${l.qty} × ${money(l.rate)} = ${money(l.qty * l.rate)} сум`,
    ),
    "",
    `<b>ИТОГО: ${money(total)} сум</b>`,
    ...(message ? ["", `<b>Комментарий:</b> ${esc(message)}`] : []),
    "",
    `<b>Согласие:</b> правила безопасности на активностях (от ${activityRulesVersion.date}), публичная оферта и обработка персональных данных по Политике конфиденциальности`,
    "",
    `<i>Заявка с сайта chimgandarbaza.uz${page ? ` · страница: ${esc(page)}` : ""}${source ? ` · пришёл из: ${esc(source)}` : ""} · язык гостя: ${lang}</i>`,
  ].join("\n");

  const emailHtml = `<div style="font-family:system-ui,sans-serif;max-width:520px">
      <h2 style="color:#1a4d2e">🛖 Заявка на топчан</h2>
      <p><b>Имя:</b> ${esc(name)}<br>
         <b>Телефон:</b> <a href="tel:${esc(tel)}">${esc(tel)}</a><br>
         <b>Дата:</b> ${esc(date)} · тариф ${tariff}<br>
         <b>Гостей:</b> ${guests} · <b>топчанов:</b> ${topchans}</p>
      <ul>${lines
        .map((l) => `<li>${esc(l.label)}: ${l.qty} × ${money(l.rate)} = ${money(l.qty * l.rate)} сум</li>`)
        .join("")}</ul>
      <p><b>К оплате:</b> ${money(total)} сум</p>
      ${message ? `<p><b>Комментарий:</b> ${esc(message)}</p>` : ""}
      <p style="color:#7a7a73;font-size:12px">Отправлено с chimgandarbaza.uz</p>
    </div>`;

  const { telegramOk, emailOk } = await deliverRequest({
    telegramHtml,
    emailSubject: `Топчан · ${name} · ${date} · ${guests} гост.`,
    emailHtml,
    record: {
      service: "topchan",
      date,
      name,
      phone: tel,
      adults: guests,
      kids: 0,
      toddlers: 0,
      units: topchans,
      extras: [...lines.slice(1).map((l) => `${l.label} ×${l.qty}`), consentEvidence],
      total,
      tariff,
      message: message || undefined,
      locale: lang,
    },
  });

  console.log(
    `[topchan] telegram=${telegramOk ? "sent" : "failed"} email=${emailOk ? "sent" : "skipped/failed"} | ${name}, ${date}, ${guests} guests, ${topchans} topchan(s), total ${total}`,
  );

  // Never show a fake success: if nothing left the building, tell them to call.
  if (!telegramOk && !emailOk) return { ok: false, error: m.failed };
  return { ok: true };
}
