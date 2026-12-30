#!/usr/bin/env node
/**
 * check-home-photos — один снимок на главной стоит в одной зоне.
 *
 * Владелец смотрел главную с телефона (04.08.2026) и попросил: «что в этой
 * зоне, что в этой зоне — разные фотографии, пусть чтобы дублей не было».
 * Система типов этого не ловит: повторный ключ — правильная программа.
 *
 * Источники читаются текстом, без сборки: это TypeScript, а скрипт должен
 * запускаться голым `node`. Если список не нашёлся или пуст — ошибка, чтобы
 * переезд файла не превратил проверку в пустышку.
 *
 * С 30.12.2026 главная собрана сценами (src/content/scenes.ts). Намеренные
 * повторы внутри неё — не дубли: дверь домика в «Выберите дверь» и вход в него
 * ниже — один и тот же фасад, к которому камера подходит; миниатюры в карточке
 * домика и фото в календаре брони — кнопки, меняющие тот же кадр. Поэтому
 * зона «домики» считается одним набором без повторов.
 *
 *   node scripts/check-home-photos.js
 */

const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const fail = (m) => {
  throw new Error(`check-home-photos: ${m}`);
};

const images = read("src/content/images.ts");
const scenes = read("src/content/scenes.ts");
const marquee = read("src/components/sections/PhotoMarquee.tsx");
const bento = read("src/components/sections/BentoGallery.tsx");
const page = read("src/app/[locale]/page.tsx");

/** Кусок файла от `export const NAME` до конца этого массива. */
function block(src, start, label) {
  const from = src.indexOf(start);
  if (from < 0) fail(`не нашёл ${label}`);
  const rest = src.slice(from);
  const end = rest.search(/^\] ?(as const|satisfies|;)/m);
  if (end < 0) fail(`не нашёл конец ${label}`);
  return rest.slice(0, end);
}

const imageFields = (src, label) => {
  const keys = [...src.matchAll(/\b(?:image|inside): "([A-Za-z0-9]+)"/g)].map((m) => m[1]);
  if (!keys.length) fail(`${label}: пустой список`);
  return keys;
};

function listFrom(src, start, label) {
  const keys = [...block(src, start, label).matchAll(/^\s*"([A-Za-z0-9]+)",/gm)].map((m) => m[1]);
  if (!keys.length) fail(`${label}: пустой список`);
  return keys;
}

const uniq = (keys) => [...new Set(keys)];
const stay = block(scenes, "export const STAY_SCENES", "STAY_SCENES");

/** Летние и зимние кадры сезонных зон на странице одновременно не бывают. */
const seasonal = (season) => ({
  hero: imageFields(
    block(scenes, `export const HERO_SCENES_${season.toUpperCase()}`, `HERO_SCENES_${season}`),
    `первый экран (${season})`,
  ),
  домики: uniq([
    ...[...stay.matchAll(new RegExp(`${season}: \\{ image: "([A-Za-z0-9]+)"`, "g"))].map((m) => m[1]),
    ...imageFields(stay.replace(/^\s*(winter|summer): .*$/gm, ""), "домики"),
  ]),
});

const common = {
  "лента дня": imageFields(block(scenes, "export const DAY_STOPS", "DAY_STOPS"), "лента дня"),
  "бегущая лента": [
    ...listFrom(marquee, "const ROW_A", "PhotoMarquee ROW_A"),
    ...listFrom(marquee, "const ROW_B", "PhotoMarquee ROW_B"),
  ],
  галерея: imageFields(block(bento, "const CELLS", "BentoGallery CELLS"), "галерея"),
  архив: listFrom(images, "export const homeGallery", "homeGallery"),
  "page.tsx": uniq([...page.matchAll(/resortImages\.([A-Za-z0-9]+)/g)].map((m) => m[1])),
};

/** Все ключи — из реестра: опечатка здесь стала бы пустым кадром у гостя. */
const known = new Set([...images.matchAll(/^ {2}([A-Za-z][A-Za-z0-9]*): \{/gm)].map((m) => m[1]));

const errors = [];
for (const season of ["winter", "summer"]) {
  const surfaces = { ...seasonal(season), ...common };
  const owner = new Map();
  console.log(`— ${season}`);
  for (const [zone, keys] of Object.entries(surfaces)) {
    console.log(`${zone.padEnd(14)} ${String(keys.length).padStart(2)}  ${keys.join(", ")}`);
    for (const key of keys) {
      if (!known.has(key)) errors.push(`${key} — нет в images.ts (${zone})`);
      if (owner.has(key)) errors.push(`${key} — ${owner.get(key)} + ${zone} (${season})`);
      else owner.set(key, zone);
    }
  }
  console.log(`${owner.size} разных снимков\n`);
}

/**
 * Лента показывает маленькие копии (stripSrc в PhotoMarquee). Без копии на
 * экране был бы битый кадр — поэтому проверяем их здесь.
 */
for (const key of common["бегущая лента"]) {
  const b = images.match(new RegExp(`^ {2}${key}: \\{([\\s\\S]*?)^ {2}\\},`, "m"));
  const p = b && (b[1].match(/localSrc:\s*"([^"]+)"/) || b[1].match(/src:\s*"([^"]+)"/) || [])[1];
  if (!p) continue;
  const name = p.split("/").pop().replace(/\.(png|webp|jpeg)$/i, ".jpg");
  if (!fs.existsSync(path.join(ROOT, "public/images/resort/strip", name))) {
    errors.push(`${key} — нет strip/${name}, запустите scripts/make-strip-derivatives.js`);
  } else if (!fs.existsSync(path.join(ROOT, "public/images/resort/strip", name.replace(/\.jpg$/, ".avif")))) {
    errors.push(`${key} — нет AVIF для strip/${name}, запустите scripts/make-strip-derivatives.js`);
  }
}

if (errors.length) {
  console.error(`Ошибок: ${errors.length}`);
  for (const e of uniq(errors)) console.error(`  ${e}`);
  process.exit(1);
}
console.log("ok — каждый снимок главной стоит в одной зоне, копии ленты на месте");
