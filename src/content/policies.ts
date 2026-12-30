import type { LocalizedList, LocalizedString } from "./types";
import { legalPolicies } from "./policies-legal";
import { amend } from "./policies-legal-amendments";
import { activityRulesPolicy } from "./policies-activity";
import { poolRulesPolicy } from "./policies-pool";
import { tubingLegalPolicy } from "./policies-tubing-legal";
import { certificatePolicy } from "./policies-certificate";

export type PolicyPage = {
  slug: string;
  title: LocalizedString;
  description: LocalizedString;
  /** true = final legal text (from the operator's documents) → allow indexing.
      Omitted/false on the remaining placeholder pages keeps them noindex. */
  indexable?: boolean;
  sections: {
    title: LocalizedString;
    items: LocalizedList;
  }[];
  /**
   * Приложенный документ — скан, который страница показывает и даёт скачать.
   * Есть только у сертификата: остальные документы существуют как текст, и
   * картинка вместо текста сделала бы их нечитаемыми для поиска и экранных
   * читалок.
   */
  document?: {
    /** PDF под кнопкой «скачать». */
    file: string;
    /** Картинка для показа на странице. */
    preview: string;
    /** Запасной формат для браузеров без webp. */
    previewFallback?: string;
    width: number;
    height: number;
    caption: LocalizedString;
    download: LocalizedString;
  };
};

export const policies: PolicyPage[] = [
  {
    slug: "how-to-get-there",
    title: { ru: "Как добраться", uz: "Qanday yetib boriş mumkin", en: "How to get there" },
    description: {
      ru: "Ориентиры и контакты для планирования поездки в CHIMGAN DARBAZA.",
      uz: "CHIMGAN DARBAZAga safarni rejalaştiriş uçun möljallar va kontaktlar.",
      en: "Directions and contacts for planning a trip to CHIMGAN DARBAZA.",
    },
    sections: [
      {
        title: { ru: "Перед поездкой", uz: "Safar oldidan", en: "Before the trip" },
        items: {
          ru: ["Уточните актуальную дорогу и погодные условия у администратора.", "Сохраните номер телефона и геолокацию перед выездом.", "В высокий сезон рекомендуем выезжать заранее."],
          uz: ["Administrator orqali yöl va ob-havo holatini aniqlaştiring.", "Yölga çiqişdan oldin telefon raqami va geolokatsiyani saqlang.", "Yuqori mavsumda yölga ertaroq çiqişni tavsiya qilamiz."],
          en: ["Confirm current road and weather conditions with the administrator.", "Save the phone number and location before leaving.", "In high season, plan extra travel time."],
        },
      },
    ],
  },
  {
    slug: "accommodation-rules",
    title: { ru: "Правила проживания", uz: "Yaşaş qoidalari", en: "Accommodation rules" },
    description: {
      ru: "Базовые правила для комфортного и безопасного проживания.",
      uz: "Qulay va xavfsiz yaşaş uçun asosiy qoidalar.",
      en: "Basic rules for a comfortable and safe stay.",
    },
    sections: [
      {
        title: { ru: "Проживание", uz: "Yaşaş", en: "Stay" },
        items: {
          ru: ["Заезд и выезд подтверждаются при бронировании.", "Соблюдайте тишину в ночное время.", "Берегите имущество и природную территорию курорта."],
          uz: ["Kiriş va çiqiş vaqti bron paytida tasdiqlanadi.", "Tungi vaqtda tinçlikka rioya qiling.", "Kurort mulki va tabiat hududini asrang."],
          en: ["Check-in and check-out are confirmed during booking.", "Respect quiet hours at night.", "Please take care of resort property and the natural territory."],
        },
      },
    ],
  },
  {
    slug: "resort-visiting-rules",
    title: { ru: "Правила посещения курорта", uz: "Kurortga taşrif qoidalari", en: "Resort visiting rules" },
    description: {
      ru: "Правила поведения на территории комплекса для гостей и посетителей.",
      uz: "Mehmonlar va taşrif buyuruvçilar uçun majmua hududidagi xatti-harakat qoidalari.",
      en: "Rules of conduct on the resort grounds for guests and visitors.",
    },
    sections: [
      {
        title: { ru: "На территории", uz: "Hududda", en: "On the territory" },
        items: {
          ru: ["Вход в отдельные зоны может требовать предварительного бронирования.", "Соблюдайте чистоту и инструкции персонала.", "Дети должны находиться под присмотром взрослых."],
          uz: ["Ayrim hududlarga kiriş oldindan bron talab qilişi mumkin.", "Tozalik va xodimlar körsatmalariga rioya qiling.", "Bolalar kattalar nazoratida bölişi kerak."],
          en: ["Some areas may require advance booking.", "Keep the territory clean and follow staff instructions.", "Children must be supervised by adults."],
        },
      },
      {
        // Отдельным разделом, а не строкой в общем списке: это правило гость
        // узнаёт постфактум — уже стоя у ресепшена в купальнике.
        title: { ru: "Дресс-код", uz: "Dress-kod", en: "Dress code" },
        items: {
          ru: [
            "В купальных костюмах разрешено находиться только в зоне бассейна.",
            "Передвижение по территории курорта — кафе, ресепшен, магазин, общие зоны — в одежде и обуви.",
          ],
          uz: [
            "Çömiliş kiyimida faqat basseyn zonasida böliş mumkin.",
            "Kurort hududi böylab — kafe, qabulxona, dökon, umumiy zonalar — kiyim va oyoq kiyimda yuriladi.",
          ],
          en: [
            "Swimwear may be worn in the pool area only.",
            "Elsewhere on the resort — café, reception, shop, common areas — please wear clothes and footwear.",
          ],
        },
      },
    ],
  },
  {
    slug: "user-agreement",
    title: { ru: "Пользовательское соглашение", uz: "Foydalanuvçi kelişuvi", en: "User agreement" },
    description: {
      ru: "Условия использования сайта и цифровых сервисов.",
      uz: "Sayt va raqamli xizmatlardan foydalaniş şartlari.",
      en: "Terms for using the website and digital services.",
    },
    sections: [
      {
        title: { ru: "Использование сайта", uz: "Saytdan foydalaniş", en: "Website use" },
        items: {
          ru: ["Пользователь должен предоставлять корректные контактные данные.", "Контент сайта не является финальным договором без подтверждения бронирования."],
          uz: ["Foydalanuvçi töğri kontakt ma'lumotlarini taqdim etişi kerak.", "Sayt kontenti bron tasdiqlanmagunça yakuniy şartnoma hisoblanmaydi."],
          en: ["Users should provide accurate contact details.", "Website content is not a final agreement until a booking is confirmed."],
        },
      },
    ],
  },
  // Real legal documents (Public Offer, Privacy Policy, Return & Cancellation)
  // provided by the operator — see policies-legal.ts. amend() накладывает
  // распоряжения оператора, изданные после подписания документа: пока юрист не
  // выпустил новую редакцию, страница обязана показывать срок, по которому
  // сегодня работает ресепшен. Что именно изменено — в policies-legal-amendments.ts.
  ...legalPolicies.map(amend),
  // Safety rules generated verbatim from the operator's DOCX — с теми же
  // поправками оператора: запрет совместного спуска касается и этого документа,
  // иначе два текста об одном правиле разошлись бы.
  amend(tubingLegalPolicy),
  // Раздел про бассейн из того же документа, вынесенный отдельной страницей:
  // под ним гость ставит галочку в форме заявки.
  poolRulesPolicy,
  // Багги, «Снежок», санки, топчан — правила из прайса на активности (30.12.2026).
  activityRulesPolicy,
  // Сертификат Комитета по туризму: не текст правил, а скан выданного
  // документа с реквизитами — стоит здесь же, потому что гость ищет его там,
  // где остальные официальные бумаги.
  certificatePolicy,
];
