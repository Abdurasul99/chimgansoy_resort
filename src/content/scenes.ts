import { resortImages } from "./images";
import type { ActivitySlug } from "./activity-slugs";
import type { LocalizedString } from "./types";

/**
 * Главная «по сценам» (владелец, 30.12.2026: «дизайн полностью поменяй по
 * логике chimgan-darbaza.netlify.app»). Прокрутка ведёт гостя: вечер на
 * первом экране → три двери → вход в каждый домик → один день в горах →
 * акции → календарь с ценами.
 *
 * Здесь только слова и кадры сцен. Факты о домиках (площадь, гости, описание)
 * — в rooms.ts, цены — из Exely и прайса, условия — в booking-terms.ts:
 * собирает их lib/home-scenes.ts.
 */

export type ImageKey = keyof typeof resortImages;

export type HeroScene = {
  image: ImageKey;
  /** Вертикальный кадр для телефона, если горизонталь там не держится. */
  phone?: string;
  /** Точка кадра на широком экране и на телефоне. */
  pos: string;
  posPhone: string;
  time?: string;
  label: LocalizedString;
};

/** Зимой — вечер под снегом: домики, шале, тюбинг-горка. */
export const HERO_SCENES_WINTER: HeroScene[] = [
  {
    image: "heroAframeWinter",
    phone: "/images/resort/hero/aframe-winter-phone.jpg",
    pos: "50% 60%",
    posPhone: "50% 50%",
    time: "17:10",
    label: { ru: "Вечер у домиков A-frame", uz: "A-frame uyçalarida çiroqlar yonmoqda", en: "The A-frame windows light up" },
  },
  {
    image: "winterChalets",
    pos: "60% 60%",
    posPhone: "68% 50%",
    time: "17:25",
    label: { ru: "Шале под снегом", uz: "Qor ostidagi şalelar", en: "Chalets under the snow" },
  },
  {
    image: "winterTubing",
    pos: "50% 70%",
    posPhone: "50% 50%",
    time: "17:40",
    label: { ru: "Тюбинг-горка в огнях", uz: "Çiroqlardagi tyubing tepaligi", en: "The tubing hill in lights" },
  },
];

/** С марта снега нет — встают летние снимки (переключает lib/winter-photos.ts). */
export const HERO_SCENES_SUMMER: HeroScene[] = [
  {
    image: "aframeLawnBanner",
    pos: "50% 50%",
    posPhone: "50% 50%",
    label: { ru: "Домики A-frame летним днём", uz: "Yoz kunidagi A-frame uyçalari", en: "The A-frame cabins on a summer day" },
  },
  {
    image: "heroChaletEvening",
    pos: "50% 50%",
    posPhone: "60% 50%",
    label: { ru: "Вечер в гостиной шале", uz: "Şale mehmonxonasidagi oqşom", en: "An evening in the chalet lounge" },
  },
];

export const heroCopy = {
  place: { ru: "Горы Чимгана · 1700 м", uz: "Çimyon toğlari · 1700 m", en: "Chimgan mountains · 1,700 m" },
  // Лозунг витрины — выбран владельцем 10.12.2026.
  line1: { ru: "Вдохните горы.", uz: "Toğ havosidan nafas oling.", en: "Breathe in the mountains." },
  line2: { ru: "Выдохните город.", uz: "Şahar taşvişini unuting.", en: "Breathe out the city." },
  sub: {
    ru: "Домики A-frame, шале и юрта в 45 минутах от Ташкента. Завтрак и спуск с тюбинг-горки входят в цену.",
    uz: "Toşkentdan 45 daqiqada A-frame glemping, şale va yurta. Nonuşta va tyubing tepaligidan uçiş — narxga kiritilgan.",
    en: "A-frame glamping, chalets and a yurt, 45 minutes from Tashkent. Breakfast and a tubing ride are included.",
  },
  subSnow: {
    ru: "Зимой можно покататься на багги, «Снежке» и санках.",
    uz: "Qorda baggi, «Snejok» va çana kutmoqda.",
    en: "Buggies, the “Snezhok” sled and sledges are waiting on the snow.",
  },
  choose: { ru: "Выбрать домик", uz: "Uyçani tanlaş", en: "Choose your stay" },
  dates: { ru: "Даты и цены", uz: "Sanalar va narxlar", en: "Dates & prices" },
  live: { ru: "Сейчас в Чимгане", uz: "Hozir Çimyonda", en: "Now in Chimgan" },
  scroll: { ru: "Листайте вниз", uz: "Pastga suring — içkariga kiring", en: "Scroll and step inside" },
} satisfies Record<string, LocalizedString>;

/** Текст, который загорается по словам. */
export const manifest: LocalizedString = {
  ru: "От Ташкента до нас всего 45 минут. Здесь, на высоте 1700 метров, вечером видно закат над долиной, а ночью — звёзды над горами. Остановиться можно в домике A-frame, в шале всей семьёй или в юрте.",
  uz: "Toşkentdan qirq beş daqiqada, ming yetti yuz metr balandlikda kun vodiy uzra quyoş botişi bilan, tun esa tizma ustidagi yulduzlar bilan tugaydi. Bu yerda qolişning uç yöli bor: A-frame uyçasi, butun oila uçun şale va gumbazli yurta.",
  en: "Forty-five minutes from Tashkent, at seventeen hundred metres, the day ends with a sunset over the valley and the night with stars above the ridge. There are three ways to stay: an A-frame cabin, a chalet for the whole family and a yurt beneath its dome.",
};

export type StaySlug = "glamping" | "cottage" | "yurt";

/** Как камера входит в домик. */
export type StayEntry =
  | {
      kind: "door";
      winter: { image: ImageKey; focus: [number, number]; zoom: number };
      summer: { image: ImageKey; focus: [number, number]; zoom: number };
    }
  /** Снимка юрты снаружи нет: камера опускается от купола к кровати. */
  | { kind: "crown" };

export type StayScene = {
  slug: StaySlug;
  isNew?: boolean;
  /** Неразрывный дефис: «A-frame» не рвётся в крупном заголовке. */
  name: LocalizedString;
  tagline: LocalizedString;
  hint: LocalizedString;
  /** Шесть главных удобств; полный список — на странице домика. */
  amenities: Record<"ru" | "uz" | "en", string[]>;
  entry: StayEntry;
  inside: ImageKey;
  thumbs: { image: ImageKey; caption: LocalizedString }[];
};

export const STAY_SCENES: StayScene[] = [
  {
    slug: "glamping",
    name: { ru: "Глэмпинг A\u2011frame", uz: "A\u2011frame glemping", en: "A\u2011frame glamping" },
    tagline: {
      ru: "Деревянный домик с окном во всю стену и видом на горы.",
      uz: "Yoğoç va şişadan uçburçak — poldan tomgaça derazada toğlar.",
      en: "A triangle of timber and glass, with mountains filling the window from floor to ridge.",
    },
    hint: { ru: "Загляните внутрь", uz: "Eşikka yaqinlaşing", en: "Walk up to the door" },
    amenities: {
      ru: ["Двуспальная кровать 180×200", "Собственная терраса", "Санузел с душем", "Тёплый пол", "Кондиционер", "Wi-Fi"],
      uz: ["Ikki kişilik karavot 180×200", "Xususiy terrasa", "Duşli hammom", "Issiq pol", "Konditsioner", "Wi-Fi"],
      en: ["Double bed 180×200", "Private terrace", "Shower room", "Heated floor", "Air conditioning", "Wi-Fi"],
    },
    entry: {
      kind: "door",
      winter: { image: "doorAframeWinter", focus: [50, 66], zoom: 5.2 },
      summer: { image: "aframeTwoPeaks", focus: [53, 57], zoom: 5 },
    },
    inside: "aframeRoom",
    thumbs: [
      { image: "aframeRoom", caption: { ru: "Окно во всю стену", uz: "Poldan tomgaça deraza", en: "A window from floor to ridge" } },
      { image: "aframeLounge", caption: { ru: "Зона отдыха", uz: "Dam oliş zonasi", en: "The lounge corner" } },
      { image: "aframeBed", caption: { ru: "Кровать 180×200", uz: "180×200 karavot", en: "A 180×200 bed" } },
      { image: "aframeTerraceView", caption: { ru: "Вид с террасы", uz: "Terrasadan manzara", en: "The view from the terrace" } },
    ],
  },
  {
    slug: "cottage",
    name: { ru: "Шале", uz: "Şale", en: "Chalet" },
    tagline: {
      ru: "Две спальни, просторная кухня-зал и терраса для всей компании.",
      uz: "Ikki yotoqxona, balkalar ostidagi oşxona-zal va hamma sığadigan terrasa.",
      en: "Two bedrooms, a beamed kitchen-lounge and a terrace with room for everyone.",
    },
    hint: { ru: "Поднимитесь на террасу", uz: "Terrasaga çiqing", en: "Step up onto the terrace" },
    amenities: {
      ru: ["Туалет и душ в каждой спальне", "Полный кухонный набор", "Собственная терраса", "Тёплый пол", "Кондиционер", "Wi-Fi"],
      uz: ["Har bir yotoqxonada hojatxona va duş", "Töliq oşxona töplami", "Xususiy terrasa", "Issiq pol", "Konditsioner", "Wi-Fi"],
      en: ["Toilet and shower in each bedroom", "Full kitchen set", "Private terrace", "Heated floor", "Air conditioning", "Wi-Fi"],
    },
    entry: {
      kind: "door",
      winter: { image: "doorChaletWinter", focus: [50, 50], zoom: 4.6 },
      summer: { image: "chaletTerraceRail", focus: [50, 52], zoom: 4.6 },
    },
    inside: "chaletLounge",
    thumbs: [
      { image: "chaletLounge", caption: { ru: "Кухня-зал", uz: "Oşxona-zal", en: "The kitchen-lounge" } },
      { image: "chaletDining", caption: { ru: "Обеденный стол", uz: "Ovqatlaniş stoli", en: "The dining table" } },
      { image: "chaletHallBeams", caption: { ru: "Деревянные балки на потолке", uz: "Balkali şift", en: "The beamed ceiling" } },
      { image: "chaletBedroomDouble", caption: { ru: "Спальня", uz: "Yotoqxona", en: "A bedroom" } },
    ],
  },
  {
    slug: "yurt",
    isNew: true,
    name: { ru: "Юрта", uz: "Yurta", en: "Yurt" },
    tagline: {
      ru: "Традиционная юрта с куполом и деревянными решётчатыми стенами. Внутри — тёплый пол.",
      uz: "Boş uzra çanğarak, atrofda panjarali devor — oyoq ostida issiq pol.",
      en: "The shanyrak crown overhead, the kerege lattice around you and a heated floor underfoot.",
    },
    hint: { ru: "Загляните под купол", uz: "Gumbaz ostiga tuşing", en: "Descend beneath the dome" },
    amenities: {
      ru: ["Двуспальная кровать 180×200", "Зона отдыха с диваном", "Большая душевая", "Тёплый пол", "Мини-бар", "Терраса с видом на закат"],
      uz: ["Ikki kişilik karavot 180×200", "Divanli dam oliş zonasi", "Katta duş xonasi", "Issiq pol", "Mini-bar", "Quyoş botişiga qaragan terrasa"],
      en: ["Double bed 180×200", "Lounge area with a sofa", "Large shower room", "Heated floor", "Minibar", "A sunset terrace"],
    },
    entry: { kind: "crown" },
    inside: "yurtBedCrown",
    thumbs: [
      { image: "yurtBedCrown", caption: { ru: "Кровать под куполом", uz: "Gumbaz ostidagi karavot", en: "The bed beneath the crown" } },
      { image: "yurtBedTerraceDoor", caption: { ru: "Выход на террасу", uz: "Terrasaga çiqiş", en: "Out to the terrace" } },
      { image: "yurtArmchairsTv", caption: { ru: "Зона отдыха", uz: "Dam oliş zonasi", en: "The seating corner" } },
      { image: "yurtShower", caption: { ru: "Душевая", uz: "Duş xonasi", en: "The shower room" } },
    ],
  },
];

export const stayCopy = {
  eyebrow: { ru: "Где остановиться", uz: "Qolişning uç yöli", en: "Three ways to stay" },
  title: { ru: "Выберите\nсвой домик", uz: "Eşikni tanlang —\nva kiring", en: "Choose a door\nand step in" },
  enter: { ru: "Посмотреть", uz: "Kiriş", en: "Step in" },
  isNew: { ru: "Новинка", uz: "Yangi", en: "New" },
  inside: { ru: "Внутри", uz: "Içkarida", en: "Inside" },
  pick: { ru: "Выбрать даты", uz: "Sanalarni tanlaş", en: "Pick dates" },
  about: { ru: "О домике", uz: "Uyça haqida", en: "About this stay" },
  all: { ru: "Все домики и условия", uz: "Barça uyçalar va şartlar", en: "All stays and conditions" },
} satisfies Record<string, LocalizedString>;

/**
 * «Один день в горах» — от завтрака до ночной трассы. Время названо только
 * там, где оно известно (завтрак — stayRules.breakfast); часов работы
 * активностей владелец ещё не дал, и придумывать их нельзя.
 */
export type DayStop = {
  id: string;
  phase: LocalizedString;
  image: ImageKey;
  video?: string;
  shape: "tall" | "wide" | "video" | "square";
  title: LocalizedString;
  text: LocalizedString;
  chips?: LocalizedString[];
  /** Активность с тарифом по минутам: уходит, если скрыта в /admin/uslugi. */
  activity?: ActivitySlug;
  /** Откуда взять цену, если не активность. */
  price?: "topchan" | "tubing";
  link?: { href: string; label: LocalizedString };
};

const REQUEST: LocalizedString = { ru: "Оставить заявку", uz: "Ariza qoldiriş", en: "Send a request" };

export const DAY_STOPS: DayStop[] = [
  {
    id: "breakfast",
    phase: { ru: "Утро", uz: "Tong", en: "Morning" },
    image: "restBreakfast",
    shape: "tall",
    title: { ru: "Завтрак", uz: "Nonuşta", en: "Breakfast" },
    text: {
      ru: "Горячие блюда, выпечка и соки. Завтрак входит в стоимость проживания.",
      uz: "Issiq taomlar, pişiriqlar va şarbatlar. Nonuşta yaşaş narxiga kiritilgan.",
      en: "Hot dishes, pastries and juices. Breakfast is included with your stay.",
    },
    chips: [{ ru: "включён в проживание", uz: "narxga kiritilgan", en: "included" }],
  },
  {
    id: "buggy",
    activity: "buggy",
    phase: { ru: "Драйв", uz: "Tezlik", en: "Speed" },
    image: "winterBuggyCard",
    shape: "wide",
    title: { ru: "Багги для взрослых", uz: "Kattalar uçun baggi", en: "Buggy rides for adults" },
    text: {
      ru: "Катание по снежной трассе у подножия Чимгана. Перед стартом оператор проводит инструктаж.",
      uz: "Çimyon etagidagi qorli trassa. Yurişdan oldin operator yöriqnoma beradi.",
      en: "A snow track below Chimgan. The operator briefs you before you set off.",
    },
    link: { href: "/services/buggy", label: REQUEST },
  },
  {
    id: "snezhok",
    activity: "snezhok",
    phase: { ru: "По снегу", uz: "Qor uzra", en: "Over the snow" },
    image: "winterSnezhokCard",
    shape: "tall",
    title: { ru: "Электро-санки «Снежок»", uz: "«Snejok» elektr çanasi", en: "“Snezhok” electric sled" },
    text: {
      ru: "Едут сами, вам остаётся только рулить.",
      uz: "Qorda özi yuradi, sizga boşqariş qoladi.",
      en: "It drives itself over the snow, you just steer.",
    },
    link: { href: "/services/snezhok", label: REQUEST },
  },
  {
    id: "sanki",
    activity: "sanki",
    phase: { ru: "Всей семьёй", uz: "Oila bilan", en: "Together" },
    image: "winterSankiCard",
    shape: "square",
    title: { ru: "Санки", uz: "Çana", en: "Sledding" },
    text: {
      ru: "Классические санки напрокат: полчаса или час на снежном склоне с видом на Чимган.",
      uz: "Klassik çana ijarasi: Çimyon manzarali qorli yonbağirda yarim soat yoki bir soat.",
      en: "Classic sleds to rent: half an hour or an hour on a snowy slope with a view of Chimgan.",
    },
    link: { href: "/services/sanki", label: REQUEST },
  },
  {
    id: "tubing",
    price: "tubing",
    phase: { ru: "День", uz: "Kunduz", en: "Midday" },
    image: "tubingRide",
    video: "/video/tubing-ride.mp4",
    shape: "video",
    title: { ru: "Тюбинг-горка", uz: "Tyubing tepaligi", en: "The tubing hill" },
    text: {
      ru: "Разноцветная трасса с подъёмником, спускаются парами. Один спуск на гостя входит в стоимость проживания.",
      uz: "Kamalak trassa, kötargiç va ikki kişilik uçiş. Har bir mehmonga bir uçiş — yaşaş narxida.",
      en: "A rainbow track, a lift and rides for two. One ride per guest is included with your stay.",
    },
    chips: [
      { ru: "160 м", uz: "160 m", en: "160 m" },
      { ru: "подъёмник", uz: "kötargiç", en: "a lift" },
    ],
    link: { href: "/tubing", label: { ru: "Купить билет", uz: "Çipta sotib oliş", en: "Buy a ticket" } },
  },
  {
    id: "lunch",
    phase: { ru: "Обед", uz: "Tuşlik", en: "Lunch" },
    image: "restKebab",
    shape: "square",
    title: { ru: "Блюда на огне", uz: "Olovda pişgan taomlar", en: "Cooked over fire" },
    text: {
      ru: "Плов, шашлык и люля-кебаб. Ресторан открыт для всех, не только для гостей курорта.",
      uz: "Palov, şaşlik va lyulya-kabob. Restoran faqat kurort mehmonlari uçun emas — hamma uçun oçiq.",
      en: "Plov, shashlik and lula kebab. The restaurant is open to everyone, not only resort guests.",
    },
    chips: [{ ru: "открыт для всех", uz: "hamma uçun oçiq", en: "open to all" }],
    link: { href: "/restaurant", label: { ru: "Меню и фото", uz: "Menyu va suratlar", en: "Menu and photos" } },
  },
  {
    id: "topchan",
    price: "topchan",
    phase: { ru: "Привал", uz: "Tanaffus", en: "A break" },
    image: "winterTopchanCard",
    shape: "wide",
    title: { ru: "Топчан у мангала", uz: "Mangal yonidagi topçan", en: "A topchan by the grill" },
    text: {
      ru: "Крытый топчан с курпачами на весь день. Можно привезти свои продукты и мангал.",
      uz: "Kurpaçali yopiq topçan — butun kunga. Öz mahsulotlaringiz va mangalingizni olib keliş mumkin.",
      en: "A covered topchan with kurpacha cushions for the whole day. You may bring your own food and grill.",
    },
    link: { href: "/topchan", label: { ru: "Забронировать топчан", uz: "Topçan bron qiliş", en: "Book a topchan" } },
  },
  {
    id: "sunset",
    phase: { ru: "Закат", uz: "Quyoş botişi", en: "Sunset" },
    image: "winterChimgan",
    shape: "tall",
    title: { ru: "Вечер в горах", uz: "Derazalar yonadi", en: "The windows light up" },
    text: {
      ru: "Солнце садится за горы, в окнах домиков загорается свет.",
      uz: "Quyoş tizma ortiga botadi, uyçalarda iliq çiroqlar yonadi.",
      en: "The sun drops behind the ridge and warm light fills the cabins.",
    },
    chips: [{ ru: "1700 м над уровнем моря", uz: "dengizdan 1700 m", en: "1,700 m up" }],
  },
  {
    id: "dinner",
    phase: { ru: "Ужин", uz: "Keçki ovqat", en: "Dinner" },
    image: "restHall",
    shape: "square",
    title: { ru: "Ужин с видом на горы", uz: "Manzarali keçki ovqat", en: "Dinner with a view" },
    text: {
      ru: "В ресторане панорамные окна: можно ужинать и смотреть, как темнеет в горах.",
      uz: "Toğlarga qaragan panorama derazalar: taşqarida kun sönadi, içkarida — iliq yoruğlik.",
      en: "Panoramic windows onto the mountains: the day fades outside, warm light within.",
    },
    link: { href: "/restaurant", label: { ru: "Ресторан", uz: "Restoran", en: "The restaurant" } },
  },
  {
    id: "night",
    phase: { ru: "Ночь", uz: "Tun", en: "Night" },
    image: "tubingDuskTrack",
    shape: "tall",
    title: { ru: "Горка в огнях", uz: "Çiroqlardagi trassa", en: "The track in lights" },
    text: {
      ru: "С темнотой на трассе включают подсветку, а над горами видно звёзды.",
      uz: "Trassa kamalagi oqşomda nur soçadi, tizma uzra yulduzlar yonadi.",
      en: "The rainbow track glows at dusk and the stars come out over the ridge.",
    },
    chips: [{ ru: "подсветка трассы", uz: "trassa yoritilgan", en: "lit track" }],
  },
];

export const dayCopy = {
  eyebrow: { ru: "Чем заняться", uz: "Faqat tunaş emas", en: "More than a bed for the night" },
  title: { ru: "Один день\nв горах", uz: "Toğlarda\nbir kun", en: "One day\nin the mountains" },
  lead: {
    ru: "От завтрака до вечерней горки: листайте и смотрите, как проходит день на курорте.",
    uz: "Nonuştadan çiroqlardagi trassagaça — suring, kun köz öngingizda ötadi.",
    en: "From breakfast to the track in lights: keep scrolling and watch the day go by.",
  },
  hint: { ru: "Листайте", uz: "Suring", en: "Scroll" },
  end: { ru: "А утром —\nснова завтрак", uz: "Ertalab esa —\nyana nonuşta", en: "And in the morning,\nbreakfast again" },
  stay: { ru: "Остаться на ночь", uz: "Tunab qoliş", en: "Stay the night" },
  services: { ru: "Все цены и правила", uz: "Barça narxlar va qoidalar", en: "All prices and rules" },
} satisfies Record<string, LocalizedString>;

export const bookingCopy = {
  eyebrow: { ru: "Актуальные цены и свободные даты", uz: "Jonli narxlar va böş sanalar", en: "Live prices and free dates" },
  title: { ru: "Когда\nприедете?", uz: "Qaçon\nkelasiz?", en: "When are\nyou coming?" },
  lead: {
    ru: "Под каждой датой — цена за ночь на двоих. Выберите даты заезда и выезда, и мы покажем точную сумму.",
    uz: "Har bir sana ostidagi narx — kurortning bron tizimidan, ikki kişi uçun bir keçalik. Kiriş va çiqişni tanlang — aniq summani körsatamiz.",
    en: "The price under each date comes from the resort's booking system, per night for two. Pick check-in and check-out and we'll show the exact total.",
  },
  stay: { ru: "Домик", uz: "Uyça", en: "Stay" },
  dates: { ru: "Даты", uz: "Sanalar", en: "Dates" },
  guests: { ru: "Гости", uz: "Mehmonlar", en: "Guests" },
  adults: { ru: "Взрослые", uz: "Kattalar", en: "Adults" },
  kids: { ru: "Дети", uz: "Bolalar", en: "Children" },
  checkin: { ru: "Заезд", uz: "Kiriş", en: "Check-in" },
  checkout: { ru: "Выезд", uz: "Çiqiş", en: "Check-out" },
  choose: { ru: "Выберите дату заезда", uz: "Kiriş sanasini tanlang", en: "Choose your check-in date" },
  chooseOut: { ru: "Теперь выберите дату выезда", uz: "Endi — çiqiş sanasini", en: "Now choose check-out" },
  busyNight: {
    ru: "Некоторые ночи в этом периоде уже заняты. Выберите, пожалуйста, другие даты.",
    uz: "Bu oraliqda band keçalar bor — boşqa sanalarni tanlang.",
    en: "Some nights in this range are taken. Please choose other dates.",
  },
  checking: { ru: "Проверяем свободные домики…", uz: "Böş uyçalarni tekşiryapmiz…", en: "Checking availability…" },
  free: { ru: "Свободно", uz: "Böş", en: "Available" },
  total: { ru: "за проживание", uz: "yaşaş uçun", en: "for the stay" },
  exact: {
    ru: "Цена на выбранные даты. Завтрак включён.",
    uz: "Bu sanalar uçun bron tizimidagi narx. Nonuşta kiritilgan.",
    en: "Price from the booking system for these dates. Breakfast included.",
  },
  approx: {
    ru: "Примерная сумма по ценам из календаря. Точную вы увидите при бронировании.",
    uz: "Taxminan, kalendar narxlari böyiça. Aniq summani bron körsatadi.",
    en: "An estimate from the calendar prices. Booking will show the exact total.",
  },
  busy: {
    ru: "На эти даты всё занято. Попробуйте соседние дни или другой домик.",
    uz: "Bu sanalarda hammasi band. Qöşni kunlar yoki boşqa uyçani sinab köring.",
    en: "Fully booked for these dates. Try nearby days or another stay.",
  },
  closed: { ru: "Бронирование на эти даты ещё не открыто.", uz: "Bu sanalarga sotuv hali oçilmagan.", en: "Sales for these dates are not open yet." },
  tooMany: {
    ru: "В этом домике можно разместить до {n} гостей. Для большой компании подойдёт шале или два домика.",
    uz: "Bu uyçada — {n} mehmongaça. Katta kompaniya uçun şale yoki ikki uyça mos keladi.",
    en: "This stay sleeps up to {n}. For a bigger group, take a chalet or two cabins.",
  },
  extra: {
    ru: "За дополнительных гостей и детей есть доплата по тарифу. Сумму назовёт сотрудник при подтверждении брони.",
    uz: "Qöşimça mehmonlar va bolalar uçun tölov — tarif böyiça, xodim tasdiqlaşda aniqlaydi.",
    en: "Extra guests and children are charged per the tariff; our staff will confirm.",
  },
  book: { ru: "Забронировать онлайн", uz: "Onlayn bron qiliş", en: "Book online" },
  oneClick: { ru: "Забронировать в один клик", uz: "Bir bosişda bron qiliş", en: "Book in one click" },
  ask: { ru: "Спросить консьержа", uz: "Konsyerjdan söraş", en: "Ask the concierge" },
  reset: { ru: "Сбросить", uz: "Tozalaş", en: "Reset" },
  prev: { ru: "Предыдущий месяц", uz: "Oldingi oy", en: "Previous month" },
  next: { ru: "Следующий месяц", uz: "Keyingi oy", en: "Next month" },
  terms: { ru: "Все условия брони и отмены", uz: "Bron va bekor qilişning barça şartlari", en: "All booking and cancellation terms" },
} satisfies Record<string, LocalizedString>;
