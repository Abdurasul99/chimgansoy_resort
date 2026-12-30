/**
 * Small derivatives for the photo strip under the hero.
 *
 * The strip renders twelve photographs at ~250px tall and was being served the
 * masters: 2200–2400px files, 200–800 KB each, about 4 MB for a decorative band
 * that appears before anything a guest can act on. This is the first thing
 * under the hero, so it is also the first thing competing with the hero's own
 * photograph for bandwidth.
 *
 * 560px tall is 2× the largest rendered height, which covers a retina screen
 * and nothing more. Widths follow each photograph's own aspect, because the
 * cards size by height now (see .marquee-card in globals.css).
 *
 *   & 'C:\Program Files\nodejs\node.exe' .\scripts\make-strip-derivatives.js
 */
const sharp = require("sharp");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..", "public", "images", "resort");
const OUT = path.join(ROOT, "strip");

/**
 * Кадры ленты читаются ИЗ САМОГО КОМПОНЕНТА, а не дублируются здесь.
 *
 * Копия списка уже разошлась однажды: 05.09.2026 в ленте заменили два кадра
 * бассейна, а этот файл остался со старыми ключами — деривативы новых не
 * собрались, и на главной висел битый прямоугольник с подписью «Два домика
 * A-frame крупным планом». Проверка check-home-photos это поймала, но её
 * вывод отфильтровали и не прочли.
 *
 * Так же читает список check-home-photos.js: один источник на троих.
 */
const marqueeSrc = fs.readFileSync(
  path.join(__dirname, "..", "src", "components", "sections", "PhotoMarquee.tsx"),
  "utf8",
);
const KEYS = ["ROW_A", "ROW_B"].flatMap((row) => {
  // Без регулярок намеренно: экранирование в этом файле уже терялось.
  const after = marqueeSrc.split("const " + row + " = [")[1];
  if (!after) throw new Error("make-strip-derivatives: не нашёл " + row + " в PhotoMarquee.tsx");
  const body = after.split("] as const;")[0];
  const NL = String.fromCharCode(10);
  const Q = String.fromCharCode(34);
  return body.split(NL).map((l) => l.trim()).filter((l) => l.startsWith(Q))
    .map((l) => l.split(Q)[1]);
});

const registry = fs.readFileSync(path.join(__dirname, "..", "src", "content", "images.ts"), "utf8");

function fileFor(key) {
  const block = registry.match(new RegExp(`^ {2}${key}: \\{([\\s\\S]*?)^ {2}\\},`, "m"));
  if (!block) return null;
  const p = (block[1].match(/localSrc:\s*"([^"]+)"/) || block[1].match(/src:\s*"([^"]+)"/) || [])[1];
  return p ? path.join(__dirname, "..", "public", p) : null;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  let before = 0;
  let after = 0;
  /** Размеры копий — в разметку: место под кадр известно до его загрузки. */
  const sizes = {};

  for (const key of KEYS) {
    const src = fileFor(key);
    if (!src || !fs.existsSync(src)) {
      console.log(`MISSING  ${key}`);
      continue;
    }
    const name = path.basename(src).replace(/\.(jpg|jpeg|png|webp)$/i, ".jpg");
    const dst = path.join(OUT, name);

    before += fs.statSync(src).size;
    // Кадр с телефона (9:16, юрта 10.12.2026) на высоте ленты — полоска
    // в 140 px шириной среди карточек 3:4 и 3:2. Такие обрезаются до 3:4
    // по центру, как остальные вертикальные кадры ленты.
    const { width: w0, height: h0 } = await sharp(src).metadata();
    const narrow = w0 && h0 && w0 / h0 < 0.7;
    await sharp(src)
      .resize(narrow ? { width: 420, height: 560, fit: "cover", position: "centre" } : { height: 560, withoutEnlargement: true })
      .jpeg({ quality: 76, progressive: true, mozjpeg: true })
      .toFile(dst);
    // Рядом — AVIF: лента идёт мимо оптимизатора Next, и двенадцать JPEG
    // весили 650 КБ сразу под первым экраном. JPEG остаётся старым браузерам.
    const avif = dst.replace(/\.jpg$/, ".avif");
    await sharp(src)
      .resize(narrow ? { width: 420, height: 560, fit: "cover", position: "centre" } : { height: 560, withoutEnlargement: true })
      .avif({ quality: 45, effort: 6 })
      .toFile(avif);
    const meta = await sharp(dst).metadata();
    sizes[name] = [meta.width, meta.height];
    const kb = Math.round(fs.statSync(avif).size / 1024);
    after += fs.statSync(avif).size;
    console.log(`${name.padEnd(30)} ${String(meta.width).padStart(4)}x${meta.height}  ${String(kb).padStart(4)} KB`);
  }

  fs.writeFileSync(path.join(__dirname, "..", "src", "content", "strip-sizes.json"), JSON.stringify(sizes, null, 2) + "\n");

  console.log(
    `\nstrip total: ${Math.round(before / 1024)} KB -> ${Math.round(after / 1024)} KB` +
      ` (${Math.round((1 - after / before) * 100)}% less)`,
  );
})();
