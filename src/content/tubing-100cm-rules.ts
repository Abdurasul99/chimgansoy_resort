import type { LocalizedList, LocalizedString } from "./types";

export type TubingSafetySection = {
  title: LocalizedString;
  items: LocalizedList;
};

/**
 * Правила спуска — по Публичной оферте, редакция № 3 от 02.12.2026
 * (приложение № 1, раздел 6).
 *
 * Ред. № 3 сменила саму схему катания: спуск ТОЛЬКО ПАРАМИ — два человека,
 * каждый на своём тюбинге, тюбинги пары сцепляет и расцепляет оператор.
 * Одиночный спуск не проводится (одиночный тюбинг сильно заносит), двое на
 * одном тюбинге — запрещено, как и раньше. Ребёнок — с 5 лет и от 110 см и
 * только в паре со взрослым сопровождающим; два ребёнка парой не катаются.
 *
 * До 03.12.2026 здесь стояли правила от 18.08.2026 для одиночного спуска. Один
 * источник данных служит странице услуги, форме заявки и юридической странице
 * правил горки, чтобы три экрана не расходились.
 */
export const tubing100cmRulesVersion = {
  revision: "4",
  amendmentDate: "03.12.2026",
} as const;

export const tubing100cmSummaryTitle: LocalizedString = {
  ru: "Важно перед заявкой",
  uz: "Ariza yuborishdan oldin muhim",
  en: "Important before requesting",
};

export const tubing100cmFormSummary: LocalizedList = {
  ru: [
    "Тюбинг — 100 см; на каждом тюбинге один человек весом строго до 95 кг.",
    "Спуск только парами: два человека на отдельных тюбингах, которые сцепляет оператор. Если вы один, оператор может с вашего согласия поставить вас в пару с другим взрослым; нет пары — спуск откладывается.",
    "Ребёнок — с 5 лет и ростом от 110 см, только в паре со взрослым сопровождающим и если сам надёжно сидит и держится за ручки. Двое детей парой не катаются.",
  ],
  uz: [
    "Tyubing — 100 sm; har bir tyubingda vazni qat'iy 95 kg gacha bo'lgan bir kishi uchadi.",
    "Faqat juft bo'lib uchiladi: ikki kishi alohida tyubinglarda, ularni operator bir-biriga ulaydi. Yolg'iz bo'lsangiz, operator roziligingiz bilan sizni boshqa katta yoshli mehmon bilan juftlashi mumkin; juft bo'lmasa, uchish keyinga qoldiriladi.",
    "Bola — 5 yoshdan va bo'yi 110 sm dan, faqat katta yoshli kuzatuvchi bilan juft bo'lib va o'zi ishonchli o'tirib, tutqichlarni mahkam ushlay olsa. Ikki bola juft bo'lib uchmaydi.",
  ],
  en: [
    "Tube diameter 100 cm; one person per tube, strictly up to 95 kg each.",
    "Rides are in pairs only: two people on separate tubes linked by the operator. If you came alone, the operator may pair you with another adult with your consent; with no partner, the ride waits.",
    "Children from age 5 and 110 cm, only paired with an accompanying adult and only if they sit securely and hold the handles. Two children cannot ride as a pair.",
  ],
};

export const tubing100cmPolicySections: TubingSafetySection[] = [
  {
    title: {
      ru: "Технические ограничения инвентаря",
      uz: "Inventarning texnik cheklovlari",
      en: "Equipment limits",
    },
    items: {
      ru: [
        "Диаметр тюбинга: 100 см.",
        "Максимальная нагрузка: строго до 95 кг на один тюбинг. На каждом тюбинге спускается один человек, поэтому 95 кг — это вес самого катающегося.",
      ],
      uz: [
        "Tyubing diametri: 100 sm.",
        "Maksimal yuklama: bitta tyubing uchun qat'iy 95 kg gacha. Har bir tyubingda bir kishi uchadi, shuning uchun 95 kg — uchayotgan odamning o'z vazni.",
      ],
      en: [
        "Tube diameter: 100 cm.",
        "Maximum load: strictly up to 95 kg per tube. Each tube carries one person, so 95 kg is that rider's own weight.",
      ],
    },
  },
  {
    title: {
      ru: "Спуск — только парами",
      uz: "Uchish — faqat juft bo'lib",
      en: "Riding in pairs only",
    },
    items: {
      ru: [
        "Спуск осуществляется исключительно парами: пара — это два человека, каждый на своём отдельном тюбинге. Тюбинги пары соединяются сцепкой, которую устанавливает и снимает оператор.",
        "Одиночный спуск не проводится: одиночный тюбинг сильно заносит на трассе, и растёт риск опрокидывания. Размещение двух человек на одном тюбинге запрещено.",
        "Если вы пришли без напарника, оператор может с согласия обоих соединить вас в пару с другим совершеннолетним посетителем. Обеспечить пару он не обязан: если её нет, спуск откладывается до её появления.",
        "Самостоятельно связывать, сцеплять и расцеплять тюбинги запрещено; соединять больше двух тюбингов («паровозик») нельзя.",
        "Правильная посадка: кататься разрешается исключительно сидя лицом по ходу движения. Необходимо глубоко сесть в центральное углубление, откинуться назад и крепко держаться обеими руками за боковые ручки. Ноги должны быть слегка приподняты и не касаться трассы.",
        "Запрещённые позы: запрещается спускаться стоя, на коленях, на четвереньках, на животе, лёжа, спиной или головой вперёд. Тормозить ногами или руками во время движения запрещено.",
      ],
      uz: [
        "Faqat juft bo'lib uchiladi: juft — bu ikki kishi, har biri o'z alohida tyubingida. Juftning tyubinglari ulagich bilan bog'lanadi, uni operator o'rnatadi va yechadi.",
        "Yakka uchish o'tkazilmaydi: yakka tyubing trassada kuchli chayqaladi va ag'darilish xavfi oshadi. Bitta tyubingda ikki kishining uchishi taqiqlanadi.",
        "Agar sherigingiz bo'lmasa, operator ikkala tomonning roziligi bilan sizni boshqa katta yoshli tashrif buyuruvchi bilan juftlashi mumkin. U juftni ta'minlashga majbur emas: juft bo'lmasa, uchish u paydo bo'lguncha keyinga qoldiriladi.",
        "Tyubinglarni o'zingiz bog'lash, ulash va ajratish taqiqlanadi; ikkitadan ortiq tyubingni ulash («poyezdcha») mumkin emas.",
        "To'g'ri o'tirish: faqat harakat yo'nalishiga yuzlanib o'tirgan holda uchish mumkin. Markaziy chuqurchaga chuqur o'tiring, orqaga suyaning va yon tutqichlarni ikki qo'l bilan mahkam ushlang. Oyoqlar biroz ko'tarilgan bo'lishi va trassaga tegmasligi kerak.",
        "Taqiqlangan holatlar: tik turib, tiz cho'kib, to'rt oyoqlab, qorinda yotib, orqa o'girib yoki boshni oldinga qilib uchish taqiqlanadi. Harakat vaqtida oyoq yoki qo'l bilan tormozlash taqiqlanadi.",
      ],
      en: [
        "Rides are in pairs only: a pair is two people, each on their own tube. The two tubes are linked by a coupling that the operator fits and removes.",
        "No solo rides: a single tube swings hard on the track and is more likely to tip over. Two people on one tube are not allowed.",
        "If you came without a partner, the operator may, with both riders' consent, pair you with another adult visitor. The operator does not have to find one: with no partner, the ride waits until one is available.",
        "Do not tie, link or unlink tubes yourself, and never link more than two tubes into a 'train'.",
        "Correct position: ride seated only, facing forward. Sit deep in the centre, lean back and hold both side handles firmly. Keep both feet slightly raised and off the track.",
        "Prohibited positions: do not ride standing, kneeling, on all fours, on your stomach, backwards or head first. Braking with hands or feet while moving is prohibited.",
      ],
    },
  },
  {
    title: {
      ru: "Правила для детей",
      uz: "Bolalar uchun qoidalar",
      en: "Rules for children",
    },
    items: {
      ru: [
        "Дети не спускаются одни: ребёнок катается только в паре со взрослым сопровождающим — родителем, иным законным представителем или тем, кому родители поручили присмотр, — каждый на своём тюбинге. Пара из двух детей не допускается, а с посторонним взрослым оператор ребёнка в пару не ставит.",
        "Требования к ребёнку: возраст от 5 лет, рост от 110 см, полное соответствие габаритам 100-сантиметрового тюбинга. Ребёнок должен сам глубоко сесть, надёжно зафиксироваться и крепко держаться за ручки.",
        "Если ребёнок болтается внутри тюбинга, не дотягивается до ручек или не может крепко за них держаться, спуск запрещён.",
        "Дети младше 5 лет к спуску не допускаются.",
      ],
      uz: [
        "Bolalar yolg'iz uchmaydi: bola faqat katta yoshli kuzatuvchi — ota-onasi, boshqa qonuniy vakili yoki ota-onasi nazoratni topshirgan kishi — bilan juft bo'lib uchadi, har biri o'z tyubingida. Ikki boladan iborat juftga ruxsat berilmaydi, operator bolani begona katta odam bilan juftlamaydi.",
        "Bolaga talablar: 5 yoshdan, bo'yi 110 sm dan, 100 santimetrlik tyubing o'lchamiga to'liq mos kelishi. Bola o'zi chuqur o'tirishi, ishonchli joylashishi va tutqichlarni mahkam ushlashi kerak.",
        "Agar bola tyubing ichida erkin siljisa, tutqichlarga yetmasa yoki ularni mahkam ushlay olmasa, uchish taqiqlanadi.",
        "5 yoshgacha bo'lgan bolalar uchishga qo'yilmaydi.",
      ],
      en: [
        "Children never ride alone: a child rides only as a pair with an accompanying adult — a parent, another legal guardian or someone the parents have put in charge — each on their own tube. Two children cannot form a pair, and the operator will not pair a child with an unrelated adult.",
        "Requirements: age 5 or older, height from 110 cm, and a full fit in a 100 cm tube. The child must sit deep, stay securely positioned and hold the handles firmly unaided.",
        "If the child moves loosely inside the tube, cannot reach the handles or cannot hold them firmly, riding is not allowed.",
        "Children under 5 are not permitted to ride.",
      ],
    },
  },
  {
    title: {
      ru: "Общие правила безопасности на трассе",
      uz: "Trassadagi umumiy xavfsizlik qoidalari",
      en: "General track safety rules",
    },
    items: {
      ru: [
        "Начинать спуск можно только после разрешения оператора, когда трасса и зона выката полностью свободны от предыдущих пар.",
        "После полной остановки необходимо незамедлительно встать и покинуть зону выката вместе с тюбингом; сцепку снимает оператор. Возвращаться вверх по трассе спуска запрещено.",
        "Запрещается держаться за руки и отталкиваться друг от друга или от бортов.",
        // Новый запрет с плаката оператора от 24.08.2026: отдельным пунктом,
        // а не припиской к предыдущему — на плакате он тоже отдельный значок.
        "Кататься в очках запрещено.",
        "Запрещено кататься с острыми или крупными предметами и животными. К спуску не допускаются лица в состоянии алкогольного, наркотического или токсического опьянения либо имеющие медицинские противопоказания к активным нагрузкам.",
        "Зимой (снег, наледь, мороз) трасса и зона выката могут быть покрыты снегом или льдом — скорость и длина выката растут; оператор вправе ограничить число пар, изменить интервалы, сократить трассу или остановить спуски.",
        "Зимой одевайтесь тепло и по погоде: нескользящая обувь, головной убор и перчатки; шарфы, капюшоны и шнурки не должны свисать — их может затянуть в ленту подъёма. При сильном снегопаде, метели, гололёде на подходах, плохой видимости, сильном ветре и угрозе схода снега спуски не проводятся.",
      ],
      uz: [
        "Faqat operator ruxsatidan so'ng, trassa va to'xtash hududi avvalgi juftlardan to'liq bo'shaganida uchishni boshlash mumkin.",
        "Tyubing to'liq to'xtagach, darhol turib, tyubing bilan birga to'xtash hududini tark etish kerak; ulagichni operator yechadi. Uchish trassasi bo'ylab yuqoriga qaytish taqiqlanadi.",
        "Qo'l ushlashish, bir-birini yoki trassa chetlarini itarish taqiqlanadi.",
        "Ko'zoynak taqib uchish taqiqlanadi.",
        "O'tkir yoki katta buyumlar va hayvonlar bilan uchish taqiqlanadi. Alkogol, giyohvand yoki zaharli moddalar ta'siridagi shaxslar, shuningdek faol jismoniy yuklamaga tibbiy qarshi ko'rsatmasi bor shaxslar uchishga qo'yilmaydi.",
        "Qishda (qor, muz, sovuq) trassa va to'xtash hududi qor yoki muz bilan qoplanishi mumkin — tezlik va sirpanish masofasi oshadi; operator juftlar sonini cheklashi, oraliqlarni o'zgartirishi, trassani qisqartirishi yoki uchishni to'xtatishi mumkin.",
        "Qishda ob-havoga mos issiq kiyining: sirpanmaydigan oyoq kiyim, bosh kiyim va qo'lqop; sharf, kapyushon va bog'ichlar osilib turmasin — ularni ko'targich lentasi tortib ketishi mumkin. Kuchli qor yog'ishi, bo'ron, yo'lakda muz, yomon ko'rinish, kuchli shamol va qor ko'chishi xavfi bo'lganda uchish o'tkazilmaydi.",
      ],
      en: [
        "Start only after the operator gives permission and the track and run-out area are completely clear of the previous pair.",
        "After the tube stops completely, stand up immediately and leave the run-out area with the tube; the operator removes the coupling. Do not walk back up the descent track.",
        "Do not hold hands or push off each other or the sides of the track.",
        "Riding with glasses is prohibited.",
        "Do not ride with sharp or bulky objects or with animals. Anyone under the influence of alcohol, narcotics or toxic substances, or with medical contraindications to active exertion, is not permitted to ride.",
        "In winter (snow, ice, frost) the track and run-out may be covered in snow or ice, so speed and run-out length increase; the operator may limit the number of pairs, change intervals, shorten the track or stop rides.",
        "In winter, dress warmly for the weather: non-slip footwear, a hat and gloves; scarves, hoods and laces must not hang loose — the lift belt can catch them. Rides do not run in heavy snowfall, blizzards, ice on the approaches, poor visibility, strong wind or a risk of snow sliding.",
      ],
    },
  },
];
