import { resortImages } from "./images";
import { poolClosure } from "./pool-closure";
import { poolPricing, stayRules } from "./pricing";
import type { LocalizedList, LocalizedString } from "./types";

export type RoomCategory = "glamping" | "cottage" | "yurt" | "pool";

/** A perk covered by the room rate, shown as a chip on the card and room page. */
export type RoomPerk = {
  label: LocalizedString;
  /** Draws the eye — used for the pool, the headline inclusion. */
  highlight?: boolean;
  /** Это бассейн: пока он закрыт (pool-closure.ts), в «включено» его нет. */
  pool?: boolean;
};

/** Heading above the perk chips. Kept here so both render sites share one source. */
export const INCLUDED_LABEL: LocalizedString = {
  ru: "Включено в стоимость",
  uz: "Narxga kiritilgan",
  en: "Included in the rate",
};

export type Room = {
  slug: RoomCategory;
  category: RoomCategory;
  /** false = not built yet → hidden from the catalogue, and no /nomera page */
  available?: boolean;
  image: keyof typeof resortImages;
  gallery: (keyof typeof resortImages)[];
  title: LocalizedString;
  eyebrow: LocalizedString;
  shortDescription: LocalizedString;
  description: LocalizedString;
  priceFrom: LocalizedString;
  capacity: LocalizedString;
  size: LocalizedString;
  amenities: LocalizedList;
  features: LocalizedList;
  /**
   * What the rate covers, as chips. The pool is the point of this: it is sold
   * as a standalone day product AND comes free with every overnight stay, and
   * nothing on the site said so.
   */
  included?: RoomPerk[];
  relatedServices: string[];
};

export const rooms: Room[] = [
  {
    slug: "glamping",
    category: "glamping",
    /**
     * The card shows the cabin from outside. It led with the interior for a
     * while — the A-frame bedroom — which reads well but tells a guest scanning
     * /nomera nothing about what they are booking: the triangle IS the product,
     * and next to a chalet exterior and a pool, a photograph of a bed does not
     * say "cabin in the mountains".
     *
     * aframeLawnBanner specifically. Прежде он был единственным кадром без
     * башенного крана в небе — остальные шесть экстерьеров сняли, пока стройка
     * ещё шла. 25.08.2026 оператор прислал августовскую съёмку, и весь набор
     * A-frame заменён: крана нет ни в одном кадре, газон подстрижен, дорожки
     * доделаны. Выбор карточки больше не продиктован тем, что прячет обрезка.
     *
     * Order matters: gallery[0] spans both columns on /nomera/[slug], so the
     * wide exterior goes first and the rest sit in a clean grid below it. The
     * interior that used to be the card is back in the gallery, where a guest
     * who has already decided to look closer will find it.
     */
    image: "aframeLawnBanner",
    gallery: [
      // This gallery's lead has been argued over four times, so: the A-frame
      // exteriors split into two sets, and neither is ideal.
      //
      // Прежний набор (aframeLawn, -LawnWide, -LawnTall, aframeExterior) был
      // горизонтальным — то, что и нужно gallery[0], — но 896×672 и с краном в
      // небе; ретушь крана (scripts/retouch-crane.js) оператор 05.08.2026
      // забраковал словами «не в качестве». 25.08.2026 все четыре файла
      // заменены кадрами августовской съёмки, поэтому дальнейший спор ниже
      // описывает историю, а не сегодняшнее ограничение. Тогда же и
      // retouch is not the reason: 896px shown at 1280 is soft no matter what
      // is in the sky.
      //
      // The AUGUST set is 1802×2400 and sharp, but every frame of it is
      // portrait — there is no wide A-frame exterior in it at all.
      //
      // The lead was aframeGableSky (the railing close-up under the gable) —
      // the owner removed it from the gallery on 30.09.2026. aframeTerraceRail
      // leads now: the whole A-frame front with its windows and terrace.
      "aframeTerraceRail",
      "aframeRoom",
      "aframeBed",
      "aframeChairsWindow",
      "aframeLounge",
      // aframeBulbs (лампочки под потолком) убран владельцем 14.12.2026 —
      // «убрать отовсюду», по скриншоту галереи.
      "aframeRobes",
      "aframeBathroom",
      "aframeMinibar",
      "aframeTerraceView",
    ],
    title: { ru: "Глэмпинг A-frame", uz: "Glemping A-frame", en: "A-frame Glamping" },
    eyebrow: {
      ru: "A-frame · проживание на природе",
      uz: "A-frame · tabiat qöynida",
      en: "A-frame · nature stay",
    },
    shortDescription: {
      // "Шатры/tents/chodirlar" contradicted the photos: these are solid timber
      // A-frame cabins with tiled floors, AC and an ensuite — not tents.
      ru: "Отдельные домики A-frame с гостиничным комфортом, панорамным окном и быстрым доступом к активностям.",
      uz: "Mehmonxona qulayligiga ega, panoramali derazali va köngiloçar joylarga yaqin alohida A-frame uyçalari.",
      en: "Standalone A-frame cabins with hotel-level comfort, a panoramic window, and quick access to resort activities.",
    },
    description: {
      // Про сбор — в самом описании, а не только строкой в списке ниже: гость
      // читает абзац и переходит к кнопке, а список правил пролистывает.
      // Сумма здесь не называется — она живая и стоит ниже на этой же странице;
      // две цифры в двух местах разошлись бы при первой правке в админке.
      ru: "Глэмпинг создан для гостей, которым важны тишина, воздух и ощущение природы без отказа от удобств. Формат подходит для романтического отдыха, коротких перезагрузок и камерных семейных поездок. Туристский сбор в стоимость проживания не входит и оплачивается отдельно при заселении — за каждую ночь с каждого гостя.",
      uz: "Glemping sokinlik va toza havoni qadrlaydigan, qulaylikdan voz keçmasdan tabiatni his qilişni istagan mehmonlar uçun. U romantik dam oliş, qisqa hordiq va kiçik oilaviy safarlar uçun mos. Turistik yiğim yaşaş narxiga kirmaydi va joylaşiş paytida alohida tölanadi — har bir keça uçun har bir mehmondan.",
      en: "Glamping is designed for guests who want quiet air and a close-to-nature stay without giving up comfort. It fits romantic escapes, short resets, and intimate family trips. The tourist levy is not included in the rate and is paid separately at check-in, per person per night.",
    },
    priceFrom: { ru: "Цена при бронировании", uz: "Bron qilişda narx", en: "Price at booking" },
    // Base 2, max 3 (operator, 2026-08-05). Said "до 3 гостей" before, which is
    // the ceiling and not what the rate covers — a guest reading it planned for
    // three and met a surcharge at the desk. Both numbers, in the chip.
    capacity: { ru: "2 гостя, до 3 с доплатой", uz: "2 mehmon, qöşimça tölov bilan 3 tagaça", en: "2 guests, up to 3 with a surcharge" },
    // Площади — владелец: глэмпинг 32 м² (12.11.2026), шале 91 м² (14.12.2026:
    // «он ж не 41 м» — 41 стояло с 12.11, менеджеры и чертёж оператора — 91).
    // Размер террасы не указываем нигде (12.11.2026): раньше он расходился между страницами.
    size: { ru: "32 м²", uz: "32 m²", en: "32 m²" },
    // No bath anywhere on the property — every unit has a shower. Stated
    // explicitly so nobody books expecting one.
    amenities: {
      ru: ["Двуспальная кровать 180×200", "Собственная терраса", "Санузел с душем", "Кондиционер", "Тёплый пол", "Телевизор", "Wi-Fi", "Бесплатная парковка"],
      uz: ["Ikki kişilik karavot 180×200", "Xususiy terrasa", "Duşli hammom", "Konditsioner", "Issiq pol", "Televizor", "Wi-Fi", "Bepul avtoturargoh"],
      en: ["Double bed 180×200", "Private terrace", "Shower room", "Air conditioning", "Heated floor", "TV", "Wi-Fi", "Free parking"],
    },
    features: {
      ru: ["Стандартно 2 гостя, максимум 3 — третье место за доплату", "1 спальная комната, 32 м²", "Собственный санузел 3,6 м²", "Собственная терраса", "Заезд с 15:00, выезд до 12:00"],
      uz: ["Standart 2 mehmon, maksimum 3 — uçinçi joy qöşimça tölov evaziga", "1 yotoqxona, 32 m²", "Xususiy hammom 3,6 m²", "Xususiy terrasa", "Kiriş 15:00 dan, çiqiş 12:00 gaça"],
      en: ["2 guests as standard, 3 maximum — the third place is charged", "1 bedroom, 32 m²", "Private bathroom 3.6 m²", "Private terrace", "Check-in from 15:00, check-out by 12:00"],
    },
    // Тюбинг: один бесплатный спуск на КАЖДОГО проживающего (оператор, голосом
    // 17.08.2026). Прежние «2 спуска глэмпингу, 4 шале» — то же самое правило,
    // посчитанное за домик: 2 и 4 это ровно базовая вместимость. На гостя
    // честнее: при доплате за дополнительное место не нужно решать заново,
    // положен ли ему спуск.
    included: [
      {
        label: { ru: "Бассейн", uz: "Basseyn", en: "Pool" },
        highlight: true,
        pool: true,
      },
      {
        label: {
          ru: `Завтрак ${stayRules.breakfast}`,
          uz: `Nonuşta ${stayRules.breakfast}`,
          en: `Breakfast ${stayRules.breakfast}`,
        },
        highlight: true,
      },
      {
        label: {
          ru: "Тюбинг: спуск каждому гостю",
          uz: "Tyubing: bir marta uçiş",
          en: "Tubing: a ride for every guest",
        },
        highlight: true,
      },
      { label: { ru: "Собственная терраса", uz: "Xususiy terrasa", en: "Private terrace" } },
      { label: { ru: "Кондиционер", uz: "Konditsioner", en: "Air conditioning" } },
      { label: { ru: "Тёплый пол", uz: "Issiq pol", en: "Heated floor" } },
      { label: { ru: "Телевизор", uz: "Televizor", en: "TV" } },
      { label: { ru: "Санузел с душем", uz: "Duşli hammom", en: "Shower room" } },
      { label: { ru: "Бесплатная парковка", uz: "Bepul avtoturargoh", en: "Free parking" } },
      { label: { ru: "Wi-Fi", uz: "Wi-Fi", en: "Wi-Fi" } },
    ],
    relatedServices: ["restaurant", "picnic-zone", "experience"],
  },
  {
    slug: "cottage",
    category: "cottage",
    // The building, under the ridge it is sold on. The card used to show the
    // lounge, and before that receptionDay + restaurantBuilding — the reception
    // block and the restaurant, not the chalet at all, so anyone booking a Шале
    // was looking at another building entirely.
    image: "chaletPeaks",
    // Exteriors first, then interiors. gallery[0] spans both columns on
    // /nomera/[slug] and the rest fall into a 2-up grid, so the count is kept
    // odd — an even one leaves a half-empty last row.
    //
    // 14.12.2026 владелец по скриншоту галереи: «убрать отовсюду» chaletFront,
    // chaletLawn и chaletRowTall — снаружи остались три кадра.
    gallery: [
      "chaletTerrace",
      "chaletExterior",
      // The 2026-08-04 interior drop. The kitchen-lounge leads the interiors
      // because it is the room the whole page argues for — two bedrooms are a
      // commodity, a 35 m² room with the beams open is not.
      "chaletHallBeams",
      "chaletLounge",
      "chaletDining",
      "chaletBedroomHall",
      "chaletBedroomDouble",
      "chaletBedroomTwinHall",
      "chaletBedroomTwin",
      "chaletRobes",
      "chaletLinenSafe",
      "chaletBathroom",
      "chaletKitchen",
    ],
    title: { ru: "Шале", uz: "Şale", en: "Chalet" },
    eyebrow: {
      ru: "Для семьи и компании",
      uz: "Oila va döstlar uçun",
      en: "For families and groups",
    },
    shortDescription: {
      ru: "Просторное шале с двумя спальнями и кухней-залом — для семейного отдыха, дружеских выходных и длительных заездов.",
      uz: "Ikki yotoqxona va oşxona-zalli keng şale — oilaviy dam oliş, döstlar bilan hafta oxiri va uzoq muddatli turiş uçun.",
      en: "A spacious chalet with two bedrooms and a kitchen-lounge — for family stays, weekends with friends, and longer visits.",
    },
    description: {
      ru: "Шале подходит гостям, которым нужен полноценный приватный формат. Две отдельные спальни: в одной двуспальная кровать, в другой две раздельные. К каждой спальне — свой туалет и душ. Плюс кухня-зал и собственная терраса для вечернего отдыха. Всё, что есть в глэмпинге — кондиционер, тёплый пол, телевизор, Wi-Fi и бесплатная парковка, — есть и здесь. Туристский сбор в стоимость проживания не входит и оплачивается отдельно при заселении — за каждую ночь с каждого гостя.",
      uz: "Şale töliq xususiy formatni istagan mehmonlar uçun. Ikkita alohida yotoqxona: birida ikki kişilik karavot, ikkinçisida ikkita alohida karavot. Har bir yotoqxonaning öz hojatxonasi va duşi bor. Bundan taşqari, oşxona-zal va keçki dam oliş uçun şaxsiy terrasa. Glempingdagi hamma narsa — konditsioner, issiq pol, televizor, Wi-Fi va bepul avtoturargoh — bu yerda ham bor. Turistik yiğim yaşaş narxiga kirmaydi va joylaşiş paytida alohida tölanadi — har bir keça uçun har bir mehmondan.",
      en: "The chalet is for guests who need a fully private format. Two separate bedrooms: a double bed in one, two single beds in the other, each bedroom with its own toilet and shower. Plus a kitchen-lounge and a private terrace for the evenings. Everything the glamping cabin has — air conditioning, heated floors, a TV, Wi-Fi and free parking — is here too. The tourist levy is not included in the rate and is paid separately at check-in, per person per night.",
    },
    priceFrom: { ru: "Цена при бронировании", uz: "Bron qilişda narx", en: "Price at booking" },
    // Base 4, max 6 (operator, 2026-08-05). The max was confirmed as 6 on
    // 2026-08-02; Booking.com and Exely still hold 5 for this unit and have to
    // be raised there too, or the channels reject the sixth guest the site just
    // accepted. What is new is the base: the rate covers four, and guests five
    // and six are surcharged.
    capacity: { ru: "4 гостя, до 6 с доплатой", uz: "4 mehmon, qöşimça tölov bilan 6 tagaça", en: "4 guests, up to 6 with a surcharge" },
    size: { ru: "91 м²", uz: "91 m²", en: "91 m²" },
    amenities: {
      // Two ensuites, both with a shower — there is no bath anywhere on the
      // property, in any unit.
      ru: ["Туалет и душ в каждой спальне", "Собственная терраса", "Кондиционер", "Тёплый пол", "Телевизор", "Wi-Fi", "Бесплатная парковка", "Холодильник", "Электрическая плита", "Микроволновка", "Полный кухонный набор", "Минибар"],
      uz: ["Har bir yotoqxonada hojatxona va duş", "Xususiy terrasa", "Konditsioner", "Issiq pol", "Televizor", "Wi-Fi", "Bepul avtoturargoh", "Sovutgiç", "Elektr plita", "Mikrotölqinli peç", "Töliq oşxona töplami", "Minibar"],
      en: ["Toilet and shower in each bedroom", "Private terrace", "Air conditioning", "Heated floor", "TV", "Wi-Fi", "Free parking", "Fridge", "Electric stove", "Microwave", "Full kitchen set", "Minibar"],
    },
    features: {
      ru: ["Стандартно 4 гостя, максимум 6 — места сверх стандарта за доплату", "Спальня 1: двуспальная кровать 180×200", "Спальня 2: две односпальные 90×200", "Кухня-зал с диваном", "Отдельный санузел в каждой спальне", "Заезд с 15:00, выезд до 12:00"],
      uz: ["Standart 4 mehmon, maksimum 6 — standartdan ortiq joylar qöşimça tölov evaziga", "Yotoqxona 1: ikki kişilik karavot 180×200", "Yotoqxona 2: ikkita bir kişilik karavot 90×200", "Divanli oşxona-zal", "Har bir yotoqxonada alohida hammom", "Kiriş 15:00 dan, çiqiş 12:00 gaça"],
      en: ["4 guests as standard, 6 maximum — places beyond the standard are charged", "Bedroom 1: double bed 180×200", "Bedroom 2: two single beds 90×200", "Kitchen-lounge with a sofa", "Ensuite bathroom in each bedroom", "Check-in from 15:00, check-out by 12:00"],
    },
    included: [
      {
        label: { ru: "Бассейн", uz: "Basseyn", en: "Pool" },
        highlight: true,
        pool: true,
      },
      {
        label: {
          ru: `Завтрак ${stayRules.breakfast}`,
          uz: `Nonuşta ${stayRules.breakfast}`,
          en: `Breakfast ${stayRules.breakfast}`,
        },
        highlight: true,
      },
      {
        label: {
          ru: "Тюбинг: спуск каждому гостю",
          uz: "Tyubing: bir marta uçiş",
          en: "Tubing: a ride for every guest",
        },
        highlight: true,
      },
      { label: { ru: "Тёплый пол", uz: "Issiq pol", en: "Heated floor" } },
      { label: { ru: "Полная кухня", uz: "Töliq oşxona", en: "Full kitchen" } },
      { label: { ru: "Собственная терраса", uz: "Xususiy terrasa", en: "Private terrace" } },
      { label: { ru: "Санузел в каждой спальне", uz: "Har bir yotoqxonada hammom", en: "Ensuite in every bedroom" } },
      { label: { ru: "Парковка у домика", uz: "Uyça yonida avtoturargoh", en: "Parking by the cabin" } },
      { label: { ru: "Wi-Fi", uz: "Wi-Fi", en: "Wi-Fi" } },
    ],
    // Was ["kids-playground", "outdoor-cooking", "mini-football"]. Two of those
    // slugs do not exist in services.ts — they were left over from the resort
    // pitch — so the chalet page rendered one related service where it lays out
    // three, and one of the two ghosts was the mini-football pitch that is not
    // built. These three are real, and they are what a chalet guest uses.
    relatedServices: ["restaurant", "outdoor-cooking", "experience"],
  },
  {
    /**
     * Юрта — добавлена 07.12.2026 по тексту владельца (карточка «Юрта · отдых
     * на природе»). До этого её не упоминали нигде (владелец, 01.12.2026: «юрту
     * не упоминать» — фото не было). В Exely она тип 5085311.
     *
     * Площадь — 27,8 м² из текста владельца; в кабинете Exely стоит 28 м², это
     * то же самое число, округлённое. Вместимость — как у глэмпинга: тариф на
     * двоих, третье место за доплату (в Exely максимум 3).
     *
     * Бассейна в «включено» нет: владелец прислал список без него. Когда бассейн
     * откроется (pool-closure.ts), спросить, входит ли он для юрты, — у
     * глэмпинга и шале он входит.
     */
    slug: "yurt",
    category: "yurt",
    // Фото владельца 10.12.2026 — только интерьер и вид с террасы, снимка
    // снаружи нет. Карточка — кровать под куполом: купол и жерди говорят
    // «юрта» так же, как треугольник говорит «A-frame».
    image: "yurtBedCrown",
    // gallery[0] на /nomera/yurt во всю ширину, остальные — сеткой по два:
    // ведущий + чётное число кадров, чтобы в конце не висела одна клетка.
    gallery: [
      "yurtBedTerraceDoor",
      "yurtBedCurtains",
      "yurtBedTv",
      "yurtArmchairsTv",
      "yurtSofaLattice",
      "yurtMinibar",
      "yurtSinkMirror",
      "yurtShower",
      "yurtTerraceView",
    ],
    title: { ru: "Юрта", uz: "Yurta", en: "Yurt" },
    eyebrow: {
      ru: "Юрта · отдых на природе",
      uz: "Yurta · tabiat qöynida dam oliş",
      en: "Yurt · a stay in nature",
    },
    shortDescription: {
      ru: "Современный комфорт в традиционной юрте: собственная терраса, вид на горы и прямой вид на закат.",
      uz: "An'anaviy yurtada zamonaviy qulaylik: xususiy terrasa, toğ manzarasi va quyoş botişiga töğridan-töğri qaraş.",
      en: "Modern comfort in a traditional yurt: a private terrace, mountain views and a clear view of the sunset.",
    },
    description: {
      // Сбор — как в оферте ред. № 4 (п. 5.1.5): только иностранцы. У глэмпинга
      // и шале в описании ещё «с каждого гостя» — это старая формулировка.
      ru: "Современный комфорт в традиционной юрте. Отдельная юрта с собственной террасой, видом на горы и прямым видом на закат. Рядом места для отдыха на открытом воздухе. Туристский сбор платят только иностранные гости — при заселении, отдельно от стоимости проживания.",
      uz: "An'anaviy yurtada zamonaviy qulaylik. Xususiy terrasali, toğ manzarali va quyoş botişi töğridan-töğri körinadigan alohida yurta. Yaqinida oçiq havoda dam oliş uçun joylar bor. Turistik yiğimni faqat çet ellik mehmonlar tölaydi — joylaşiş paytida, yaşaş narxidan alohida.",
      en: "Modern comfort in a traditional yurt. A standalone yurt with its own terrace, mountain views and a clear view of the sunset. Outdoor seating areas are right nearby. The tourist levy applies to foreign guests only and is paid at check-in, separately from the room rate.",
    },
    priceFrom: { ru: "Цена при бронировании", uz: "Bron qilişda narx", en: "Price at booking" },
    capacity: { ru: "2 гостя, до 3 с доплатой", uz: "2 mehmon, qöşimça tölov bilan 3 tagaça", en: "2 guests, up to 3 with a surcharge" },
    size: { ru: "27,8 м²", uz: "27,8 m²", en: "27.8 m²" },
    // «В номере» из текста владельца, в его порядке: карточка показывает
    // первые четыре строки.
    amenities: {
      ru: ["Двуспальная кровать 180×200", "Зона отдыха с диваном", "Большая душевая комната", "Тёплый пол", "Кондиционер", "Телевизор", "Мини-бар", "Частная терраса с видом на горы и закат"],
      uz: ["Ikki kişilik karavot 180×200", "Divanli dam oliş zonasi", "Katta duş xonasi", "Issiq pol", "Konditsioner", "Televizor", "Mini-bar", "Toğ va quyoş botişi manzarali xususiy terrasa"],
      en: ["Double bed 180×200", "Lounge area with a sofa", "Large shower room", "Heated floor", "Air conditioning", "TV", "Minibar", "Private terrace with mountain and sunset views"],
    },
    features: {
      ru: ["Стандартно 2 гостя, максимум 3 — третье место за доплату", "Юрта 27,8 м²", "Частная терраса с видом на горы и закат", "Рядом места для отдыха на открытом воздухе", "Заезд с 15:00, выезд до 12:00"],
      uz: ["Standart 2 mehmon, maksimum 3 — uçinçi örin qöşimça tölov evaziga", "Yurta 27,8 m²", "Toğ va quyoş botişi manzarali xususiy terrasa", "Yaqinida oçiq havoda dam oliş joylari", "Kiriş 15:00 dan, çiqiş 12:00 gaça"],
      en: ["2 guests as standard, 3 maximum — the third place is charged", "Yurt 27.8 m²", "Private terrace facing the mountains and the sunset", "Outdoor seating areas nearby", "Check-in from 15:00, check-out by 12:00"],
    },
    // «Входит в тариф» — список владельца, слово в слово.
    included: [
      {
        label: {
          ru: `Завтрак ${stayRules.breakfast}`,
          uz: `Nonuşta ${stayRules.breakfast}`,
          en: `Breakfast ${stayRules.breakfast}`,
        },
        highlight: true,
      },
      {
        label: {
          ru: "Тюбинг: спуск каждому гостю",
          uz: "Tyubing: bir marta uçiş",
          en: "Tubing: a ride for every guest",
        },
        highlight: true,
      },
      { label: { ru: "Частная терраса", uz: "Xususiy terrasa", en: "Private terrace" } },
      { label: { ru: "Кондиционер", uz: "Konditsioner", en: "Air conditioning" } },
      { label: { ru: "Тёплый пол", uz: "Issiq pol", en: "Heated floor" } },
      { label: { ru: "Телевизор", uz: "Televizor", en: "TV" } },
      { label: { ru: "Душевая комната", uz: "Duş xonasi", en: "Shower room" } },
      { label: { ru: "Бесплатная парковка", uz: "Bepul avtoturargoh", en: "Free parking" } },
      { label: { ru: "Wi-Fi", uz: "Wi-Fi", en: "Wi-Fi" } },
    ],
    relatedServices: ["restaurant", "picnic-zone", "experience"],
  },
  {
    slug: "pool",
    category: "pool",
    // Photographs of this pool, taken in August 2026. Until then every frame
    // here was a rendering — the page sold a day pass with a drawing.
    //
    // The card was poolPanorama, which is also the hero's first slide — and on
    // a phone the hero no longer rotates, so that frame is simply the top of
    // the page. Seeing it again a screen and a half later was the clearest of
    // the repeats the operator flagged. The loungers say "pool" just as fast.
    image: "poolLoungers",
    gallery: ["poolPanorama", "poolCabanasValley", "poolLogoTall"],
    title: { ru: "Бассейн", uz: "Basseyn", en: "Pool" },
    eyebrow: {
      ru: "Летний отдых у воды",
      uz: "Suv böyida yozgi hordiq",
      en: "Summer by the water",
    },
    shortDescription: {
      ru: "Открытый бассейн с видом на горы — бронируется отдельно, без ночёвки.",
      uz: "Toğ manzarali oçiq basseyn — alohida, tunamasdan bron qilinadi.",
      en: "An outdoor pool with mountain views — bookable separately, no overnight stay needed.",
    },
    description: {
      // The bands here used to read Пн–Пт / Сб–Вс, which put Friday on the
      // cheap tariff — the poster and the booking form both charge Friday at
      // the weekend rate, so the page was quoting a price the form would not
      // honour.
      ru: "Гостям глэмпинга и шале бассейн включён в стоимость проживания — отдельно бронировать не нужно. Приехать только на бассейн, без ночёвки, тоже можно, гостей без ограничения. Тариф с человека зависит от дня недели, дети 5–15 лет вдвое дешевле, до 5 лет бесплатно — суммы в форме заявки ниже. Оставьте заявку ниже — администратор перезвонит и подтвердит время. Рядом кухня и зона мангала.",
      uz: "Glemping va şale mehmonlari uçun basseyn yaşaş narxiga kiritilgan — alohida bron qiliş şart emas. Faqat basseynga, tunamasdan keliş ham mumkin, mehmonlar soni çeklanmagan. Kişi boşiga tarif hafta kuniga boğliq, 5–15 yoşli bolalar ikki baravar arzon, 5 yoşgaça bepul — summalar quyidagi ariza şaklida. Quyida ariza qoldiring — administrator qönğiroq qilib, vaqtni tasdiqlaydi. Yaqinida oşxona va mangal zonasi.",
      en: "For glamping and chalet guests the pool is included in the room rate — no separate booking needed. Coming just for the pool, without an overnight stay, also works, with no cap on group size. The per-person rate depends on the day of the week, children 5–15 are half price and under-fives are free — the figures are in the request form below. Send a request below and our administrator will call back to confirm the time. The kitchen and BBQ area are nearby.",
    },
    // Fixed tariff now — the engine no longer prices this one.
    // Число не дублируется здесь: страница бассейна печатает чип из живого
    // тарифа (poolPriceChip), а этот текст — запасной вариант, если тариф
    // почему-то не прочитался. Цифра в двух местах разошлась бы при первой же
    // правке в админке.
    priceFrom: { ru: "тариф с человека", uz: "kişi boşiga tarif", en: "per-person rate" },
    capacity: { ru: "без ограничения по гостям", uz: "mehmonlar soni çeklanmagan", en: "any group size" },
    size: { ru: "Открытый бассейн 680 м²", uz: "680 m² oçiq basseyn", en: "680 m² outdoor pool" },
    amenities: {
      ru: ["Открытый бассейн 680 м²", "Детский бассейн", "Пул-бар с посадочными местами", "Бунгало Standard и Family у воды", "Панорама гор"],
      uz: ["680 m² oçiq basseyn", "Bolalar basseyni", "Ötiriş joylari bölgan bar", "Suv böyida Standard va Family bungalolar", "Toğ panoramasi"],
      en: ["680 m² outdoor pool", "Children's pool", "Pool bar with seating", "Standard and Family bungalows by the water", "Mountain panorama"],
    },
    features: {
      // 8 small bungalows seat up to 4, 4 large seat up to 10 — see poolFacts.
      // The VIP/DJ deck above the bar is NOT built yet and is deliberately
      // absent from this list: a guest paying for a day pass on the strength of
      // it would arrive to scaffolding.
      ru: ["Включён в проживание в шале и глэмпинге", "Или бронь на день, гостей без лимита", "8 бунгало Standard до 4 человек и 4 бунгало Family до 10", `Посетителям ${poolPricing.hours}, проживающим с ${poolPricing.hoursForStayingGuests}`, "Место подтверждает администратор — без заявки свободное не гарантировано", "В купальнике — только у бассейна; по территории в одежде и обуви"],
      uz: ["Şale va glempingda yaşaş narxiga kiritilgan", "Yoki bir kunlik bron, mehmonlar soni çeklanmagan", "4 kişilik 8 ta Standard va 10 kişilik 4 ta Family bungalo", `Taşrif buyuruvçilarga ${poolPricing.hours}, yaşovçilarga ${poolPricing.hoursForStayingGuests}`, "Joyni administrator tasdiqlaydi — arizasiz böş joy kafolatlanmaydi", "Çömiliş kiyimi — faqat basseyn yonida; hudud böylab kiyim va oyoq kiyimda"],
      en: ["Included with chalet and glamping stays", "Or a day booking, any group size", "8 Standard bungalows for up to 4 and 4 Family ones for up to 10", `${poolPricing.hours} for visitors, ${poolPricing.hoursForStayingGuests} for staying guests`, "The administrator confirms your place — without a request a free one is not guaranteed", "Swimwear by the pool only; clothes and footwear elsewhere on site"],
    },
    relatedServices: ["outdoor-cooking", "restaurant", "picnic-zone"],
  },
];

/**
 * Exely Suite room-type ids per stay option — used on every booking link
 * (/bron?room-type=<id>) so the engine opens straight on the chosen item.
 * Full list is in the Exely package's links_room.html.
 */
export const EXELY_ROOM_TYPE: Record<string, string> = {
  // The day-visit / topchan type (5075762) is deliberately not listed: day
  // visits are closed, so nothing on the site should be able to open the engine
  // on it. NOTE: the tariff itself still exists inside Exely — it has to be
  // switched off in the Exely extranet, which can't be done from here.
  // The pool is deliberately absent. It is no longer sold through the booking
  // engine: it has a fixed weekday/weekend tariff and is handled as a request
  // form on /nomera/pool that reaches the operator through @chimgandarbaza_bot.
  // Anything linking the pool to /bron would drop the guest into an engine that
  // no longer offers it.
  glamping: "5075760",
  cottage: "5075761",
  // Юрта — тип «Юрта» / «The Yurt» в кабинете Exely (проверено по
  // hotel_info 07.12.2026: 28 м², максимум 3).
  yurt: "5085311",
};

export const roomCategories = [
  {
    id: "all",
    label: { ru: "Все", uz: "Barçasi", en: "All" },
  },
  {
    id: "glamping",
    label: { ru: "Глэмпинг", uz: "Glemping", en: "Glamping" },
  },
  {
    id: "cottage",
    label: { ru: "Шале", uz: "Şale", en: "Chalet" },
  },
  {
    id: "yurt",
    label: { ru: "Юрта", uz: "Yurta", en: "Yurt" },
  },
  {
    id: "pool",
    label: { ru: "Бассейн", uz: "Basseyn", en: "Pool" },
  },
] as const;

/**
 * «Включено в стоимость» для показа гостю. Бассейн закрыт с 27.08.2026, а
 * плашка «Бассейн» золотом всё ещё обещала его в каждом домике (оператор
 * заметил на скриншоте 30.09.2026). Вернётся сама вместе с флагом closed.
 */
export function includedPerks(room: { included?: RoomPerk[] }): RoomPerk[] {
  return (room.included ?? []).filter((perk) => !(perk.pool && poolClosure.closed));
}
