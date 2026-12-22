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
    title: { ru: "Горы Чимган", uz: "Çimyon toğlari", en: "Chimgan mountains" },
    distance: { ru: "рядом с курортом", uz: "kurort yaqinida", en: "near the resort" },
    image: "chimganMountains",
    description: {
      ru: "Маршруты, виды и сезонные активности для гостей, которые хотят добавить к отдыху горный сценарий.",
      uz: "Dam olişini toğ sayri bilan boyitmoqçi bölgan mehmonlar uçun marşrutlar, manzaralar va mavsumiy maşğulotlar.",
      en: "Routes, views, and seasonal activities for guests who want a mountain layer in their stay.",
    },
  },
  {
    title: { ru: "Канатные дороги", uz: "Kanat yöllari", en: "Cable cars" },
    distance: { ru: "короткая поездка", uz: "qisqa safar", en: "short drive" },
    image: "cableCars",
    description: {
      ru: "Подходят для семейных прогулок и панорамных кадров в течение дня.",
      uz: "Oilaviy sayrlar va kun davomida panorama suratlar uçun mos.",
      en: "Good for family walks and panoramic photos during the day.",
    },
  },
  {
    title: { ru: "Горные прогулки", uz: "Toğ sayrlari", en: "Mountain walks" },
    distance: { ru: "от территории", uz: "hududdan", en: "from the territory" },
    image: "mountainWalks",
    description: {
      ru: `Легкие маршруты можно совместить с завтраком${poolClosure.closed ? "" : ", бассейном"} или ужином в ресторане.`,
      uz: `Yengil marşrutlarni nonuşta${poolClosure.closed ? "" : ", basseyn"} yoki restorandagi keçki ovqat bilan birlaştiriş mumkin.`,
      en: `Gentle routes can be paired with breakfast${poolClosure.closed ? "" : ", the pool,"} or dinner at the restaurant.`,
    },
  },
  {
    title: { ru: "Конные прогулки", uz: "Ot miniş", en: "Horse riding" },
    distance: { ru: "по запросу", uz: "sörov böyiça", en: "on request" },
    image: "horseRiding",
    description: {
      ru: "Сезонный формат для гостей, которым нужен более живой контакт с природой.",
      uz: "Tabiatga yanada yaqin bölişni istagan mehmonlar uçun mavsumiy format.",
      en: "A seasonal format for guests who want closer contact with nature.",
    },
  },
];
