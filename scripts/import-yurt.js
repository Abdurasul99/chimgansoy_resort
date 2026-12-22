/**
 * Importer for the yurt drop (owner, 10.12.2026 — twelve phone photos, 2252×4000,
 * all portrait, all interior plus one view from the terrace).
 *
 * Same treatment as the other importers: 2400px ceiling, camera metadata
 * (including the GPS tags phones write) dropped, progressive mozjpeg.
 *
 * Two of the twelve are not published:
 *   5.jpg — the bathroom from the door: the toilet still carries the factory
 *           stickers (a green brand label on the bowl, a white one on the
 *           cistern). The same sink and the shower are in 7.jpg and 6.jpg.
 *   8.jpg — the bed and the sofa from the foot of the bed: the same frame as
 *           12.jpg a step to the left.
 *
 * There is no photograph of the yurt from OUTSIDE in this drop — when one
 * arrives, it should lead the card (the glamping card leads with the cabin's
 * exterior for the same reason).
 *
 *   & 'C:\Program Files\nodejs\node.exe' .\scripts\import-yurt.js
 */
const sharp = require("sharp");
const fs = require("fs");
const path = require("path");

const SRC = "C:/Users/Abdurasul/AppData/Local/Temp/claude/cb1f46ec0bebb994/2d755a5b-9ac3-40ec-b810-34e6e2233074/images";
const OUT = path.join(__dirname, "..", "public", "images", "resort", "yurt-2026-12");

/** Source file → published name. The name says what is in the frame. */
const MAP = [
  ["11.jpg", "yurt-bed-crown.jpg"],        // bed square under the timber crown, AC, door on the right
  ["14.jpg", "yurt-bed-terrace-door.jpg"], // bed, glass door onto the terrace, snow and hills outside
  ["10.jpg", "yurt-bed-curtains.jpg"],     // bed facing the curtained terrace glazing, floor lamp
  ["15.jpg", "yurt-bed-tv.jpg"],           // bed, wall TV, armchair, sheer curtains
  ["16.jpg", "yurt-armchairs-tv.jpg"],     // two armchairs and a side table under the TV
  ["12.jpg", "yurt-sofa-lattice.jpg"],     // sofa bench against the lattice wall, bed, roof poles
  ["9.jpg", "yurt-minibar.jpg"],           // wardrobe, minibar fridge, kettle, cups, phone
  ["7.jpg", "yurt-sink-mirror.jpg"],       // bowl sink on a timber top, round lit mirror
  ["6.jpg", "yurt-shower.jpg"],            // walk-in rain shower behind a glass screen
  ["13.jpg", "yurt-terrace-view.jpg"],     // from the terrace: snowy meadow, hills, low sun
];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  let total = 0;
  for (const [from, to] of MAP) {
    const src = path.join(SRC, from);
    if (!fs.existsSync(src)) {
      console.log(`MISSING  ${from}`);
      continue;
    }
    const dst = path.join(OUT, to);
    await sharp(src)
      .rotate()
      .resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 78, progressive: true, mozjpeg: true })
      .toFile(dst);
    const { width, height, exif } = await sharp(dst).metadata();
    const kb = Math.round(fs.statSync(dst).size / 1024);
    total += kb;
    console.log(`${to.padEnd(28)} ${String(width).padStart(4)}x${String(height).padStart(4)}  ${String(kb).padStart(4)} KB${exif ? "  EXIF!" : ""}`);
  }
  console.log(`\n${MAP.length} files, ${total} KB total`);
})();
