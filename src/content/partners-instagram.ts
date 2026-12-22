export const instagramReportHref = "/ru/partners/instagram";

/**
 * Два снимка Instagram Insights, каждый за скользящие 90 дней. Текущий день
 * Insights не учитывает, поэтому снимок на 22 декабря — это 23 сентября – 21 декабря.
 */
export const instagramSnapshot = {
  date: "22 декабря 2026",
  period: "23 сентября – 21 декабря 2026",
  views: "16,3 млн",
  /** Точное число просмотров. */
  viewsExact: 16_286_864,
  reelsViews: "≈ 12,6 млн",
  /** Доли в процентах: Reels, Stories, публикации. */
  viewShares: [77.1, 22.9, 0],
  interactionShares: [96.9, 2.9, 0.2],
  nonFollowerViews: 86.6,
  nonFollowerInteractions: 56,
  interactions: "900 570",
  viewers: "1 533 781",
  engaged: "360 086",
  profileActions: "236 995",
  profileVisits: "227 527",
  linkClicks: "9 468",
  followers: "50 066",
};

/** Дата снимка, с которым сравниваем, и дата показателей отдельных Reels. */
export const previousSnapshotDate = "20 ноября 2026";

/**
 * Как сравниваются два 90-дневных окна. Окно сдвинулось на 32 дня: 58 дней общие,
 * поэтому рост просмотров — разница между 32 новыми и 32 выбывшими днями.
 */
export const WINDOWS = {
  before: "22 августа – 19 ноября 2026",
  now: "23 сентября – 21 декабря 2026",
  left: "22 августа – 22 сентября",
  common: "23 сентября – 19 ноября",
  added: "20 ноября – 21 декабря",
  shiftDays: 32,
  commonDays: 58,
};

export const instagramGrowth = [
  { label: "Просмотры", before: 10_698_117, now: 16_286_864 },
  { label: "Зрители", before: 1_130_983, now: 1_533_781 },
  { label: "Взаимодействия", before: 632_561, now: 900_570 },
  { label: "Вовлечённые аккаунты", before: 270_060, now: 360_086 },
  { label: "Посещения профиля", before: 163_680, now: 227_527 },
  { label: "Нажатия на внешние ссылки", before: 7_391, now: 9_468 },
].map((m) => ({ ...m, pct: Math.round((m.now / m.before - 1) * 100) }));

export const GROWTH_OUTLOOK = {
  title: "Узнаваемость курорта растёт от периода к периоду",
  text: "Мы ждём, что рост продолжится: контента станет больше, развлечений на курорте — тоже, а вместе с ними вырастет и число посещений. Бренд, который приходит сейчас, растёт вместе с курортом.",
};

export type ReelCategory = "tubing" | "bloggers" | "territory";

export type Reel = {
  category: ReelCategory;
  author: string;
  id: string;
  day: string;
  views: number;
  likes: number;
  comments: number;
  /** null — показатель не был виден в снимке. */
  reposts: number | null;
  shares: number;
  /** Просмотры этого же ролика на 20 ноября 2026, если он был в прошлой подборке. */
  viewsNov?: number;
};

export const REEL_CATEGORIES: { key: ReelCategory; title: string; text: string }[] = [
  { key: "tubing", title: "Тюбинг", text: "Движение и живые эмоции. Эта тема собирает больше всего просмотров в подборке." },
  { key: "territory", title: "Атмосфера и территория", text: "Горы, домики и настроение курорта. Такие ролики помогают решить, куда поехать." },
  { key: "bloggers", title: "Лайфстайл и блогеры", text: "Личные истории авторов. Каждый знакомит с курортом свою аудиторию." },
];

/** 33 ролика, опубликованные 30 октября – 19 декабря. Публичные счётчики на 22 декабря 2026 (данные управляющего). */
export const REELS: Reel[] = [
  { category: "tubing", author: "madina_zayniddinova_", id: "DfesvTbojlR", day: "8 ноя.", views: 4_300_000, likes: 82_500, comments: 1_774, reposts: 4_196, shares: 39_000, viewsNov: 3_300_000 },
  { category: "tubing", author: "nargizanurmukham", id: "DfhPdMJC2q4", day: "9 ноя.", views: 769_000, likes: 7_872, comments: 304, reposts: 460, shares: 7_617 },
  { category: "tubing", author: "didi_maryam_2", id: "DfWmFdKohgB", day: "5 ноя.", views: 373_000, likes: 8_721, comments: 223, reposts: 541, shares: 27_600, viewsNov: 325_000 },
  { category: "tubing", author: "umaya__sayfizadaa", id: "DgU4pUlMwP_", day: "29 ноя.", views: 302_000, likes: 4_317, comments: 168, reposts: 222, shares: 4_272 },
  { category: "tubing", author: "life.chimgan", id: "DgxKoBEorGt", day: "10 дек.", views: 241_000, likes: 11_900, comments: 69, reposts: 351, shares: 4_749 },
  { category: "tubing", author: "ni.gora2056", id: "DffWd5zqnJO", day: "8 ноя.", views: 233_000, likes: 4_501, comments: 109, reposts: 220, shares: 3_114 },
  { category: "tubing", author: "nargizanurmukham", id: "DgAU6lvCp0o", day: "21 ноя.", views: 121_000, likes: 3_012, comments: 229, reposts: 147, shares: 7_256 },
  { category: "tubing", author: "chimgandarbaza", id: "DgaAovCo8Sq", day: "1 дек.", views: 87_000, likes: 1_420, comments: 34, reposts: 60, shares: 1_403 },
  { category: "tubing", author: "chimgandarbaza", id: "Dg2Ot4Uo76w", day: "13 дек.", views: 79_000, likes: 769, comments: 14, reposts: 28, shares: 1_072 },
  { category: "tubing", author: "chimgandarbaza", id: "DgrPioAOaZZ", day: "8 дек.", views: 61_000, likes: 706, comments: 21, reposts: 21, shares: 1_669 },
  { category: "tubing", author: "chimgandarbaza", id: "DgVPeB6ojMy", day: "29 ноя.", views: 34_000, likes: 355, comments: 7, reposts: 16, shares: 576 },
  { category: "bloggers", author: "dr.genetik_yoqutxon", id: "Df2W-EHOxhB", day: "17 ноя.", views: 362_000, likes: 15_600, comments: 104, reposts: 998, shares: 8_534, viewsNov: 320_000 },
  { category: "bloggers", author: "nigora_s_kitchen", id: "DfzZBOwsJpc", day: "18 ноя.", views: 147_000, likes: 2_168, comments: 63, reposts: 86, shares: 3_428 },
  { category: "bloggers", author: "sumayya_ruqayya_aliya", id: "DgRf4-LitLO", day: "28 ноя.", views: 98_000, likes: 1_932, comments: 93, reposts: 75, shares: 1_178 },
  { category: "bloggers", author: "yulduzxonim_", id: "DgPClsohQwd", day: "27 ноя.", views: 94_000, likes: 273, comments: 40, reposts: 18, shares: 372 },
  { category: "bloggers", author: "dacha.gacha", id: "DgCvZe8NGik", day: "22 ноя.", views: 56_000, likes: 733, comments: 59, reposts: 43, shares: 1_095 },
  { category: "bloggers", author: "nargizanurmukham", id: "Df9l4NziglG", day: "20 ноя.", views: 43_000, likes: 728, comments: 112, reposts: 29, shares: 829 },
  { category: "bloggers", author: "mokhina1987", id: "DgWu48duuGr", day: "30 ноя.", views: 40_000, likes: 338, comments: 28, reposts: 11, shares: 20 },
  { category: "bloggers", author: "dr.genetik_yoqutxon", id: "Dg9UaJEojMY", day: "16 дек.", views: 32_000, likes: 578, comments: 65, reposts: 12, shares: 590 },
  { category: "bloggers", author: "kayumova___sevinch", id: "Df_8ynNRI19", day: "21 ноя.", views: 22_000, likes: 292, comments: 28, reposts: 8, shares: 11 },
  { category: "territory", author: "didi_maryam_2", id: "DfR3oN5orDL", day: "3 ноя.", views: 2_900_000, likes: 54_600, comments: 9_636, reposts: 5_059, shares: 121_000, viewsNov: 2_500_000 },
  { category: "territory", author: "chimgandarbaza", id: "DfOVSoYIjWs", day: "2 ноя.", views: 292_000, likes: 5_161, comments: 324, reposts: 176, shares: 6_845, viewsNov: 217_000 },
  { category: "territory", author: "chimgandarbaza", id: "DfNK6kNNV6h", day: "1 ноя.", views: 266_000, likes: 1_748, comments: 34, reposts: 12, shares: 1_468, viewsNov: 248_000 },
  { category: "territory", author: "chimgandarbaza", id: "DghSVKkOGzh", day: "4 дек.", views: 243_000, likes: 5_019, comments: 30, reposts: 41, shares: 3_173 },
  { category: "territory", author: "chimgandarbaza", id: "Dge_nNeOfa3", day: "4 дек.", views: 221_000, likes: 3_172, comments: 77, reposts: 106, shares: 3_117 },
  { category: "territory", author: "chimgandarbaza", id: "DfNQqortDlg", day: "2 ноя.", views: 203_000, likes: 2_361, comments: 79, reposts: 73, shares: 3_171 },
  { category: "territory", author: "chimgandarbaza", id: "DhIWQ7HIIeH", day: "19 дек.", views: 202_000, likes: 4_179, comments: 40, reposts: null, shares: 3_775 },
  { category: "territory", author: "chimgandarbaza", id: "Dg4jkrstMqe", day: "13 дек.", views: 194_000, likes: 4_871, comments: 48, reposts: 353, shares: 2_568 },
  { category: "territory", author: "chimgandarbaza", id: "DfSWwc3tgrp", day: "3 ноя.", views: 170_000, likes: 2_385, comments: 66, reposts: 49, shares: 1_997 },
  { category: "territory", author: "dacha_egasi", id: "DfIHQ2rPcWQ", day: "30 окт.", views: 139_000, likes: 2_225, comments: 99, reposts: 156, shares: 3_807 },
  { category: "territory", author: "chimgandarbaza", id: "DfJQOAgIocm", day: "31 окт.", views: 130_000, likes: 1_374, comments: 57, reposts: 24, shares: 754, viewsNov: 129_000 },
  { category: "territory", author: "chimgandarbaza", id: "Dg64kMayMEi", day: "15 дек.", views: 108_000, likes: 1_562, comments: 60, reposts: 31, shares: 1_386 },
  { category: "territory", author: "chimgandarbaza", id: "DgktViLumg5", day: "6 дек.", views: 96_000, likes: 1_060, comments: 6, reposts: 39, shares: 985 },
];

export const RESORT_ACCOUNT = "chimgandarbaza";
export const sumViews = (reels: Reel[]) => reels.reduce((sum, reel) => sum + reel.views, 0);
