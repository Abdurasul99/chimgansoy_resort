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
  uz: "Ariza yuborişdan oldin muhim",
  en: "Important before requesting",
};

export const tubing100cmFormSummary: LocalizedList = {
  ru: [
    "Тюбинг — 100 см; на каждом тюбинге один человек весом строго до 95 кг.",
    "Спуск только парами: два человека на отдельных тюбингах, которые сцепляет оператор. Если вы один, оператор может с вашего согласия поставить вас в пару с другим взрослым; нет пары — спуск откладывается.",
    "Ребёнок — с 5 лет и ростом от 110 см, только в паре со взрослым сопровождающим и если сам надёжно сидит и держится за ручки. Двое детей парой не катаются.",
  ],
  uz: [
    "Tyubing — 100 sm; har bir tyubingda vazni qat'iy 95 kg gaça bölgan bir kişi uçadi.",
    "Faqat juft bölib uçiladi: ikki kişi alohida tyubinglarda, ularni operator bir-biriga ulaydi. Yolğiz bölsangiz, operator roziligingiz bilan sizni boşqa katta yoşli mehmon bilan juftlaşi mumkin; juft bölmasa, uçiş keyinga qoldiriladi.",
    "Bola — 5 yoşdan va böyi 110 sm dan, faqat katta yoşli kuzatuvçi bilan juft bölib va özi işonçli ötirib, tutqiçlarni mahkam uşlay olsa. Ikki bola juft bölib uçmaydi.",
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
      uz: "Inventarning texnik çeklovlari",
      en: "Equipment limits",
    },
    items: {
      ru: [
        "Диаметр тюбинга: 100 см.",
        "Максимальная нагрузка: строго до 95 кг на один тюбинг. На каждом тюбинге спускается один человек, поэтому 95 кг — это вес самого катающегося.",
      ],
      uz: [
        "Tyubing diametri: 100 sm.",
        "Maksimal yuklama: bitta tyubing uçun qat'iy 95 kg gaça. Har bir tyubingda bir kişi uçadi, şuning uçun 95 kg — uçayotgan odamning öz vazni.",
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
      uz: "Uçiş — faqat juft bölib",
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
        "Faqat juft bölib uçiladi: juft — bu ikki kişi, har biri öz alohida tyubingida. Juftning tyubinglari ulagiç bilan boğlanadi, uni operator örnatadi va yeçadi.",
        "Yakka uçiş ötkazilmaydi: yakka tyubing trassada kuçli çayqaladi va ağdariliş xavfi oşadi. Bitta tyubingda ikki kişining uçişi taqiqlanadi.",
        "Agar şerigingiz bölmasa, operator ikkala tomonning roziligi bilan sizni boşqa katta yoşli taşrif buyuruvçi bilan juftlaşi mumkin. U juftni ta'minlaşga majbur emas: juft bölmasa, uçiş u paydo bölgunça keyinga qoldiriladi.",
        "Tyubinglarni özingiz boğlaş, ulaş va ajratiş taqiqlanadi; ikkitadan ortiq tyubingni ulaş («poyezdça») mumkin emas.",
        "Töğri ötiriş: faqat harakat yönalişiga yuzlanib ötirgan holda uçiş mumkin. Markaziy çuqurçaga çuqur ötiring, orqaga suyaning va yon tutqiçlarni ikki qöl bilan mahkam uşlang. Oyoqlar biroz kötarilgan bölişi va trassaga tegmasligi kerak.",
        "Taqiqlangan holatlar: tik turib, tiz çökib, tört oyoqlab, qorinda yotib, orqa ögirib yoki boşni oldinga qilib uçiş taqiqlanadi. Harakat vaqtida oyoq yoki qöl bilan tormozlaş taqiqlanadi.",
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
      uz: "Bolalar uçun qoidalar",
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
        "Bolalar yolğiz uçmaydi: bola faqat katta yoşli kuzatuvçi — ota-onasi, boşqa qonuniy vakili yoki ota-onasi nazoratni topşirgan kişi — bilan juft bölib uçadi, har biri öz tyubingida. Ikki boladan iborat juftga ruxsat berilmaydi, operator bolani begona katta odam bilan juftlamaydi.",
        "Bolaga talablar: 5 yoşdan, böyi 110 sm dan, 100 santimetrlik tyubing ölçamiga töliq mos kelişi. Bola özi çuqur ötirişi, işonçli joylaşişi va tutqiçlarni mahkam uşlaşi kerak.",
        "Agar bola tyubing içida erkin siljisa, tutqiçlarga yetmasa yoki ularni mahkam uşlay olmasa, uçiş taqiqlanadi.",
        "5 yoşgaça bölgan bolalar uçişga qöyilmaydi.",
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
        "Faqat operator ruxsatidan söng, trassa va töxtaş hududi avvalgi juftlardan töliq böşaganida uçişni boşlaş mumkin.",
        "Tyubing töliq töxtagaç, darhol turib, tyubing bilan birga töxtaş hududini tark etiş kerak; ulagiçni operator yeçadi. Uçiş trassasi böylab yuqoriga qaytiş taqiqlanadi.",
        "Qöl uşlaşiş, bir-birini yoki trassa çetlarini itariş taqiqlanadi.",
        "Közoynak taqib uçiş taqiqlanadi.",
        "Ötkir yoki katta buyumlar va hayvonlar bilan uçiş taqiqlanadi. Alkogol, giyohvand yoki zaharli moddalar ta'siridagi şaxslar, şuningdek faol jismoniy yuklamaga tibbiy qarşi körsatmasi bor şaxslar uçişga qöyilmaydi.",
        "Qişda (qor, muz, sovuq) trassa va töxtaş hududi qor yoki muz bilan qoplanişi mumkin — tezlik va sirpaniş masofasi oşadi; operator juftlar sonini çeklaşi, oraliqlarni özgartirişi, trassani qisqartirişi yoki uçişni töxtatişi mumkin.",
        "Qişda ob-havoga mos issiq kiyining: sirpanmaydigan oyoq kiyim, boş kiyim va qölqop; şarf, kapyuşon va boğiçlar osilib turmasin — ularni kötargiç lentasi tortib ketişi mumkin. Kuçli qor yoğişi, böron, yölakda muz, yomon köriniş, kuçli şamol va qor köçişi xavfi bölganda uçiş ötkazilmaydi.",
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
