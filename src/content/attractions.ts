import { poolClosure } from "./pool-closure";
import { resortImages } from "./images";
import type { LocalizedString } from "./types";

export type Attraction = {
  title: LocalizedString;
  distance: LocalizedString;
  description: LocalizedString;
  image: keyof typeof resortImages;
};

export const attractions: Attraction[] = [
  {
    title: { ru: "Горы Чимган", uz: "Chimyon tog'lari", en: "Chimgan mountains" },
    distance: { ru: "рядом с курортом", uz: "kurort yaqinida", en: "near the resort" },
    image: "chimganMountains",
    description: {
      ru: "Маршруты, виды и сезонные активности для гостей, которые хотят добавить к отдыху горный сценарий.",
      uz: "Dam olishini tog' sayri bilan boyitmoqchi bo'lgan mehmonlar uchun marshrutlar, manzaralar va mavsumiy mashg'ulotlar.",
      en: "Routes, views, and seasonal activities for guests who want a mountain layer in their stay.",
    },
  },
  {
    title: { ru: "Канатные дороги", uz: "Kanat yo'llari", en: "Cable cars" },
    distance: { ru: "короткая поездка", uz: "qisqa safar", en: "short drive" },
    image: "cableCars",
    description: {
      ru: "Подходят для семейных прогулок и панорамных кадров в течение дня.",
      uz: "Oilaviy sayrlar va kun davomida panorama suratlar uchun mos.",
      en: "Good for family walks and panoramic photos during the day.",
    },
  },
  {
    title: { ru: "Горные прогулки", uz: "Tog' sayrlari", en: "Mountain walks" },
    distance: { ru: "от территории", uz: "hududdan", en: "from the territory" },
    image: "mountainWalks",
    description: {
      ru: `Легкие маршруты можно совместить с завтраком${poolClosure.closed ? "" : ", бассейном"} или ужином в ресторане.`,
      uz: `Yengil marshrutlarni nonushta${poolClosure.closed ? "" : ", basseyn"} yoki restorandagi kechki ovqat bilan birlashtirish mumkin.`,
      en: `Gentle routes can be paired with breakfast${poolClosure.closed ? "" : ", the pool,"} or dinner at the restaurant.`,
    },
  },
  {
    title: { ru: "Конные прогулки", uz: "Ot minish", en: "Horse riding" },
    distance: { ru: "по запросу", uz: "so'rov bo'yicha", en: "on request" },
    image: "horseRiding",
    description: {
      ru: "Сезонный формат для гостей, которым нужен более живой контакт с природой.",
      uz: "Tabiatga yanada yaqin bo'lishni istagan mehmonlar uchun mavsumiy format.",
      en: "A seasonal format for guests who want closer contact with nature.",
    },
  },
];
