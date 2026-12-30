/**
 * Вертикальные кадры для телефона — сцены «войти внутрь» на главной.
 *
 * Сцена занимает весь экран (object-fit: cover), и на телефоне от лежачего
 * снимка 3:2 видна треть: гость скачивал 220 КБ, а смотрел на 70 — ещё и
 * растянутые, потому что высоты кадра не хватало. Здесь из середины снимка
 * вырезается 2:3 на полную высоту: пиксели те же, лишнего нет. Карточки
 * «Выберите свой домик» берут те же файлы — они тоже вертикальные.
 *
 * Список кадров — из самой сцены (src/content/scenes.ts), пропуск ловит тест
 * home-scenes: у каждого лежачего кадра двери и интерьера есть вырезка.
 *
 *   node scripts/make-stage-phone.js
 */
const sharp = require("sharp");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const OUT = path.join(ROOT, "public", "images", "resort", "stage-phone");
const scenes = fs.readFileSync(path.join(ROOT, "src", "content", "scenes.ts"), "utf8");
const registry = fs.readFileSync(path.join(ROOT, "src", "content", "images.ts"), "utf8");

const stay = scenes.split("export const STAY_SCENES")[1].split("export const ")[0];
const keys = new Set([
  ...[...stay.matchAll(/(?:winter|summer): \{ image: "(\w+)"/g)].map((m) => m[1]),
  ...[...stay.matchAll(/inside: "(\w+)"/g)].map((m) => m[1]),
]);

function fileFor(key) {
  const block = registry.match(new RegExp(`^ {2}${key}: \\{([\\s\\S]*?)^ {2}\\},`, "m"));
  if (!block) throw new Error(`нет кадра ${key} в images.ts`);
  return (block[1].match(/localSrc:\s*"([^"]+)"/) || block[1].match(/src:\s*"([^"]+)"/))[1];
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  for (const key of keys) {
    const rel = fileFor(key);
    const src = path.join(ROOT, "public", rel);
    const { width, height } = await sharp(src).metadata();
    if (width <= height) {
      console.log(`${key}: уже вертикальный, вырезка не нужна`);
      continue;
    }
    const w = Math.round((height * 2) / 3);
    const dst = path.join(OUT, path.basename(rel).replace(/\.\w+$/, ".jpg"));
    await sharp(src)
      .extract({ left: Math.round((width - w) / 2), top: 0, width: w, height })
      .resize({ height: 1500, withoutEnlargement: true })
      .jpeg({ quality: 88, mozjpeg: true })
      .toFile(dst);
    const m = await sharp(dst).metadata();
    console.log(`${key}: ${width}x${height} -> ${m.width}x${m.height}, ${Math.round(fs.statSync(dst).size / 1024)} КБ`);
  }
})();
