import type { PolicyPage } from "./policies";

/**
 * «Правила безопасности и ответственность» — вторая страница прайса на
 * активности (PDF владельца, 30.12.2026). Русский текст — дословно из документа,
 * узбекский и английский — перевод. Под этими правилами гость ставит галочку в
 * форме заявки на багги, «Снежок», санки и топчан.
 *
 * Правится документ — правится и дата редакции ниже: она уходит в заявку как
 * свидетельство, с какой редакцией гость согласился.
 */
export const activityRulesVersion = { date: "18.12.2026" } as const;

export const activityRulesPolicy: PolicyPage = {
  slug: "activity-rules",
  indexable: true,
  title: {
    ru: "Правила безопасности на активностях",
    uz: "Faol dam olişda xavfsizlik qoidalari",
    en: "Activity safety rules",
  },
  description: {
    ru: "Багги, электро-санки «Снежок», санки и топчан: правила обязательны для всех гостей и сопровождающих лиц.",
    uz: "Baggi, «Snejok» elektr çanasi, çana va topçan: qoidalar barça mehmonlar va hamrohlar uçun majburiy.",
    en: "Buggies, the “Snezhok” electric sled, sleds and the topchan: the rules bind every guest and accompanying person.",
  },
  sections: [
    {
      title: { ru: "Согласие с правилами", uz: "Qoidalarga rozilik", en: "Agreeing to the rules" },
      items: {
        ru: [
          "Оплачивая услугу или приступая к её использованию, Гость подтверждает, что ознакомился с правилами, прошёл инструктаж оператора и принимает на себя обязанность соблюдать их и обеспечивать безопасность — свою и окружающих.",
        ],
        uz: [
          "Xizmat uçun tölov qilib yoki undan foydalanişni boşlab, Mehmon qoidalar bilan tanişganini, operator yöriqnomasidan ötganini tasdiqlaydi hamda ularga rioya qiliş, özi va atrofdagilar xavfsizligini ta'minlaş majburiyatini oladi.",
        ],
        en: [
          "By paying for the service or starting to use it, the Guest confirms that they have read the rules and been briefed by the operator, and undertakes to follow the rules and keep themselves and others safe.",
        ],
      },
    },
    {
      title: { ru: "1. Для всех услуг", uz: "1. Barça xizmatlar uçun", en: "1. All services" },
      items: {
        ru: [
          "1.1. Выполняйте указания оператора. Он вправе отказать в услуге, остановить её или удалить нарушителя, если этого требует безопасность.",
          "1.2. Состояние здоровья вы оцениваете сами. Не допускаются лица в состоянии алкогольного, наркотического или токсического опьянения, беременные и лица с медицинскими противопоказаниями к активным нагрузкам.",
          "1.3. Дети — только под постоянным присмотром взрослого. Сопровождающий отвечает за безопасность ребёнка и за его действия как за свои.",
          "1.4. Одежда тёплая, обувь нескользящая; шарфы, капюшоны и шнурки не должны свисать. В метель, гололёд, при плохой видимости и в темноте услуги могут быть приостановлены.",
          "1.5. О неисправности, травме или происшествии сообщайте оператору немедленно.",
        ],
        uz: [
          "1.1. Operator körsatmalarini bajaring. Xavfsizlik talab qilsa, u xizmat körsatişni rad etişga, töxtatişga yoki qoidabuzarni çiqarib yuborişga haqli.",
          "1.2. Salomatligingizni özingiz baholaysiz. Alkogol, giyohvandlik yoki toksik mastlik holatidagi şaxslar, homilador ayollar va faol yuklamalar tibbiy jihatdan mumkin bölmagan şaxslarga ruxsat berilmaydi.",
          "1.3. Bolalar — faqat kattalarning doimiy nazoratida. Hamroh bola xavfsizligi va uning harakatlari uçun öz harakatlari kabi javob beradi.",
          "1.4. Kiyim issiq, poyabzal sirpanmaydigan bölsin; şarf, kapyuşon va bağiçlar osilib turmasin. Qor böroni, yaxmalak, yomon körinişda va qoronğida xizmatlar töxtatilişi mumkin.",
          "1.5. Nosozlik, jarohat yoki hodisa haqida operatorga darhol xabar bering.",
        ],
        en: [
          "1.1. Follow the operator's instructions. The operator may refuse or stop the service, or remove anyone who breaks the rules, if safety requires it.",
          "1.2. You assess your own health. People under the influence of alcohol, drugs or toxic substances, pregnant women and people with medical contraindications to physical activity may not take part.",
          "1.3. Children need an adult watching them at all times. The accompanying adult is responsible for the child's safety and for the child's actions as for their own.",
          "1.4. Wear warm clothes and non-slip shoes; scarves, hoods and laces must not hang loose. Services may be paused in a blizzard, on ice, in poor visibility and after dark.",
          "1.5. Report any fault, injury or incident to the operator immediately.",
        ],
      },
    },
    {
      title: { ru: "2. Багги и «Снежок»", uz: "2. Baggi va «Snejok»", en: "2. Buggies and “Snezhok”" },
      items: {
        ru: [
          "2.1. Перед поездкой — инструктаж оператора. Возраст, вес и иные ограничения допуска определяет оператор.",
          "2.2. Двигайтесь только по обозначенной трассе. Не выезжайте на дороги и парковку, не приближайтесь к людям и строениям.",
          "2.3. На технике — не больше людей, чем мест предусмотрено конструкцией.",
          "2.4. Скорость — безопасная для снега, наледи, уклона и дистанции. Гонки, обгон без разрешения оператора и резкие манёвры запрещены.",
          "2.5. Не останавливайтесь на трассе без необходимости и не покидайте технику до полной остановки.",
          "2.6. При падении, поломке или потере управления остановитесь, выключите технику и подайте сигнал оператору.",
          "2.7. Ущерб технике, причинённый по вашей вине, возмещается в размере документально подтверждённого прямого ущерба.",
        ],
        uz: [
          "2.1. Yurişdan oldin — operator yöriqnomasi. Yoş, vazn va boşqa çeklovlarni operator belgilaydi.",
          "2.2. Faqat belgilangan trassa böylab yuring. Yöllarga va avtoturargohga çiqmang, odamlar va binolarga yaqinlaşmang.",
          "2.3. Texnikada konstruksiyada nazarda tutilgan örindan ortiq odam bölmasin.",
          "2.4. Tezlik qor, muz, nişablik va masofaga mos, xavfsiz bölsin. Poyga, operator ruxsatisiz quvib ötiş va keskin manyovrlar taqiqlanadi.",
          "2.5. Trassada zaruratsiz töxtamang va texnika töliq töxtamagunça undan tuşmang.",
          "2.6. Yiqilganda, texnika buzilganda yoki boşqaruv yöqolganda töxtang, texnikani öçiring va operatorga belgi bering.",
          "2.7. Sizning aybingiz bilan texnikaga yetkazilgan zarar hujjatlar bilan tasdiqlangan bevosita zarar miqdorida qoplanadi.",
        ],
        en: [
          "2.1. The operator briefs you before the ride and sets the age, weight and other limits.",
          "2.2. Stay on the marked track. Do not drive onto roads or the car park, and keep away from people and buildings.",
          "2.3. Never carry more people than the vehicle has seats for.",
          "2.4. Keep a speed that is safe for the snow, ice, slope and distance. Racing, overtaking without the operator's permission and sharp manoeuvres are forbidden.",
          "2.5. Do not stop on the track without need, and do not leave the vehicle until it has stopped completely.",
          "2.6. If you fall, break down or lose control, stop, switch the vehicle off and signal the operator.",
          "2.7. Damage to the vehicle caused through your fault is reimbursed in the amount of the documented direct loss.",
        ],
      },
    },
    {
      title: { ru: "3. Санки", uz: "3. Çana", en: "3. Sleds" },
      items: {
        ru: [
          "3.1. Катайтесь только на отведённом участке, сидя лицом по ходу движения.",
          "3.2. Не съезжайте на дороги, парковку и к технике. Поднимайтесь по краю, не по трассе спуска; после остановки сразу освобождайте зону выката.",
        ],
        uz: [
          "3.1. Faqat ajratilgan joyda, harakat yönalişiga yuzlanib ötirib uçing.",
          "3.2. Yöllar, avtoturargoh va texnika tomonga tuşmang. Tuşiş trassasidan emas, çetidan kötariling; töxtagandan keyin pastdagi joyni darhol böşating.",
        ],
        en: [
          "3.1. Sled only in the marked area, sitting and facing the direction of travel.",
          "3.2. Do not slide towards roads, the car park or vehicles. Walk up along the edge, not on the run; clear the run-out as soon as you stop.",
        ],
      },
    },
    {
      title: { ru: "4. Тапчан и открытый огонь", uz: "4. Topçan va oçiq olov", en: "4. Topchan and open fire" },
      items: {
        ru: [
          "4.1. Вместимость тапчана — до 8 человек.",
          "4.2. Мангал и открытый огонь — только в отведённых местах, под присмотром взрослого. Бензин, керосин и растворители для розжига запрещены; угли тушите полностью.",
          "4.3. Оплата аренды не возвращается. По окончании времени освободите зону; ущерб имуществу (настилы, мебель, навесы) возмещается.",
        ],
        uz: [
          "4.1. Topçan siğimi — 8 kişigaça.",
          "4.2. Mangal va oçiq olov — faqat ajratilgan joylarda, kattalar nazoratida. Olov yoqiş uçun benzin, kerosin va erituvçilar taqiqlanadi; çöğlarni töliq öçiring.",
          "4.3. Ijara tölovi qaytarilmaydi. Vaqt tugagaç, joyni böşating; mulkka (taxta sahn, mebel, soyabon) yetkazilgan zarar qoplanadi.",
        ],
        en: [
          "4.1. A topchan seats up to 8 people.",
          "4.2. Grills and open fire are allowed only in the assigned places, with an adult present. Petrol, kerosene and solvents must not be used to light a fire; put the coals out completely.",
          "4.3. The rental payment is non-refundable. Leave the area when your time ends; damage to property (decking, furniture, canopies) is reimbursed.",
        ],
      },
    },
    {
      title: {
        ru: "5. Ответственность и сохранность вещей",
        uz: "5. Javobgarlik va buyumlar saqlanişi",
        en: "5. Liability and belongings",
      },
      items: {
        ru: [
          "5.1. Гость отвечает за действия сопровождаемых лиц, включая детей, как за свои и возмещает ущерб имуществу Курорта, причинённый по его вине.",
          "5.2. Курорт не отвечает за вред, возникший из-за нарушения правил и указаний персонала, скрытых противопоказаний, неосторожных действий Гостя, действий третьих лиц и форс-мажора — в пределах, допускаемых законом. Ответственность Курорта за недостатки услуги, неисправное оборудование и вину персонала сохраняется.",
          "5.3. Ценности передавайте администратору на хранение под расписку. За вещи, оставленные без присмотра (тапчан, трасса, зоны отдыха, парковка), Курорт не отвечает; парковка не является хранением.",
        ],
        uz: [
          "5.1. Mehmon öziga hamroh şaxslar, jumladan bolalar harakatlari uçun öz harakatlari kabi javob beradi va Kurort mulkiga öz aybi bilan yetkazilgan zararni qoplaydi.",
          "5.2. Kurort qoidalar va xodimlar körsatmalari buzilişi, yaşirin tibbiy qarşi körsatmalar, Mehmonning ehtiyotsiz harakatlari, uçinçi şaxslar harakatlari va fors-major tufayli yuzaga kelgan zarar uçun qonun yöl qöygan doirada javob bermaydi. Xizmat kamçiliklari, nosoz uskuna va xodimlar aybi uçun Kurort javobgarligi saqlanadi.",
          "5.3. Qimmatbaho buyumlarni administratorga tilxat asosida saqlaşga topşiring. Qarovsiz qoldirilgan buyumlar (topçan, trassa, dam oliş joylari, avtoturargoh) uçun Kurort javob bermaydi; avtoturargoh saqlaş joyi hisoblanmaydi.",
        ],
        en: [
          "5.1. The Guest is responsible for the people they accompany, including children, as for themselves, and reimburses damage to the Resort's property caused through their fault.",
          "5.2. To the extent permitted by law, the Resort is not liable for harm caused by breaking the rules or staff instructions, hidden contraindications, the Guest's careless actions, the actions of third parties or force majeure. The Resort remains liable for defects in the service, faulty equipment and the fault of its staff.",
          "5.3. Hand valuables to the administrator for safekeeping against a receipt. The Resort is not responsible for belongings left unattended (topchan, track, leisure areas, car park); the car park is not a storage service.",
        ],
      },
    },
    {
      title: { ru: "Полные условия", uz: "Töliq şartlar", en: "Full terms" },
      items: {
        ru: ["Публичная оферта (ред. № 5 от 10.12.2026), Правила пребывания, Приложения № 1–2."],
        uz: ["Ommaviy oferta (10.12.2026 dagi 5-tahrir), Böliş qoidalari, 1–2-ilovalar."],
        en: ["The Public Offer (edition No. 5 of 10.12.2026), the House Rules, Annexes 1–2."],
      },
    },
  ],
};
