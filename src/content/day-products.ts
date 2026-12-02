import type { resortImages } from "./images";
import type { LocalizedList, LocalizedString } from "./types";
import { tubing100cmPolicySections } from "./tubing-100cm-rules";
import { topchanPricing, tubingPricing } from "./pricing";
import { poolClosure } from "./pool-closure";

/** Same key type the room catalogue uses, so a typo fails the build. */
export type ImageKey = keyof typeof resortImages;

/**
 * A video for the archive under a request form.
 *
 * `url` must be an embed URL on an external host (YouTube, Vimeo, Mux). Video
 * files are far too heavy to live in the repository, and Vercel would serve
 * them uncached from the function edge.
 */
export type VideoAsset = {
  url: string;
  title: LocalizedString;
};

export type DayProduct = {
  slug: "topchan" | "tubing";
  /** Key into content/images.ts for the page hero. */
  image: ImageKey;
  /** Keys into content/images.ts for the archive under the form. */
  gallery: ImageKey[];
  videos: VideoAsset[];
  title: LocalizedString;
  eyebrow: LocalizedString;
  lead: LocalizedString;
  description: LocalizedString;
  highlights: LocalizedList;
  /**
   * Sub-sections under the description, in the operator's own grouping.
   *
   * The topchan copy arrived as a leaflet with its own headings ("Что есть на
   * локации", "Для кого подходит"). Flattening that into one paragraph would
   * lose the structure a guest scans for, so the headings are kept as data.
   */
  sections?: { title: LocalizedString; body: LocalizedString }[];
};

export const dayProducts: DayProduct[] = [
  {
    slug: "topchan",
    // The property's own topchans, shot against the ridge. A sixth frame here
    // was `tapchanAerial`, a render of the topchan zone; it went with the rest
    // of the CGI set.
    image: "galTopchanPeaks",
    gallery: [
      "galTopchanPeaks",
      "galTopchanRow",
      "galTopchanInside",
      "galTopchanSwing",
      "galTopchanRidge",
    ],
    videos: [],
    title: { ru: "Топчан", uz: "Topchan", en: "Topchan" },
    // «Пикник-зона» стоит первым словом на экране: гости путали топчан с
    // бунгало у бассейна — обе услуги про «крытое место на день», и без места
    // проведения различить их неоткуда.
    eyebrow: {
      ru: "Пикник-зона · отдых на день, без ночёвки",
      uz: "Piknik zonasi · bir kunlik dam olish, tunamasdan",
      en: "Picnic zone · a day out, no overnight stay",
    },
    lead: {
      ru: "Свой топчан с курпачами на весь день — с видом на Чимганский хребет, мангалом рядом и кухней в двух шагах.",
      uz: "Kun bo'yi kurpachali o'z topchaningiz — Chimyon tizmasi manzarasi, yonida mangal va ikki qadamda oshxona.",
      en: "Your own topchan with kurpacha cushions for the whole day — facing the Chimgan ridge, a grill beside it and the kitchen two steps away.",
    },
    /**
     * The operator's own leaflet copy, supplied 2026-08-02 in Russian and
     * Uzbek; the English is a translation of the same text. Its own headings
     * are kept below in `sections` rather than merged into this paragraph.
     */
    description: {
      ru: `CHIMGAN DARBAZA — это место для комфортного отдыха в горах на высоте 1700 м. Топчан принимает гостей ежедневно ${topchanPricing.hours}. Топчан — традиционная деревянная платформа с курпачами: один рассчитан до 8 гостей и оплачивается целиком, а не с человека. Если вас больше, администратор соберёт рядом несколько.${poolClosure.closed ? "" : " К топчану можно добавить доступ в бассейн."}`,
      uz: `CHIMGAN DARBAZA — tog'larda, 1700 metr balandlikdagi qulay dam olish maskani. Topchan mehmonlarni har kuni ${topchanPricing.hours} qabul qiladi. Topchan — kurpachali an'anaviy yog'och maydoncha: bittasi 8 kishigacha mo'ljallangan va kishi boshiga emas, butun topchan uchun to'lanadi. Agar ko'proq bo'lsangiz, administrator yonma-yon bir nechta topchan ajratib beradi.${poolClosure.closed ? "" : " Topchan ijarasiga basseyn chiptasini ham qo'shish mumkin."}`,
      en: `CHIMGAN DARBAZA is a place for a comfortable day in the mountains at 1,700 m, open daily ${topchanPricing.hours}. A topchan is a traditional raised wooden platform spread with kurpacha cushions: one seats up to 8 guests and is charged as a whole rather than per person. For a larger group the administrator puts several side by side.${poolClosure.closed ? "" : " Pool access can be added to a topchan booking."}`,
    },
    highlights: {
      ru: [
        "До 8 гостей на один топчан",
        `Работает ежедневно ${topchanPricing.hours}`,
        "Мангал и казан в аренду, дрова и уголь на месте",
        "Свои продукты и свой мангал привозить можно",
        "Топчан закрепляется после подтверждения администратора — приехавшим без заявки свободный топчан не гарантирован",
      ],
      uz: [
        "Bitta topchanga 8 kishigacha",
        `Har kuni ${topchanPricing.hours}`,
        "Mangal va qozon ijaraga, o'tin va ko'mir joyida",
        "O'z mahsulotlaringiz va mangalingizni olib kelish mumkin",
        "Topchan administrator tasdiqlagach biriktiriladi — arizasiz kelganlarga bo'sh topchan kafolatlanmaydi",
      ],
      en: [
        "Up to 8 guests per topchan",
        `Open daily ${topchanPricing.hours}`,
        "Mangal and kazan to rent, firewood and charcoal on site",
        "You may bring your own food and your own grill",
        "A topchan is held once the administrator confirms — arrive without a request and a free one is not guaranteed",
      ],
    },
    sections: [
      {
        title: { ru: "Что есть на локации", uz: "Maskanda nimalar bor", en: "What's on site" },
        body: {
          ru: "Здесь можно заказать готовые блюда по меню и некоторые позиции по предзаказу. Для самостоятельного отдыха доступны аренда казана и мангала, а также продажа дров и угля. На территории также есть глэмпинг и шале для комфортного ночлега в горах.",
          uz: "Bu yerda menyudagi tayyor taomlarni, ayrim taomlarni esa oldindan buyurtma qilish mumkin. Mustaqil ovqat tayyorlash uchun qozon va mangal ijarasi mavjud, shuningdek o'tin va ko'mir ham sotiladi. Hududda tog'larda qulay tunash uchun glemping va shale ham bor.",
          en: "You can order ready dishes from the menu, and some items by pre-order. For cooking your own, a kazan and a mangal are available to rent, and firewood and charcoal are sold on site. The grounds also have glamping cabins and chalets for a comfortable night in the mountains.",
        },
      },
      {
        title: { ru: "Для кого подходит", uz: "Kimlar uchun mos", en: "Who it suits" },
        body: {
          ru: "Локация подходит для семейного отдыха, дружеских встреч и корпоративных выездов. Разрешено привозить свои продукты и свой мангал, если соблюдаются нормы безопасности.",
          uz: "Maskan oilalar, do'stlar davrasi va korporativ tadbirlar uchun mos. Xavfsizlik qoidalariga amal qilgan holda o'z mahsulotlaringiz va o'z mangalingizni olib kelish mumkin.",
          en: "The location suits family days out, gatherings with friends and corporate outings. You are welcome to bring your own food and your own grill, provided safety rules are observed.",
        },
      },
    ],
  },
  {
    slug: "tubing",
    /**
     * Съёмка горки от 10 августа 2026 года.
     *
     * До неё фотографий трассы не существовало: здесь стоял `chimganMountains`
     * и виды окрестностей, а текст обещал ровно то, что было на тех кадрах.
     * Ещё раньше был ключ `tubing`, который вёл на ночной рендер генплана — он
     * ушёл вместе со всем набором визуализаций.
     *
     * Первым кадром — тюбинг на старте: гость видит, что именно он получит и
     * куда поедет, а не общий план склона.
     */
    image: "tubingTubeStart",
    gallery: [
      /* Вечерние кадры идут первыми: подсветка — то, чего гость не ожидает
         от горки и чего нет ни у кого рядом. Дневные остаются ниже, они
         объясняют саму трассу. */
      "tubingDuskTrack",
      "tubingDuskRider",
      "tubingDuskFamily",
      "tubingDuskRun",
      "tubingDuskSlope",
      "tubingDuskCurve",
      "tubingDuskValley",
      "tubingDuskMoon",
      "tubingDuskResort",
      "tubingTwoLanes",
      "tubingTwoLanesValley",
      "tubingTrackTop",
      "tubingTubeMats",
      "tubingTrackPattern",
      "tubingTubesTrack",
      "tubingTubesCanopy",
      "tubingTubesStacked",
    ],
    videos: [],
    title: { ru: "Тюбинг-горка", uz: "Tyubing tepaligi", en: "Tubing hill" },
    eyebrow: {
      ru: "Круглый год",
      uz: "Yil davomida",
      en: "All year round",
    },
    lead: {
      ru: "Всесезонная трасса 160 метров с автоматическим подъёмом — работает круглый год, не только по снегу.",
      uz: "Avtomatik ko'targichli 160 metrlik, barcha fasllarga mo'ljallangan trassa — faqat qorda emas, yil davomida ishlaydi.",
      en: "A 160-metre all-season track with a powered lift — open year-round, not just on snow.",
    },
    description: {
      ru: `Трасса длиной 160 метров и шириной 6 метров, всесезонная — кататься можно круглый год. Подъём автоматический: наверх тюбинг поднимает обратной тягой, идти пешком в горку не нужно. Вечером трасса подсвечена по всей длине — кататься можно до самого закрытия. Спуск — парами: каждый на своём тюбинге, тюбинги пары сцепляет оператор; внизу предусмотрена безопасная остановка. Все правила безопасности учтены в конструкции трассы. Горка работает ${tubingPricing.hours}: после 20:00 катание запрещено. Спуск — только в присутствии инструктора и по его разрешению. Тюбинг берётся пакетами: 2 или 4 спуска, цена одинаковая в будни и в выходные. Вход на территорию бесплатный; для гостей тюбинга отдельно оплачивается парковочное место — за автомобиль.`,
      uz: `Trassa uzunligi 160 metr, kengligi 6 metr, u barcha fasllarga mo'ljallangan — yil davomida uchish mumkin. Ko'tarilish avtomatik: tyubingni yuqoriga tros tortib chiqaradi, tepalikka piyoda chiqish shart emas. Kechqurun trassa butun uzunligi bo'ylab yoritiladi — yopilishgacha uchish mumkin. Juft bo'lib uchiladi: har kim o'z tyubingida, juftning tyubinglarini operator ulaydi; pastda xavfsiz to'xtash joyi bor. Barcha xavfsizlik qoidalari trassa konstruksiyasida hisobga olingan. Tepalik ${tubingPricing.hours} ishlaydi: soat 20:00 dan keyin uchish taqiqlanadi. Tushish — faqat instruktor ishtirokida va uning ruxsati bilan. Tyubing paketlar bilan olinadi: 2 yoki 4 marta uchish, narx ish kunlari va dam olish kunlarida bir xil. Hududga kirish bepul; tyubing mehmonlari uchun avtoturargoh joyi alohida — avtomobil uchun to'lanadi.`,
      en: `The track is 160 metres long and 6 metres wide, and runs all year — not only in snow. The lift is powered: the tube is pulled back to the top, so nobody walks up. In the evening the track is lit end to end, so runs continue until closing. Rides go in pairs — each rider on their own tube, linked by the operator — and there is a controlled stop at the bottom. Safety requirements are built into the track itself. The hill runs ${tubingPricing.hours}; riding after 20:00 is not allowed. Descents happen only with the instructor present and on their signal. Tubing is sold in packages of 2 or 4 rides, at the same price on weekdays and weekends. Entry to the grounds is free; tubing visitors pay separately for a parking space, per car.`,
    },
    highlights: {
      ru: [
        "Всесезонная трасса: 160 м длиной, 6 м шириной",
        "Тюбинг диаметром 100 см, максимальная нагрузка — строго до 95 кг",
        "Ребёнок — с 5 лет и от 110 см, в паре со взрослым",
        "Автоматический подъём — пешком наверх идти не нужно",
        "Спуск парами: каждый на своём тюбинге, сцепку ставит оператор",
        "Безопасная остановка внизу",
        `Работает ${tubingPricing.hours}, спуск только с инструктором`,
        "Пакеты: 2 или 4 спуска, одна цена всю неделю",
        "Ватрушка выдаётся на месте",
      ],
      uz: [
        "Har faslda ishlaydigan trassa: 160 m uzunlik, 6 m kenglik",
        "Tyubing diametri 100 sm, maksimal yuklama — qat'iy 95 kg gacha",
        "Bolalar — 5 yoshdan va bo'yi 110 sm dan, katta yoshli bilan juft bo'lib",
        "Avtomatik ko'targich — piyoda chiqish shart emas",
        "Juft bo'lib uchiladi: har kim o'z tyubingida, ularni operator ulaydi",
        "Pastda xavfsiz to'xtash joyi",
        `${tubingPricing.hours} ishlaydi, uchish faqat instruktor bilan`,
        "Paketlar: 2 yoki 4 marta uchish, butun hafta bir xil narx",
        "Tyubing joyida beriladi",
      ],
      en: [
        "All-season track: 160 m long, 6 m wide",
        "100 cm tube, maximum load strictly limited to 95 kg",
        "A child rides from age 5 and 110 cm, paired with an adult",
        "Powered lift — nobody walks back up",
        "Rides in pairs: one tube each, linked by the operator",
        "Controlled stop at the bottom",
        `Open ${tubingPricing.hours}, descents with an instructor only`,
        "Packages of 2 or 4 rides, one price all week",
        "Tubes provided on site",
      ],
    },
    sections: tubing100cmPolicySections.map((section) => ({
      title: section.title,
      body: {
        ru: section.items.ru.join(" "),
        uz: section.items.uz.join(" "),
        en: section.items.en.join(" "),
      },
    })),
  },
];

export function getDayProduct(slug: string): DayProduct | undefined {
  return dayProducts.find((p) => p.slug === slug);
}
