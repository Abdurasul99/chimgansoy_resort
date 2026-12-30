import type { resortImages } from "./images";
import type { ActivitySlug } from "./activity-slugs";
import type { LocalizedList, LocalizedString } from "./types";

/**
 * Зимние активности: багги, электро-санки «Снежок», санки.
 *
 * Источник — «Прайс на активности» и «Правила безопасности и ответственность»
 * (PDF владельца, 30.12.2026). Здесь только то, что в них сказано: часов работы,
 * числа мест, моделей техники и шлемов в документе нет, поэтому нет и на сайте.
 * Цены — в pricing.ts (правятся в админке), полный текст правил —
 * policies-activity.ts, страница /legal/activity-rules.
 */
type ImageKey = keyof typeof resortImages;

export type Activity = {
  slug: ActivitySlug;
  /** Широкий кадр — шапка страницы. */
  image: ImageKey;
  /** Крупный план — карточки. */
  cardImage: ImageKey;
  title: LocalizedString;
  /** Короткое имя для карточки главной. */
  short: LocalizedString;
  lead: LocalizedString;
  description: LocalizedString;
  highlights: LocalizedList;
  bestFor: LocalizedString;
  /** Строка под ценой в прайсе. */
  priceNote: LocalizedString;
};

const AFTER_BRIEFING: LocalizedString = {
  ru: "Кататься можно после инструктажа",
  uz: "Sayr — operator yöriqnomasidan keyin",
  en: "Rides start after the operator's briefing",
};

export const activities: Activity[] = [
  {
    slug: "buggy",
    image: "winterBuggy",
    cardImage: "winterBuggyCard",
    title: { ru: "Багги для взрослых", uz: "Kattalar uçun baggi", en: "Buggy rides for adults" },
    short: { ru: "Багги", uz: "Baggi", en: "Buggy" },
    lead: {
      ru: "Катание на багги по снежной трассе у подножия Чимгана. Перед стартом оператор проводит инструктаж.",
      uz: "Çimyon etagidagi qorli trassada baggida sayr. Yurişdan oldin operator yöriqnoma beradi.",
      en: "A buggy ride on the snow track below Chimgan. The operator briefs you before you set off.",
    },
    description: {
      ru: "Вы катаетесь по обозначенной трассе на территории курорта. Кто может сесть за руль и сколько человек поедет, решает оператор: он смотрит на возраст, вес и число мест в машине. В метель, гололёд, при плохой видимости и в темноте катание могут приостановить.",
      uz: "Siz kurort hududidagi belgilangan trassada yurasiz. Kim rulga ötirişi va neça kişi borişini operator hal qiladi: u yoş, vazn va maşinadagi örinlar soniga qaraydi. Qor böroni, yaxmalak, yomon körinişda va qoronğida sayr töxtatilişi mumkin.",
      en: "You drive along a marked track on the resort grounds. The operator decides who may drive and how many people ride, looking at age, weight and the number of seats. Rides may be paused in a blizzard, on ice, in poor visibility and after dark.",
    },
    highlights: {
      ru: ["Для взрослых", "Инструктаж перед каждым стартом", "Размеченная снежная трасса", "Одна цена всю неделю"],
      uz: ["Kattalar uçun", "Har bir yurişdan oldin yöriqnoma", "Belgilangan qorli trassa", "Butun hafta bir xil narx"],
      en: ["For adults", "A briefing before every ride", "A marked snow track", "One price all week"],
    },
    bestFor: { ru: "Активности · для взрослых", uz: "Faol dam oliş · kattalar uçun", en: "Activities · for adults" },
    priceNote: AFTER_BRIEFING,
  },
  {
    slug: "snezhok",
    image: "winterSnezhok",
    cardImage: "winterSnezhokCard",
    title: { ru: "Электро-санки «Снежок»", uz: "«Snejok» elektr çanasi", en: "“Snezhok” electric sled" },
    short: { ru: "«Снежок»", uz: "«Snejok»", en: "“Snezhok”" },
    lead: {
      ru: "Санки с электромотором: едут сами, вам остаётся только рулить. Перед стартом оператор проводит инструктаж.",
      uz: "Elektr motorli çana: qorda özi yuradi, sizga faqat boşqariş qoladi. Yurişdan oldin operator yöriqnoma beradi.",
      en: "A sled with an electric motor: it drives itself over the snow, you just steer. The operator briefs you first.",
    },
    description: {
      ru: "«Снежок» едет по обозначенной трассе на территории курорта. Возраст, вес и другие ограничения допуска определяет оператор на месте. В метель, гололёд, при плохой видимости и в темноте катание могут приостановить.",
      uz: "«Snejok» kurort hududidagi belgilangan trassada yuradi. Yoş, vazn va boşqa çeklovlarni joyida operator belgilaydi. Qor böroni, yaxmalak, yomon körinişda va qoronğida sayr töxtatilişi mumkin.",
      en: "“Snezhok” runs on a marked track on the resort grounds. The operator sets the age, weight and other limits on site. Rides may be paused in a blizzard, on ice, in poor visibility and after dark.",
    },
    highlights: {
      ru: ["Электромотор", "Инструктаж перед каждым стартом", "Размеченная снежная трасса", "Одна цена всю неделю"],
      uz: ["Elektr motor", "Har bir yurişdan oldin yöriqnoma", "Belgilangan qorli trassa", "Butun hafta bir xil narx"],
      en: ["Electric motor", "A briefing before every ride", "A marked snow track", "One price all week"],
    },
    bestFor: { ru: "Активности · зима", uz: "Faol dam oliş · qiş", en: "Activities · winter" },
    priceNote: AFTER_BRIEFING,
  },
  {
    slug: "sanki",
    image: "winterSanki",
    cardImage: "winterSankiCard",
    title: { ru: "Санки", uz: "Çana", en: "Sledding" },
    short: { ru: "Санки", uz: "Çana", en: "Sledding" },
    lead: {
      ru: "Классические санки напрокат: полчаса или час на снежном склоне с видом на Чимган.",
      uz: "Klassik çana ijarasi: Çimyon manzarali qorli yonbağirda yarim soat yoki bir soat.",
      en: "Classic sleds to rent: half an hour or an hour on a snowy slope with a view of Chimgan.",
    },
    description: {
      ru: "Катаются только на отведённом участке, сидя лицом вперёд. Дети — под постоянным присмотром взрослого. Поднимайтесь по краю склона, а после спуска сразу освобождайте место внизу.",
      uz: "Faqat ajratilgan joyda, yuzni oldinga qaratib ötirib uçiladi. Bolalar — doimo kattalar nazoratida. Yonbağir çetidan kötariling, tuşgandan keyin pastdagi joyni darhol böşating.",
      en: "Sledding is allowed only in the marked area, sitting and facing forward. Children need an adult watching them at all times. Walk up along the edge and clear the run-out as soon as you stop.",
    },
    highlights: {
      ru: ["Отдельный участок для катания", "Подходит для семьи с детьми", "Полчаса или час", "Одна цена всю неделю"],
      uz: ["Uçiş uçun alohida joy", "Bolali oilaga mos", "Yarim soat yoki bir soat", "Butun hafta bir xil narx"],
      en: ["A separate sledding area", "Good for families with children", "Half an hour or an hour", "One price all week"],
    },
    bestFor: { ru: "Активности · для всей семьи", uz: "Faol dam oliş · butun oila uçun", en: "Activities · for the family" },
    priceNote: {
      ru: "Кататься можно только на отведённом участке",
      uz: "Uçiş — faqat ajratilgan joyda",
      en: "Sledding is allowed only in the marked area",
    },
  },
];

export function getActivity(slug: string): Activity | undefined {
  return activities.find((a) => a.slug === slug);
}

/** «Главное о безопасности» — шесть пунктов с первой страницы прайса. */
export const activitySafety: { title: LocalizedString; items: LocalizedList; note: LocalizedString; link: LocalizedString } = {
  title: { ru: "Главное о безопасности", uz: "Xavfsizlik haqida asosiysi", en: "Safety essentials" },
  items: {
    ru: [
      "Прослушайте инструктаж оператора до начала катания.",
      "Не допускаются гости в состоянии опьянения, беременные и гости с противопоказаниями по здоровью.",
      "Дети — только под постоянным присмотром взрослых.",
      "Двигайтесь только по размеченной трассе и в отведённой зоне.",
      "Наденьте тёплую одежду и нескользящую обувь. Шарфы и капюшоны не должны свисать.",
      "Не оставляйте вещи без присмотра: курорт за них не отвечает.",
    ],
    uz: [
      "Sayrdan oldin operator yöriqnomasini tinglang.",
      "Mast holatdagi, homilador va salomatligi töğri kelmaydigan mehmonlarga ruxsat berilmaydi.",
      "Bolalar — faqat kattalarning doimiy nazoratida.",
      "Faqat belgilangan trassa va ajratilgan hududda harakatlaning.",
      "Issiq kiyim va sirpanmaydigan poyabzal kiying. Şarf va kapyuşonlar osilib turmasin.",
      "Buyumlaringizni qarovsiz qoldirmang: kurort ular uçun javob bermaydi.",
    ],
    en: [
      "Listen to the operator's briefing before you ride.",
      "Guests who are intoxicated, pregnant or have a medical contraindication may not ride.",
      "Children need an adult watching them at all times.",
      "Stay on the marked track and inside the assigned area.",
      "Wear warm clothes and non-slip shoes. Scarves and hoods must not hang loose.",
      "Do not leave belongings unattended: the resort is not responsible for them.",
    ],
  },
  note: {
    ru: "Оплачивая услугу, гость обязуется соблюдать правила и отвечает за свою безопасность и безопасность окружающих. Администрация вправе изменять цены и режим работы.",
    uz: "Xizmat uçun tölov qilgan mehmon qoidalarga rioya qilişni, öz va atrofdagilar xavfsizligini ta'minlaşni zimmasiga oladi. Ma'muriyat narx va iş vaqtini özgartirişga haqli.",
    en: "By paying for the service, the guest agrees to follow the rules and is responsible for their own safety and the safety of others. The resort may change prices and working hours.",
  },
  link: { ru: "Полные правила безопасности", uz: "Xavfsizlik qoidalari töliq", en: "Full safety rules" },
};

/** Подпись к нарисованным кадрам: техника на них может отличаться от настоящей. */
export const illustrationNote: LocalizedString = {
  ru: "Иллюстрация: техника на месте может отличаться",
  uz: "Illyustratsiya: joydagi texnika boşqaça bölişi mumkin",
  en: "Illustration: the actual equipment may differ",
};
