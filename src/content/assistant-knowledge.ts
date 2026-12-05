/**
 * NOT WIRED UP. Nothing in src/ imports this file — the FAQ accordion it fed
 * was replaced by the AI concierge, which reads src/lib/venue-facts.ts instead.
 *
 * It is kept because the curated question list is worth something if a static
 * FAQ ever returns, but treat it as a draft, not as a source of truth: it drifted
 * far enough that on 2026-08-05 it was still promising "бесплатная отмена за 24
 * часа" three months after that stopped being true. If you change a fact about
 * the venue, change venue-facts.ts — this file reaches no guest.
 */
/**
 * Locally hosted FAQ knowledge base for the resort assistant.
 * No external API calls — all answers are matched by keyword overlap.
 */

import { contacts } from "./contacts";

export type AssistantAnswer = {
  ru: string;
  uz: string;
  en: string;
};

export type KnowledgeEntry = {
  /** Stable id for analytics / debugging */
  id: string;
  /** Keywords (lowercased, no diacritics) in all three languages — used by the matcher */
  keywords: string[];
  /** Localized answer */
  answer: AssistantAnswer;
};

export const knowledge: KnowledgeEntry[] = [
  // ── Greeting ────────────────────────────────────────────
  {
    id: "greeting",
    keywords: ["привет", "здравствуйте", "добрый", "hi", "hello", "hey", "salom", "assalomu", "ассалому"],
    answer: {
      ru: "Здравствуйте! 👋 Я подскажу про номера, цены, активности, бронирование или контакты. Просто спросите или выберите вопрос ниже 👇",
      uz: "Assalomu alaykum! 👋 Uychalar, narxlar, faol dam olish, bron yoki aloqa ma'lumotlari bo'yicha yordam beraman. Shunchaki so'rang yoki quyidagi savollardan birini tanlang 👇",
      en: "Hello! 👋 Ask me anything about rooms, prices, activities, bookings, or contacts — or pick a question below 👇",
    },
  },

  // ── Accommodation: chalet (Шале) ────────────────────────
  {
    id: "cottage",
    keywords: ["шале", "коттедж", "коттеджи", "дом", "домик", "shale", "shalet", "chalet", "kottej", "uy", "uycha", "cottage", "house", "cabin"],
    answer: {
      ru: "🏡 Шале: стандарт 4 гостя, максимум 6 (пятое и шестое места за доплату). Две отдельные спальни (двуспальная кровать 180×200 и две односпальные) со своими санузлами, кухня-зал с диваном и терраса. Площадь домика — 41 м². Есть кондиционер, тёплый пол, Wi-Fi, телевизор, холодильник и полный кухонный набор. Подойдёт для семьи или компании друзей.",
      uz: "🏡 Shale: standart 4 mehmon, maksimum 6 (beshinchi va oltinchi o'rinlar qo'shimcha to'lov bilan). Ikkita alohida yotoqxona (ikki kishilik karavot 180×200 va ikkita bir kishilik), har biri o'z hammomi bilan, divanli oshxona-zal va terrasa. Uycha maydoni — 41 m². Konditsioner, issiq pol, Wi-Fi, televizor, sovutgich va to'liq oshxona to'plami bor. Oila yoki do'stlar davrasi uchun mos.",
      en: "🏡 The chalet: the rate covers 4 guests, up to 6 in total (the fifth and sixth places are charged). Two separate bedrooms (a double bed 180×200 and two singles) each with its own bathroom, a kitchen-lounge with a sofa, and a terrace. 41 m² in all. It has air conditioning, a heated floor, Wi-Fi, TV, fridge, and a full kitchen set. Great for families or groups of friends.",
    },
  },

  // ── Accommodation: glamping / A-frame ───────────────────
  {
    id: "glamping",
    keywords: ["глэмпинг", "глемпинг", "a-frame", "aframe", "афрейм", "палатка", "shator", "tent", "glamping"],
    answer: {
      ru: "⛺ A-frame глэмпинг: стандарт 2 гостя, максимум 3 (третье место за доплату), 32 м², своя терраса. Двуспальная кровать 180×200, собственный санузел с душем, кондиционер и Wi-Fi. Идеально для пары или маленькой семьи.",
      uz: "⛺ A-frame glemping: standart 2 mehmon, maksimum 3 (uchinchi o'rin qo'shimcha to'lov bilan), 32 m², xususiy terrasa. Ikki kishilik karavot 180×200, dushli xususiy hammom, konditsioner va Wi-Fi. Juftlik yoki kichik oila uchun ideal.",
      en: "⛺ A-frame glamping: the rate covers 2 guests, up to 3 in total (the third place is charged), 32 m² with a private terrace. A double bed 180×200, a private ensuite shower room, air conditioning, and Wi-Fi. Perfect for couples or small families.",
    },
  },

  // ── Price (general) ─────────────────────────────────────
  {
    id: "price",
    keywords: ["цена", "цены", "стоимость", "сколько стоит", "прайс", "narx", "narxi", "qancha", "price", "cost", "how much", "rate"],
    answer: {
      ru: "💰 Цены зависят от типа размещения, дат и количества гостей. Точную стоимость подтвердит администратор за пару минут — напишите в WhatsApp или Telegram, или забронируйте на сайте.",
      uz: "💰 Narxlar turar joy turi, sanalar va mehmonlar soniga bog'liq. Aniq narxni administrator bir necha daqiqada tasdiqlaydi — WhatsApp yoki Telegramga yozing yoki saytda bron qiling.",
      en: "💰 Prices depend on accommodation type, dates and number of guests. The administrator will confirm the exact rate in a couple of minutes — message us on WhatsApp or Telegram, or book on the site.",
    },
  },

  // ── Booking ─────────────────────────────────────────────
  {
    id: "booking",
    keywords: ["бронир", "забронировать", "заказ", "бронь", "bron", "buyurtma", "book", "reserve", "reservation", "booking"],
    answer: {
      ru: "📅 Забронировать просто:\n• Выберите даты на странице «Бронирование»\n• Или напишите в WhatsApp / Telegram\n\nАдминистратор подтвердит бронь в ближайшее время.",
      uz: "📅 Bron qilish oson:\n• «Bron qilish» sahifasida sanalarni tanlang\n• Yoki WhatsApp / Telegramga yozing\n\nAdministrator bronni tez orada tasdiqlaydi.",
      en: "📅 Booking is easy:\n• Pick your dates on the «Booking» page\n• Or message us on WhatsApp / Telegram\n\nThe administrator will confirm your reservation shortly.",
    },
  },

  // ── Check-in / check-out ────────────────────────────────
  {
    id: "checkin",
    keywords: ["заезд", "выезд", "check-in", "checkin", "checkout", "kirish", "chiqish", "во сколько заезд", "когда заезд"],
    answer: {
      // Историческая оговорка: в одном из ранних списков от оператора фигурировал
      // другой час, но подписанные документы и текущий контракт на сайте остаются
      // на 15:00.
      ru: "🕑 Заезд — с 15:00, выезд — до 12:00. Ресепшн работает круглосуточно, так что приехать можно и поздно вечером. Ранний заезд и поздний выезд предоставляются за доплату и зависят от загрузки — согласуйте с администратором. При заселении понадобятся паспорта всех проживающих. Дополнительно взимается обязательный туристский сбор.",
      uz: "🕑 Kirish — 15:00 dan, chiqish — 12:00 gacha. Qabulxona 24 soat ishlaydi, shuning uchun kechqurun kech ham kelish mumkin. Erta kirish va kech chiqish qo'shimcha to'lov evaziga beriladi va bandlikka bog'liq — administrator bilan kelishib oling. Joylashish paytida barcha yashovchilarning pasporti kerak bo'ladi. Qo'shimcha ravishda majburiy turistik yig'im olinadi.",
      en: "🕑 Check-in from 15:00, check-out by 12:00. Reception is staffed around the clock, so a late-evening arrival is fine. Early check-in and late check-out are charged and depend on occupancy — arrange them with the administrator. Passports of every guest are required at check-in. A mandatory tourist levy is charged on top.",
    },
  },

  // ── Cancellation ────────────────────────────────────────
  {
    id: "cancellation",
    keywords: ["отмен", "возврат", "вернуть", "bekor", "qaytarish", "cancel", "refund", "cancellation"],
    answer: {
      ru: "↩️ Проживание: при отмене не позднее чем за 5 суток до заезда предоплата возвращается полностью или переносится — если бронь оформлена менее чем за 15 дней до заезда; менее чем за 5 суток или при неявке предоплата (50 % стоимости) не возвращается. Раннее бронирование (оформлено за 15 и более дней до заезда) — без возврата при любом сроке, можно только перенести даты, написав не позднее чем за 5 суток. Праздничные ночи и праздничные предложения — без возврата и без переноса. Перенос дат не автоматическое право: только по согласованию, при наличии свободных домиков, не более одного раза и не на праздники. Дневные услуги (бассейн, топчан, тюбинг) не возвращаются и не переносятся. Заявление на возврат — лично в офисе в Ташкенте (ул. Моштабиб, 7, пн–пт 09:00–17:00).",
      uz: "↩️ Yashash: kirishdan kamida 5 kun oldin bekor qilinsa — bron kirishdan 15 kundan kam oldin qilingan bo'lsa, oldindan to'lov to'liq qaytariladi yoki ko'chiriladi; 5 kundan kam qolganda yoki kelinmaganda oldindan to'lov (narxning 50 foizi) qaytarilmaydi. Erta bron (kirishdan 15 va undan ko'p kun oldin qilingan) — muddatdan qat'i nazar qaytarilmaydi, faqat kamida 5 kun oldin yozib, sanani ko'chirish mumkin. Bayram kechalari va bayram takliflari — qaytarilmaydi va ko'chirilmaydi. Sanalarni ko'chirish avtomatik huquq emas: faqat kelishilgan holda, bo'sh uychalar bo'lganda, bir martadan ko'p emas va bayram kunlariga emas. Kunlik xizmatlar (basseyn, topchan, tyubing) qaytarilmaydi va ko'chirilmaydi. Pulni qaytarish uchun ariza — shaxsan Toshkentdagi ofisda (Moshtabib ko'chasi, 7, Du–Ju 09:00–17:00).",
      en: "↩️ Stays: cancel at least 5 days before check-in and the prepayment is refunded in full or moved to new dates — if the booking was made less than 15 days before arrival; less than 5 days or a no-show — the prepayment (50% of the stay) is not refunded. Early booking (made 15 or more days before arrival) is non-refundable whenever you cancel; the dates can only be moved if you write at least 5 days ahead. Public-holiday nights and holiday offers are non-refundable and cannot be moved. A date transfer is not an automatic right: by agreement only, subject to free cabins, once per booking, and never onto public holidays. Day services (pool, topchan, tubing) are non-refundable and cannot be moved. Refund applications are made in person at our Tashkent office (7 Moshtabib St, Mon–Fri 09:00–17:00).",
    },
  },

  // ── Location / how to get there ─────────────────────────
  {
    id: "location",
    keywords: ["где", "адрес", "находится", "как добраться", "далеко", "ташкент", "qayer", "manzil", "toshkent", "where", "location", "address", "how to get", "tashkent", "directions"],
    answer: {
      ru: `📍 Курорт находится в горах Чимгана, Бостанлыкский район Ташкентской области. Дорога из Ташкента занимает около 45 минут на машине. Точку на карте откроем здесь: ${contacts.googleMapsUrl}`,
      uz: `📍 Kurort Chimyon tog'larida, Toshkent viloyati Bo'stonliq tumanida joylashgan. Toshkentdan mashinada taxminan 45 daqiqalik yo'l. Xaritada nuqta: ${contacts.googleMapsUrl}`,
      en: `📍 The resort is in the Chimgan mountains, Bostanlyk district of Tashkent region. The drive from Tashkent takes around 45 minutes by car. Point on the map: ${contacts.googleMapsUrl}`,
    },
  },

  // ── Pool ────────────────────────────────────────────────
  {
    id: "pool",
    keywords: ["бассейн", "купаться", "плавать", "basseyn", "suzish", "pool", "swimming", "swim"],
    answer: {
      // This used to answer "we don't have a pool" — while the pool was a
      // bookable Exely room type, had its own page, and sat in the footer nav.
      ru: "🏊 Открытый бассейн с видом на горы, работает в летний сезон. Без ночёвки — дневной билет: взрослые и дети 15+ 100 000 сум в будни (Пн–Чт) и 200 000 в выходные (Пт–Вс); дети 5–15 — 50 000 и 100 000; до 5 лет бесплатно. Полотенце 30 000, бунгало Standard до 4 чел. — 300 000 сум (таких 8), бунгало Family до 10 чел. — 500 000 сум (таких 4); билеты отдельно. Работает 10:00–22:00. Заявка оставляется формой на странице бассейна. А гостям глэмпинга и шале бассейн уже включён в стоимость проживания, отдельно бронировать не нужно.",
      uz: "🏊 Tog' manzarali ochiq basseyn, yozgi mavsumda ishlaydi. Tunamasdan — kunlik chipta: kattalar va 15 yoshdan boshlab bolalar ish kunlari (Du–Pa) 100 000, dam olish kunlari (Ju–Ya) 200 000 so'm; 5–15 yoshli bolalar — 50 000 va 100 000; 5 yoshgacha bepul. Sochiq 30 000, Standard bungalo 4 kishigacha — 300 000 so'm (8 ta bor), Family bungalo 10 kishigacha — 500 000 so'm (4 ta bor); chiptalar alohida. Ish vaqti: 10:00–22:00. Ariza basseyn sahifasidagi shakl orqali qoldiriladi. Glemping va shale mehmonlari uchun esa basseyn yashash narxiga allaqachon kiritilgan, alohida bron qilish shart emas.",
      en: "🏊 An outdoor pool with mountain views, open in the summer season. Without a stay it is a day pass: adults and ages 15+ pay 100 000 UZS Mon–Thu and 200 000 Fri–Sun; ages 5–15 pay 50 000 and 100 000; under-fives free. Towel 30 000; a Standard bungalow for up to 4 is 300 000 UZS (8 of them) and a Family bungalow for up to 10 is 500 000 UZS (4 of them); tickets separate. Open 10:00–22:00. Requests go through the form on the pool page. For glamping and chalet guests the pool is already included in the room rate, with no separate booking needed.",
    },
  },

  // ── Restaurant / food ───────────────────────────────────
  {
    id: "restaurant",
    keywords: ["ресторан", "еда", "питание", "кухня", "завтрак", "обед", "ужин", "restoran", "ovqat", "nonushta", "tushlik", "kechki", "restaurant", "food", "breakfast", "lunch", "dinner", "menu"],
    answer: {
      ru: "🍽️ На территории работает ресторан с уютной верандой и видом на горы. Подаются европейские и узбекские блюда. Завтрак — ежедневно с 08:00 до 11:00, для гостей глэмпинга и шале он включён в стоимость проживания. Обед и ужин — по основному меню. Возможны банкеты для групп.",
      uz: "🍽️ Hududda tog'larga qaragan ayvonli qulay restoran ishlaydi. Yevropa va o'zbek taomlari beriladi. Nonushta — har kuni 08:00 dan 11:00 gacha, glemping va shale mehmonlari uchun u yashash narxiga kiritilgan. Tushlik va kechki ovqat — asosiy menyu bo'yicha. Guruhlar uchun banket o'tkazish mumkin.",
      en: "🍽️ There's a restaurant on site with a cozy veranda and mountain views, serving European and Uzbek cuisine. Breakfast is served daily from 08:00 to 11:00 and is included in the rate for glamping and chalet guests. Lunch and dinner are from the main menu. Banquets available for groups.",
    },
  },

  // ── Kids / family ───────────────────────────────────────
  {
    id: "kids",
    keywords: ["дети", "ребен", "детск", "семей", "семья", "bola", "bolalar", "oila", "kids", "child", "children", "family", "playground"],
    answer: {
      ru: "👨‍👩‍👧 Для семей с детьми удобнее всего шале: две отдельные спальни и кухня-зал, до 5 гостей. На территории детская площадка, безопасные прогулочные зоны, бассейн (включён в проживание) и готовое меню от кухни. Для большой компании можно взять несколько домиков — администратор поможет собрать бронь.",
      uz: "👨‍👩‍👧 Bolali oilalar uchun shale eng qulay: ikkita alohida yotoqxona va oshxona-zal, 5 mehmongacha. Hududda bolalar maydonchasi, xavfsiz sayr zonalari, basseyn (yashash narxiga kiritilgan) va oshxonadan tayyor menyu bor. Katta guruh uchun bir nechta uycha olish mumkin — administrator bronni rasmiylashtirishga yordam beradi.",
      en: "👨‍👩‍👧 For families the chalet works best: two separate bedrooms and a kitchen-lounge, up to 5 guests. The grounds have a kids playground, safe walking areas, the pool (included in the stay), and a ready-made kitchen menu. For a bigger group you can take several cabins — the administrator will help put the booking together.",
    },
  },

  // ── Pets ────────────────────────────────────────────────
  {
    id: "pets",
    keywords: ["собака", "кот", "кошка", "питомец", "животн", "it", "mushuk", "hayvon", "dog", "cat", "pet", "animal"],
    answer: {
      ru: "🐾 К сожалению, находиться на территории комплекса с домашними животными не допускается — это предусмотрено правилами пребывания. Спасибо за понимание.",
      uz: "🐾 Afsuski, kompleks hududiga uy hayvonlarini olib kirish taqiqlanadi — bu tashrif qoidalarida belgilangan. Tushunganingiz uchun rahmat.",
      en: "🐾 Unfortunately, pets are not allowed on the complex grounds — this is set out in the rules of stay. Thank you for understanding.",
    },
  },

  // ── Activities / what to do ─────────────────────────────
  {
    id: "activities",
    keywords: ["активности", "развлечения", "что делать", "чем заняться", "досуг", "faoliyat", "ko'ngilochar", "nima qilish", "activities", "what to do", "entertainment", "things"],
    answer: {
      ru: "🎯 На территории — бассейн, мангал и казан в аренду, кухня с готовым меню, прогулочные зоны на 6 гектарах, детская площадка и панорама Чимгана с террасы. Рядом горные маршруты, конные прогулки и канатные дороги.",
      uz: "🎯 Hududda — basseyn, ijaraga mangal va qozon, tayyor menyuli oshxona, 6 gektarda sayr zonalari, bolalar maydonchasi va terrasadan Chimyon panoramasi. Yaqinida tog' marshrutlari, ot minish va kanat yo'llari.",
      en: "🎯 On the grounds — the pool, BBQ grill and kazan to rent, a kitchen with a ready-made menu, walking areas across six hectares, a kids playground, and the Chimgan panorama from your terrace. Mountain trails, horse rides, and cable cars are nearby.",
    },
  },

  // ── Winter ──────────────────────────────────────────────
  {
    id: "winter",
    keywords: ["зим", "снег", "тюбинг", "лыж", "санки", "qish", "qor", "winter", "snow", "ski", "tubing", "sledding"],
    answer: {
      ru: "❄️ Работаем круглый год. В шале тёплый пол, в глэмпинге кондиционер с обогревом, из панорамного окна — снежные вершины Чимгана. Кухня работает, мангал и казан можно арендовать. Снежный сезон обычно с декабря по март — точные условия зависят от погоды, лучше уточнить заранее.",
      uz: "❄️ Yil davomida ishlaymiz. Shaleda issiq pol, glempingda isitishli konditsioner, panoramali derazadan — Chimyonning qorli cho'qqilari. Oshxona ishlaydi, mangal va qozonni ijaraga olish mumkin. Qor mavsumi odatda dekabrdan martgacha — aniq sharoitlar ob-havoga bog'liq, oldindan aniqlashtirish yaxshiroq.",
      en: "❄️ We're open year-round. Heated floors in the chalets, air conditioning with heating in the glamping cabins, and the snowy Chimgan peaks through the panoramic window. The kitchen runs as usual and a BBQ grill or kazan can be rented. Snow season runs roughly December through March — exact conditions depend on the weather, best to check ahead.",
    },
  },

  // ── Events / banquets ───────────────────────────────────
  {
    id: "events",
    keywords: ["мероприят", "банкет", "праздник", "корпоратив", "свадьб", "tadbir", "bayram", "to'y", "korporativ", "event", "banquet", "party", "wedding", "corporate"],
    answer: {
      ru: "🎉 Небольшие семейные и корпоративные форматы возможны: несколько домиков под группу, кухня с предзаказом меню, гриль-зона и активности — комбинируем под программу. Свяжитесь с администратором, обсудим детали.",
      uz: "🎉 Kichik oilaviy va korporativ tadbirlar o'tkazish mumkin: guruh uchun bir nechta uycha, oshxonada oldindan buyurtma qilinadigan menyu, gril zonasi va faol dam olish — hammasini dasturingizga moslashtiramiz. Administrator bilan bog'laning — tafsilotlarni muhokama qilamiz.",
      en: "🎉 Small family and corporate formats work: several cabins for the group, the kitchen with a pre-ordered menu, the grill area, and activities — combined to fit your program. Contact the administrator to discuss details.",
    },
  },

  // ── Day visit ───────────────────────────────────────────
  {
    id: "dayvisit",
    keywords: ["днем", "дневной", "на день", "без ночевки", "без проживания", "kunduzi", "kunlik", "yashamasdan", "day visit", "without stay", "without overnight", "just visit"],
    answer: {
      ru: "☀️ Дневной отдых с арендой топчана мы больше не проводим — комплекс работает как курорт с проживанием: глэмпинг A-frame и шале. Без ночёвки можно только бассейн на день (летний сезон, без лимита гостей): будни 100 000 сум, выходные 200 000 сум с человека. Заявка — формой на странице бассейна. Всё остальное на территории — для гостей, которые остановились у нас.",
      uz: "☀️ Topchan ijarasi bilan kunlik dam olish endi yo'q — majmua mehmonlar tunab qoladigan kurort sifatida ishlaydi: A-frame glemping va shale. Tunamasdan faqat basseyn — bir kunga (yozgi mavsum, mehmonlar soni cheklanmagan): ish kunlari kishi boshiga 100 000 so'm, dam olish kunlari 200 000 so'm. Ariza — basseyn sahifasidagi shakl orqali. Hududdagi qolgan hamma narsa — bizda tunab qolgan mehmonlar uchun.",
      en: "☀️ We no longer run day visits with topchan rental — the property operates as a resort with overnight stays: A-frame glamping and chalets. The only thing bookable without staying over is the pool for a day (summer season, any group size): 100 000 UZS per person on weekdays, 200 000 UZS at weekends. Everything else on the grounds is for guests staying with us.",
    },
  },

  // ── Parking ─────────────────────────────────────────────
  {
    id: "parking",
    keywords: ["парковка", "машина", "стоянка", "avtoturargoh", "mashina", "parking", "car"],
    answer: {
      ru: "🅿️ На территории есть бесплатная парковка для гостей — у коттеджей и общая на въезде. Также доступны места для зарядки электромобилей.",
      uz: "🅿️ Hududda mehmonlar uchun bepul avtoturargoh bor — uychalar yonida, shuningdek kirish joyida umumiy turargoh. Elektromobillarni zaryadlash joylari ham mavjud.",
      en: "🅿️ Free guest parking is available — by the cottages and a shared lot at the entrance. EV charging spots are also available.",
    },
  },

  // ── Wi-Fi ───────────────────────────────────────────────
  {
    id: "wifi",
    keywords: ["wifi", "wi-fi", "вайфай", "интернет", "internet"],
    answer: {
      ru: "📶 Wi-Fi работает на территории. Подключение бесплатное для всех гостей.",
      uz: "📶 Wi-Fi hudud bo'ylab ishlaydi. Barcha mehmonlar uchun ulanish bepul.",
      en: "📶 Wi-Fi is available across the territory. Free for all guests.",
    },
  },

  // ── Contact ─────────────────────────────────────────────
  {
    id: "contact",
    keywords: ["контакт", "телефон", "номер", "позвонить", "связаться", "telefon", "raqam", "aloqa", "contact", "phone", "call", "number"],
    answer: {
      ru: `📞 Свяжитесь с нами:\n• Телефон: ${contacts.phone}\n• WhatsApp: ${contacts.whatsapp}\n• Telegram: ${contacts.telegram}\n• Instagram: ${contacts.instagram}\n• Email: ${contacts.email}\n\nРаботаем ежедневно ${contacts.schedule.ru}.`,
      uz: `📞 Biz bilan bog'laning:\n• Telefon: ${contacts.phone}\n• WhatsApp: ${contacts.whatsapp}\n• Telegram: ${contacts.telegram}\n• Instagram: ${contacts.instagram}\n• Email: ${contacts.email}\n\nHar kuni ishlaymiz. ${contacts.schedule.uz}.`,
      en: `📞 Get in touch:\n• Phone: ${contacts.phone}\n• WhatsApp: ${contacts.whatsapp}\n• Telegram: ${contacts.telegram}\n• Instagram: ${contacts.instagram}\n• Email: ${contacts.email}\n\nOpen daily, ${contacts.schedule.en}.`,
    },
  },

  // ── Schedule ────────────────────────────────────────────
  {
    id: "schedule",
    keywords: ["график", "режим", "работа", "часы", "когда работает", "ish vaqti", "soat", "schedule", "hours", "open", "working hours"],
    answer: {
      ru: `🕒 Работаем круглый год, ${contacts.schedule.ru.toLowerCase()}. Высота 1700 м, в 45 минутах от Ташкента.`,
      uz: `🕒 Yil davomida ishlaymiz, ${contacts.schedule.uz.toLowerCase()}. Balandlik 1700 m, Toshkentdan 45 daqiqada.`,
      en: `🕒 Open year-round, ${contacts.schedule.en.toLowerCase()}. 1,700 m altitude, 45 minutes from Tashkent.`,
    },
  },

  // ── Thanks ──────────────────────────────────────────────
  {
    id: "thanks",
    keywords: ["спасибо", "благодарю", "rahmat", "tashakkur", "thank", "thanks", "cheers"],
    answer: {
      ru: "🙏 Пожалуйста! Если будут ещё вопросы — пишите, всегда рад помочь.",
      uz: "🙏 Arzimaydi! Yana savollar bo'lsa — yozing, har doim yordam berishdan xursandman.",
      en: "🙏 You're welcome! If you have more questions — just ask, happy to help.",
    },
  },
];

// Quick-reply chips shown above the input
export const quickReplies: Record<"ru" | "uz" | "en", { label: string; id: string }[]> = {
  ru: [
    { label: "🏡 Коттеджи", id: "cottage" },
    { label: "⛺ Глэмпинг", id: "glamping" },
    { label: "💰 Цены", id: "price" },
    { label: "📅 Как забронировать", id: "booking" },
    { label: "📍 Где находится", id: "location" },
    { label: "🎯 Активности", id: "activities" },
    { label: "🍽️ Ресторан", id: "restaurant" },
    { label: "📞 Контакты", id: "contact" },
  ],
  uz: [
    { label: "🏡 Shale", id: "cottage" },
    { label: "⛺ Glemping", id: "glamping" },
    { label: "💰 Narxlar", id: "price" },
    { label: "📅 Bron qilish", id: "booking" },
    { label: "📍 Qayerda", id: "location" },
    { label: "🎯 Faol dam olish", id: "activities" },
    { label: "🍽️ Restoran", id: "restaurant" },
    { label: "📞 Aloqa", id: "contact" },
  ],
  en: [
    { label: "🏡 Cottages", id: "cottage" },
    { label: "⛺ Glamping", id: "glamping" },
    { label: "💰 Prices", id: "price" },
    { label: "📅 How to book", id: "booking" },
    { label: "📍 Location", id: "location" },
    { label: "🎯 Activities", id: "activities" },
    { label: "🍽️ Restaurant", id: "restaurant" },
    { label: "📞 Contact", id: "contact" },
  ],
};

// Fallback when nothing matched
export const fallback: AssistantAnswer = {
  ru: `🤔 Не уверен, что понял точно. Уточните вопрос или напишите администратору напрямую:\n\n• WhatsApp: ${contacts.whatsapp}\n• Telegram: ${contacts.telegram}\n• Телефон: ${contacts.phone}\n\nАдминистратор ответит в ближайшее время.`,
  uz: `🤔 Aniq tushunganimga ishonchim yo'q. Savolingizni aniqlashtiring yoki administratorga to'g'ridan-to'g'ri yozing:\n\n• WhatsApp: ${contacts.whatsapp}\n• Telegram: ${contacts.telegram}\n• Telefon: ${contacts.phone}\n\nAdministrator tez orada javob beradi.`,
  en: `🤔 I'm not sure I caught that. Try rephrasing or message the administrator directly:\n\n• WhatsApp: ${contacts.whatsapp}\n• Telegram: ${contacts.telegram}\n• Phone: ${contacts.phone}\n\nThe administrator will reply shortly.`,
};

/**
 * Normalize text for matching: lowercase, strip diacritics & punctuation.
 */
function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // strip diacritics
    .replace(/[^a-zа-яёўғҳқ0-9\s'-]/giu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Find the best matching knowledge entry for a user's question.
 * Simple keyword-overlap scoring; returns null if no keyword matches.
 */
export function matchKnowledge(userText: string): KnowledgeEntry | null {
  const normalized = normalize(userText);
  if (!normalized) return null;

  let best: { entry: KnowledgeEntry; score: number } | null = null;

  for (const entry of knowledge) {
    let score = 0;
    for (const kw of entry.keywords) {
      const nk = normalize(kw);
      if (!nk) continue;
      if (normalized.includes(nk)) {
        // Longer keywords are more specific — weight them higher
        score += nk.length;
      }
    }
    if (score > 0 && (!best || score > best.score)) {
      best = { entry, score };
    }
  }

  return best?.entry ?? null;
}

export function findById(id: string): KnowledgeEntry | null {
  return knowledge.find((e) => e.id === id) ?? null;
}
