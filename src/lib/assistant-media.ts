import { rooms } from "@/content/rooms";
import { resortImages } from "@/content/images";
import { contacts } from "@/content/contacts";
import { STORY_GROUPS } from "@/content/restaurant-media";
import { resolveRoom } from "@/lib/rooms-live";
import type { OverrideData } from "@/lib/site-overrides";
import { toOldUzbek } from "@/lib/uz-alphabet";
import { chaletVideos, glampingVideos, tubingVideos, type VideoClip } from "@/content/videos";

/**
 * Фото и локация для Telegram-консьержа @ChimganDarbazaChatBot.
 *
 * Гость в мессенджере спрашивает «скиньте фото шале» и «киньте локацию» чаще,
 * чем про цены. Модели это не поручаем: она не умеет слать картинки, а фото
 * юрты, которых ещё нет, могла бы и «найти». Поэтому намерение узнаёт код, а
 * кадры берутся из той же библиотеки, что и страницы сайта: галерея домика —
 * с правками оператора из /admin/nomera ([[room-gallery-admin-override]]),
 * территория и горка — фотографии из content/images.ts. Только фото, без
 * визуализаций.
 */

const SITE = "https://chimgandarbaza.uz";

export type PhotoSet = "glamping" | "cottage" | "yurt" | "territory" | "tubing" | "restaurant";
export type Lang = "ru" | "uz" | "en";
export type Photo = { url: string; caption: string };

/** Территория и виды — снаружи, разные зоны, без бассейна и топчанов (закрыты до сезона). */
const TERRITORY: (keyof typeof resortImages)[] = [
  "galTerritoryPanorama",
  "mountainRidge",
  "aframeLawnPines",
  "chaletRowMountains",
  "chaletPathTrees",
  "chaletDuskFacade",
  "galMountainView",
  "galKidsSwing",
  "tubingDuskValley",
];

const TUBING: (keyof typeof resortImages)[] = [
  "tubingTwoLanes",
  "tubingTubeStart",
  "tubingTrackTop",
  "tubingDuskTrack",
  "tubingDuskRider",
  "tubingDuskFamily",
  "tubingTubesStacked",
  "tubingDuskCurve",
];

/**
 * Ресторан «Сазанчик» — кадры из его роликов в Instagram, те же, что в историях
 * страницы /restaurant: зал, бар, терраса, завтрак, блюда, вход.
 */
const RESTAURANT = [
  "hall-mountain-windows",
  "hall-stone-wall",
  "bar",
  "terrace",
  "breakfast-hot",
  "breakfast-drinks",
  "lagman",
  "greek-salad",
  "lula-kebab",
  "facade",
];

export const SET_TITLE: Record<PhotoSet, Record<Lang, string>> = {
  glamping: { ru: "Глэмпинг A-frame", uz: "Glemping A-frame", en: "A-frame glamping" },
  cottage: { ru: "Шале", uz: "Şale", en: "Chalet" },
  yurt: { ru: "Юрта", uz: "Yurta", en: "Yurt" },
  territory: { ru: "Территория", uz: "Hudud", en: "Grounds" },
  tubing: { ru: "Тюбинг-горка", uz: "Tyubing tepaligi", en: "Tubing hill" },
  restaurant: { ru: "Ресторан «Сазанчик»", uz: "«Sazanchik» restorani", en: "Sazanchik restaurant" },
};

const ALBUM_NOTE: Record<PhotoSet, Record<Lang, string>> = {
  glamping: { ru: "снаружи и внутри", uz: "taşqaridan va içkaridan", en: "outside and inside" },
  cottage: { ru: "снаружи и внутри", uz: "taşqaridan va içkaridan", en: "outside and inside" },
  // Снимка юрты снаружи нет (фото владельца 10.12.2026 — интерьер и вид с
  // террасы), поэтому не «снаружи и внутри».
  yurt: { ru: "внутри и вид с террасы", uz: "içkaridan va terrasadan manzara", en: "inside and the view from the terrace" },
  territory: { ru: "виды и прогулочные зоны", uz: "manzaralar va sayr zonalari", en: "views and walking areas" },
  tubing: { ru: "днём и вечером в подсветке", uz: "kunduzi va keçqurun yoritilgan", en: "by day and lit up in the evening" },
  restaurant: { ru: "зал, бар, завтрак и блюда", uz: "zal, bar, nonuşta va taomlar", en: "the hall, bar, breakfast and dishes" },
};

function abs(src: string): string {
  return src.startsWith("/") ? SITE + src : src;
}

/** Не больше 10 кадров (предел альбома Telegram) — равномерно по всей галерее, чтобы попали и фасады, и комнаты. */
function spread<T>(list: T[], max = 10): T[] {
  if (list.length <= max) return list;
  const out: T[] = [];
  for (let i = 0; i < max; i++) out.push(list[Math.floor((i * list.length) / max)]);
  return out;
}

/**
 * Кадры набора. Пусто — фото нет: тогда бот так и говорит, а не шлёт чужой
 * домик. Кадр глэмпинга юрте не отдаём никогда — даже если его выберут в
 * панели: гость спросил юрту.
 *
 * Юрте первым идёт кадр карточки (кровать под куполом): снимка снаружи нет,
 * и купол — то, по чему её узнают; в галерее страницы его нет, он в шапке.
 */
export function photosFor(set: PhotoSet, lang: Lang, data: OverrideData): Photo[] {
  if (set === "restaurant") {
    const frames = STORY_GROUPS.flatMap((g) => g.frames);
    return RESTAURANT.map((name) => frames.find((f) => f.src.endsWith(`/${name}.jpg`)))
      .filter((f): f is (typeof frames)[number] => Boolean(f))
      .map((f) => ({ url: abs(f.src), caption: f.alt[lang] ?? f.alt.ru }));
  }
  if (set === "territory" || set === "tubing") {
    const keys = set === "territory" ? TERRITORY : TUBING;
    return keys
      .filter((k) => k in resortImages)
      .map((k) => {
        const img = resortImages[k] as { src: string; alt: Record<Lang, string> };
        return { url: abs(img.src), caption: img.alt[lang] ?? img.alt.ru };
      });
  }
  const room = rooms.find((r) => r.slug === set);
  if (!room) return [];
  let frames = resolveRoom(room, data).gallery;
  if (set === "yurt") {
    const glamping = rooms.find((r) => r.slug === "glamping");
    const taken = new Set(glamping ? resolveRoom(glamping, data).gallery.map((f) => f.src) : []);
    frames = frames.filter((f) => !taken.has(f.src) && !/aframe/.test(f.src));
    const card = resortImages[room.image];
    if (frames.length && !frames.some((f) => f.src === card.src)) frames = [card, ...frames];
  }
  return spread(frames).map((f) => ({ url: abs(f.src), caption: f.alt[lang] ?? f.alt.ru }));
}

/**
 * Подпись под альбомом: что это. Без ссылки на страницу сайта — бот в Telegram
 * справочная, а не путь на сайт (владелец, 09.12.2026).
 */
export function albumCaption(set: PhotoSet, lang: Lang): string {
  return `${SET_TITLE[set][lang]} — ${ALBUM_NOTE[set][lang]}`;
}

// ── что просит гость ──────────────────────────────────────────────────────────

/** Нижний регистр, ё → е, апострофы — к одному, новая латиница — к старой. */
function norm(text: string): string {
  return toOldUzbek(text.toLowerCase().replace(/ё/g, "е").replace(/[‘’ʻ`]/g, "'"));
}

const PHOTO_RE = /(фото|фотк|снимк|картинк|как выгляд|rasm|surat|\bphotos?\b|\bpics?\b|\bpictures?\b|\bimages?\b|look like)/;
/**
 * «Покажите», «ko'rsating», «show me» — фото, только если показать просят
 * домик или место, а не цены и даты. Прогон 14.12.2026: на «покажите цены»,
 * «Narxlarni ko'rsating», «show me prices» бот после ответа слал альбом из 10 фото.
 */
const SHOW_RE = /(покажите|покажи|ko'rsat|show me)/;
const SHOW_OTHER_RE =
  /(цен|стоим|прайс|дат[аыу]?\b|свобод|брон|наличи|меню|дорог|путь|маршрут|narx|sana|bo'sh|bron|menyu|yo'l|price|rate|date|availab|book|menu|way|route|direction)/;
/** Не просьба прислать фото: «можно фотографироваться», «фотосессия». */
const NOT_PHOTO_RE = /(фотографир|фотосесс|фотограф[ауе]?\b|photo ?shoot|photographer|suratga tush)/;

const SET_RE: [PhotoSet, RegExp][] = [
  ["glamping", /(глэмп|глемп|glamp|glemp|a-?frame|а-?фрейм|шалаш)/],
  ["cottage", /(шале|chalet|shale|коттедж|cottage)/],
  ["yurt", /(юрт|yurt|o'tov)/],
  ["tubing", /(тюбинг|горк|tubing|tyubing|tepalik|slide)/],
  ["restaurant", /(ресторан|сазанчик|меню|menu|menyu|кафе|столов|кухн|блюд|завтрак|обед|ужин|restoran|sazanchik|oshxona|nonushta|taom|restaurant|cafe|food|dish|breakfast|dinner|lunch)/],
  ["territory", /(территори|снаружи|окрестн|природ|пейзаж|hudud|tashqari|manzara|territory|grounds|outside|outdoor|exterior|scenery|view)/],
];

/**
 * Гость просит фото: какие наборы. [] — фото просит, но не сказал чего
 * (тогда бот присылает подборку и кнопки выбора). null — фото не просит.
 */
export function photoRequest(text: string): PhotoSet[] | null {
  const t = norm(text);
  if (NOT_PHOTO_RE.test(t)) return null;
  const sets = SET_RE.filter(([, re]) => re.test(t)).map(([set]) => set);
  if (PHOTO_RE.test(t)) return sets;
  return SHOW_RE.test(t) && (sets.length > 0 || !SHOW_OTHER_RE.test(t)) ? sets : null;
}

/**
 * Видео — как у менеджера: на «видео есть?», «скиньте видео шале» он присылал
 * ролик домика. Ролики — те же, что на страницах домиков и тюбинга
 * (content/videos.ts), до 20 МБ — Telegram сам забирает их по ссылке.
 */
const VIDEO_RE = /(видео|видос|ролик|обзор(?!н)|video|vidyo|videolar)/;
/** «Есть видеонаблюдение?», «можно снимать видео?» — не просьба прислать ролик. */
const NOT_VIDEO_RE = /(видеонаблюд|видеокамер|видеосъ[её]м|видеограф|сним\S* (на )?видео|video ?kuzat|videograf|surveillance|cctv|videographer|filming)/;

/** Гость просит видео: каких домиков или мест; [] — не сказал чего. null — видео не просит. */
export function videoRequest(text: string): PhotoSet[] | null {
  const t = norm(text);
  if (!VIDEO_RE.test(t) || NOT_VIDEO_RE.test(t)) return null;
  return SET_RE.filter(([, re]) => re.test(t)).map(([set]) => set);
}

export type Video = { url: string; caption: string };

const VIDEOS: Partial<Record<PhotoSet, VideoClip[]>> = {
  cottage: chaletVideos,
  glamping: glampingVideos,
  // Вся трасса от первого лица — единственный ролик, где видна сама горка.
  tubing: tubingVideos.filter((v) => v.key === "tubing-4"),
};

/** Ролики набора; [] — видео нет (юрта, ресторан, территория) — тогда бот шлёт фото. */
export function videosFor(set: PhotoSet, lang: Lang): Video[] {
  return (VIDEOS[set] ?? []).map((v) => ({ url: abs(v.src), caption: `${v.title[lang] ?? v.title.ru} — ${v.caption[lang] ?? v.caption.ru}` }));
}

export function hasVideo(set: PhotoSet): boolean {
  return (VIDEOS[set] ?? []).length > 0;
}

/** Гость просит локацию, адрес или маршрут. */
/**
 * «Где находится ресторан?», «restoran qayerda?» — про место на территории, а
 * не про дорогу к курорту: точку на карте курорта на это не шлём (прогон
 * 14.12.2026). Слова «локация», «адрес», «как доехать» — всё равно дорога.
 */
const ON_SITE_RE =
  /(ресторан|сазанчик|кафе|тюбинг|горк|бассейн|парковк|стоянк|ресепшн|ресепшен|рецепц|туалет|(?:^|[^а-я])душ|мангал|топчан|магазин|аптек|банкомат|заправк|restoran|tyubing|basseyn|hojatxona|do'kon|restaurant|pool|parking|reception|toilet|shop|store|atm)/;
const WHERE_RE = /(где (вы|ваш|находит|находят|расположен|это)|qayerda|where is (it|the resort|chimgan darbaza)|where are you)/;
/** «Адрес почты», «email address» — не дорога. */
const NOT_ADDRESS_RE = /(адрес\S* (электрон\S* )?(почт|email|e-mail|сайт)|email address|e-mail address|pochta manzil|elektron manzil)/;

export function locationRequest(text: string): boolean {
  const t = norm(text);
  if (NOT_ADDRESS_RE.test(t)) return false;
  const explicit =
    /(локаци|лакаци|локоци|лакоци|локацыя|геолок|геолак|геопоз|координат|адрес|как (до ?ехать|добраться|проехать)|как (вас )?найти( вас)?[\s?!.]*$|маршрут|навигатор|на карте|яндекс ?карт|гугл ?карт|(^|\s)локу(\s|$)|скин\S* точку|покаж\S* (дорог|путь))/.test(t) ||
    /(lokatsiya|lokasiya|lokatsiy|lakatsiya|lakasiya|manzil|qanday (borish|boriladi|boramiz|yetib)|xarita|joylashuv|geolokatsiya)/.test(t) ||
    /(location|address|how (do i|to|can i) get|directions|\broute\b|google maps|yandex|coordinates|\bgps\b|\bmap\b)/.test(t);
  return explicit || (WHERE_RE.test(t) && !ON_SITE_RE.test(t));
}

/**
 * Только просьба о фото или локации, без вопроса о ценах и датах: тогда ИИ не
 * нужен — квота общая с сайтом, а ответ «вот фото» модели ничего не добавит.
 */
export function onlyMediaRequest(text: string): boolean {
  const t = norm(text);
  if (t.length > 70 || /\d/.test(t)) return false;
  return !/(цен|стоим|сколько|свобод|брон|дат[аыу]|ноч|можно ли|работает|меню|menu|menyu|narx|qancha|bo'sh|bron|sana|price|cost|how much|free|book|available|night|\?.+\?)/.test(t);
}

// ── локация ──────────────────────────────────────────────────────────────────

export function coordinates(): { latitude: number; longitude: number } {
  const [lat, lon] = contacts.mapCoordinates.split(",").map((s) => Number(s.trim()));
  return { latitude: lat, longitude: lon };
}

export const LOCATION_TEXT: Record<Lang, string> = {
  ru: "📍 CHIMGAN DARBAZA — от центра Ташкента на машине 45 минут – 1,5 часа, смотря по пробкам; направление Чарвак / Чимган, высота 1700 м. Точка на карте — выше, маршрут — кнопками ниже.",
  uz: "📍 CHIMGAN DARBAZA — Toşkent markazidan maşinada 45 daqiqadan 1,5 soatgaça, yöldagi tirbandlikka qarab; Çorvoq / Çimyon yönalişi, 1700 m balandlikda. Xaritadagi nuqta — yuqorida, yönalişni quyidagi tugmalar oçadi.",
  en: "📍 CHIMGAN DARBAZA — 45 minutes to 1.5 hours by car from central Tashkent, depending on traffic; towards Charvak / Chimgan, at 1,700 m. The pin is above; the buttons below open the route.",
};

export const MAP_BUTTONS: Record<Lang, { yandex: string; google: string }> = {
  ru: { yandex: "🗺 Яндекс Карты", google: "🗺 Google Карты" },
  uz: { yandex: "🗺 Yandex xaritalar", google: "🗺 Google xaritalar" },
  en: { yandex: "🗺 Yandex Maps", google: "🗺 Google Maps" },
};

export function mapKeyboard(lang: Lang) {
  return {
    inline_keyboard: [
      [
        { text: MAP_BUTTONS[lang].yandex, url: contacts.yandexMapsUrl },
        { text: MAP_BUTTONS[lang].google, url: contacts.googleMapsUrl },
      ],
    ],
  };
}