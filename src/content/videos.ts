import type { LocalizedString } from "./types";

/**
 * Real footage from the property, shot on 2026-08-03.
 *
 * The source clips were 4K HEVC in a .MOV container — which plays on Safari
 * and nowhere else that matters — so they are transcoded to H.264 720×1280 MP4
 * with a poster frame each, and served from the server's own store rather
 * than the repo.
 *
 * CAPTIONS DESCRIBE WHAT IS ACTUALLY IN EACH CLIP. Four of the five are the
 * pool, the cabins and the bungalows; only `tubing-4` is the slide itself.
 * Labelling a pool clip as the tubing run would be the same mistake the image
 * registry already had to be rescued from.
 */

// Путь, а не полный адрес: файлы отдаёт тот же домен, что и страницу, и
// видео одинаково работает на обоих (сайт и панель). До 15.09.2026 здесь был
// адрес Vercel Blob — хранилище переехало на диск сервера.
const BASE = "/blob/video";

export type VideoClip = {
  key: string;
  /** Full 720x1280 clip with sound — fetched only when a card is opened. */
  src: string;
  /**
   * 400px-wide silent encode for the rail.
   *
   * The rail used to autoplay `src`, all 37 MB of it across five files, which is
   * why only one clip at a time was ever allowed to run — and why the other four
   * cards sat there as frozen posters looking broken. A card is ~280px wide, so
   * a 720p master was never the right file for it.
   *
   * The five previews come to 5.4 MB (426 KB to 2.8 MB each — the track clip is
   * the long one), against 37 MB for the masters. See scripts/make-video-previews.js.
   */
  previewSrc: string;
  poster: string;
  /** Portrait, from an iPhone held upright. */
  ratio: "9/16";
  title: LocalizedString;
  caption: LocalizedString;
};

/** The slide itself, first — it is the only clip that shows the product. */
export const tubingVideos: VideoClip[] = [
  {
    key: "tubing-4",
    src: `${BASE}/tubing-4.mp4`,
    previewSrc: `${BASE}/tubing-4-preview.mp4`,
    poster: `${BASE}/tubing-4.jpg`,
    ratio: "9/16",
    title: { ru: "Спуск от первого лица", uz: "Birinchi shaxs ko'zi bilan", en: "The run, first person" },
    caption: {
      ru: "Вся трасса сверху донизу — так это выглядит с ватрушки",
      uz: "Butun trassa tepadan pastgacha — tyubingdan shunday ko'rinadi",
      en: "The whole track top to bottom, seen from the tube",
    },
  },
  {
    key: "tubing-1",
    src: `${BASE}/tubing-1.mp4`,
    previewSrc: `${BASE}/tubing-1-preview.mp4`,
    poster: `${BASE}/tubing-1.jpg`,
    ratio: "9/16",
    title: { ru: "Бассейн и хребет", uz: "Basseyn va tizma", en: "The pool and the ridge" },
    caption: {
      ru: "Открытый бассейн, шезлонги и горы за домиками",
      uz: "Ochiq basseyn, shezlonglar va uychalar ortidagi tog'lar",
      en: "The outdoor pool, the loungers and the mountains behind the cabins",
    },
  },
  {
    key: "tubing-5",
    src: `${BASE}/tubing-5.mp4`,
    previewSrc: `${BASE}/tubing-5-preview.mp4`,
    poster: `${BASE}/tubing-5.jpg`,
    ratio: "9/16",
    title: { ru: "Бунгало у воды", uz: "Suv bo'yidagi bungalolar", en: "Bungalows by the water" },
    caption: {
      ru: "Те самые бунгало, которые бронируются к бассейну",
      uz: "Basseynga qo'shib bron qilinadigan o'sha bungalolar",
      en: "The bungalows that are booked alongside the pool",
    },
  },
  {
    key: "tubing-3",
    src: `${BASE}/tubing-3.mp4`,
    previewSrc: `${BASE}/tubing-3-preview.mp4`,
    poster: `${BASE}/tubing-3.jpg`,
    ratio: "9/16",
    title: { ru: "Домики на газоне", uz: "Maysazordagi uychalar", en: "Cabins on the lawn" },
    caption: {
      ru: "A-frame глэмпинг и дорожки между домиками",
      uz: "A-frame glemping va uychalar orasidagi yo'lakchalar",
      en: "A-frame glamping and the paths between the cabins",
    },
  },
  {
    key: "tubing-2",
    src: `${BASE}/tubing-2.mp4`,
    previewSrc: `${BASE}/tubing-2-preview.mp4`,
    poster: `${BASE}/tubing-2.jpg`,
    ratio: "9/16",
    title: { ru: "Чимганский хребет", uz: "Chimyon tizmasi", en: "The Chimgan ridge" },
    caption: {
      ru: "Вид, который открывается прямо от домика",
      uz: "To'g'ridan-to'g'ri uychadan ochiladigan manzara",
      en: "The view straight from the cabin",
    },
  },
];

/**
 * The chalet walkthrough, sent by the operator on 2026-08-05 and shown on
 * /nomera/cottage.
 *
 * One clip, not a rail — VideoReel handles a single card fine, and there is
 * exactly one video of this room. The master was 260 MB (1080x1920 at 50 fps,
 * 21 Mbit/s, 98 seconds), which is more than every photograph on the homepage
 * put together and would never have started playing on a mountain connection.
 * scripts/encode-chalet-video.js brings it to 15.3 MB at 720x1280/25fps, with
 * a 2.8 MB silent preview for the card itself — the operator asked for it to
 * be added "чтобы оно грузилось", and that is the part that makes it load.
 */
export const chaletVideos: VideoClip[] = [
  {
    key: "chalet-tour",
    src: `${BASE}/chalet-tour.mp4`,
    previewSrc: `${BASE}/chalet-tour-preview.mp4`,
    poster: `${BASE}/chalet-tour.jpg`,
    ratio: "9/16",
    title: { ru: "Шале внутри", uz: "Shale ichkarisi", en: "Inside the chalet" },
    caption: {
      ru: "Обход целиком: кухня-зал, обе спальни и терраса",
      uz: "To'liq aylanib chiqish: oshxona-zal, ikkala yotoqxona va terrasa",
      en: "The whole walkthrough: kitchen-lounge, both bedrooms and the terrace",
    },
  },
];

/**
 * Two more clips from the tubing hill, sent 2026-08-05. Phone footage,
 * 1072x1904 — encoded to the same 720x1280 rail geometry as the rest.
 */
export const extraTubingVideos: VideoClip[] = [
  {
    key: "tubing-6",
    src: `${BASE}/tubing-6.mp4`,
    previewSrc: `${BASE}/tubing-6-preview.mp4`,
    poster: `${BASE}/tubing-6.jpg`,
    ratio: "9/16",
    title: { ru: "На горке", uz: "Tepalikda", en: "On the hill" },
    caption: {
      ru: "Как проходит спуск с точки зрения гостя",
      uz: "Tushish mehmon ko'zi bilan qanday ko'rinadi",
      en: "The run as a guest sees it",
    },
  },
  {
    key: "tubing-7",
    src: `${BASE}/tubing-7.mp4`,
    previewSrc: `${BASE}/tubing-7-preview.mp4`,
    poster: `${BASE}/tubing-7.jpg`,
    ratio: "9/16",
    title: { ru: "Трасса и подъём", uz: "Trassa va ko'tarilish", en: "The track and the lift" },
    caption: {
      ru: "Подъём обратной тягой — наверх пешком идти не нужно",
      uz: "Tros bilan yuqoriga ko'tarilish — yuqoriga piyoda chiqish shart emas",
      en: "The powered lift — nobody walks back up",
    },
  },
];

/**
 * The A-frame walkthrough, shown on /nomera/glamping.
 *
 * The master was 248 MB of 4K (2160x3840, 49 s). At 720x1280 it is 8.3 MB,
 * with a 1.5 MB silent preview for the card — the difference between a video
 * that plays on a mountain connection and one that never starts.
 */
export const glampingVideos: VideoClip[] = [
  {
    key: "glamping-tour",
    src: `${BASE}/glamping-tour.mp4`,
    previewSrc: `${BASE}/glamping-tour-preview.mp4`,
    poster: `${BASE}/glamping-tour.jpg`,
    ratio: "9/16",
    title: { ru: "Глэмпинг внутри", uz: "Glemping ichkarisi", en: "Inside the A-frame" },
    caption: {
      ru: "Домик A-frame целиком: кровать, санузел и терраса",
      uz: "A-frame uycha to'liqligicha: karavot, hammom va terrasa",
      en: "The whole A-frame: the bed, the bathroom and the terrace",
    },
  },
];
