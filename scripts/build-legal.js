/**
 * Regenerates src/content/policies-legal.ts from the operator's Word documents.
 *
 * The three legal texts are authored in Word by the operator's lawyer and
 * handed over as .docx. Hand-transcribing them is how the site ended up, on
 * 2026-08-05, telling guests their prepayment was non-refundable while the
 * signed policy granted a full refund five days out. So the transcription is a
 * script now: point it at the .docx files and the page content is derived, not
 * retyped.
 *
 * Usage:
 *   node scripts/build-legal.js <оферта.docx> <возврат.docx> <конфиденциальность.docx> [--edition "<строка>"]
 *
 * Любой из файлов может быть и .txt в UTF-8 (абзац — строка): текст, сохранённый
 * из того же Word-документа.
 *
 * Вместо любого из трёх файлов можно передать "-": страница этого документа
 * останется такой, какая сейчас в policies-legal.ts. Так 03.12.2026 пришла
 * редакция № 3 одной оферты — исходники политик возврата и конфиденциальности
 * от 05.08.2026 на машине не сохранились, а перепечатывать их нельзя.
 *
 * --edition — строка о редакции, которую страница покажет первой (номер и дата
 * размещения, п. 14.5 оферты). Документ ред. 3 указывал номер только в
 * приложении, без даты, поэтому дата размещения на Сайте задавалась здесь.
 * Ред. № 4 (05.12.2026) пишет «Редакция № 4 от 05.12.2026» в самом заголовке —
 * её собирали без --edition, чтобы строка не повторялась дважды.
 *
 * A .docx is a ZIP whose word/document.xml holds the body; paragraphs are <w:p>
 * and text runs are <w:t>. Nothing else in these documents needs interpreting —
 * no tables, no images.
 */
/* eslint-disable @typescript-eslint/no-require-imports -- standalone CommonJS maintenance script */
const fs = require("fs");
const zlib = require("zlib");
const path = require("path");

const OUT = path.join(__dirname, "..", "src", "content", "policies-legal.ts");

// ── docx → plain paragraphs ──────────────────────────────────────────────────

function zipRead(buf, wanted) {
  let i = 0;
  while (i < buf.length - 4) {
    if (buf.readUInt32LE(i) !== 0x04034b50) {
      i++;
      continue;
    }
    const method = buf.readUInt16LE(i + 8);
    const compSize = buf.readUInt32LE(i + 18);
    const nameLen = buf.readUInt16LE(i + 26);
    const extraLen = buf.readUInt16LE(i + 28);
    const name = buf.slice(i + 30, i + 30 + nameLen).toString("utf8");
    const dataStart = i + 30 + nameLen + extraLen;
    if (name === wanted) {
      const data = compSize ? buf.slice(dataStart, dataStart + compSize) : buf.slice(dataStart);
      if (method === 0) return data;
      return zlib.inflateRawSync(data, compSize ? {} : { finishFlush: zlib.constants.Z_SYNC_FLUSH });
    }
    i = dataStart + (compSize || 1);
  }
  throw new Error(`entry not found in zip: ${wanted}`);
}

function paragraphs(file) {
  // Текст из Word, сохранённый как .txt (UTF-8): один абзац — одна строка.
  // Так 18.12.2026 пришла Политика возврата ред. № 2 — тот же текст, без DOCX.
  if (/\.txt$/i.test(file)) {
    return fs
      .readFileSync(file, "utf8")
      .replace(/^\uFEFF/, "")
      .split(/\r?\n/)
      .map((l) => l.replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim())
      .filter(Boolean);
  }
  const xml = zipRead(fs.readFileSync(file), "word/document.xml").toString("utf8");
  return [...xml.matchAll(/<w:p\b[^>]*>([\s\S]*?)<\/w:p>/g)]
    .map((m) =>
      [...m[1].matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g)]
        .map((r) => r[1])
        .join("")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'")
        .replace(/ /g, " ")
        .replace(/\s+/g, " ")
        .trim(),
    )
    .filter(Boolean);
}

// ── paragraph processing ─────────────────────────────────────────────────────

/** "1.ТЕРМИНЫ И ОПРЕДЕЛЕНИЯ" or "1. ТЕРМИНЫ..." — a numbered ALL-CAPS heading. */
const HEADING = /^(\d{1,2})\.\s*([А-ЯЁA-Z][А-ЯЁA-Z\s,«»()\-–—0-9.]{4,})$/;
/** Standalone caps headings that carry no number (appendix titles). */
const BARE_HEADING = /^(ПРИЛОЖЕНИЕ|ПРАВИЛА ПРЕБЫВАНИЯ)/;

function sectionise(paras, { preambleTitle }) {
  const sections = [];
  let current = { title: preambleTitle, items: [] };
  let prefix = "";

  for (const p of paras) {
    if (BARE_HEADING.test(p)) {
      // The appendix restarts numbering at 1, so its sections get a prefix or
      // they collide with the agreement's own sections in the page outline.
      if (current.items.length) sections.push(current);
      const appendix = p.match(/^ПРИЛОЖЕНИЕ\s*№\s*(\d+)/);
      if (appendix) {
        prefix = `Приложение № ${appendix[1]}. `;
        // «ПРИЛОЖЕНИЕ № 2. ПРАВИЛА ПРЕБЫВАНИЯ В ЗИМНИЙ ПЕРИОД» идёт сразу перед
        // «1. ОБЩИЕ ПОЛОЖЕНИЯ», своих абзацев у него нет. Без флага заголовок
        // с названием приложения пропадал со страницы (ред. № 3, 03.12.2026).
        const named = p.replace(/^ПРИЛОЖЕНИЕ\s*№\s*\d+\.?\s*/, "").length > 0;
        current = { title: p, items: [], keep: named };
        continue;
      }
      current = { title: p, items: [] };
      continue;
    }
    const m = p.match(HEADING);
    if (m && p.length < 120) {
      if (current.items.length || current.keep) sections.push(current);
      current = { title: `${prefix}${m[1]}. ${m[2].trim()}`, items: [] };
      continue;
    }
    // Re-space the "6.4.При отмене" style the converter produces.
    current.items.push(p.replace(/^(\d+(?:\.\d+)*)\.(?=[^\s\d])/, "$1. "));
  }
  if (current.items.length) sections.push(current);
  return sections;
}

/*
 * До редакции № 3 здесь стояла подмена раздела 6 приложения № 1 текстом от
 * 13.08.2026 и к оферте дописывался раздел «6А» о тюбингах 100 см: подписанный
 * Word отставал от правил горки. Редакция № 3 (03.12.2026) сама содержит
 * действующие правила — спуск парами на отдельных тюбингах, до 95 кг, дети с
 * 5 лет и от 110 см, — поэтому текст документа больше не подменяется.
 */

// ── emit ─────────────────────────────────────────────────────────────────────

const esc = (s) => s.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
const ind = (n) => " ".repeat(n);

function emitPage({ slug, title, description, sections, edition }) {
  if (edition && sections.length) sections[0] = { ...sections[0], items: [edition, ...sections[0].items] };
  const body = sections
    .map((s) =>
      !s.items.length ? `${ind(6)}{ title: L("${esc(s.title)}"), items: LL([]) },` :
        `${ind(6)}{ title: L("${esc(s.title)}"), items: LL([\n` +
        s.items.map((i) => `${ind(8)}"${esc(i)}",`).join("\n") +
        `\n${ind(6)}]) },`,
    )
    .join("\n");
  return (
    `${ind(2)}{\n` +
    `${ind(4)}slug: "${slug}",\n` +
    `${ind(4)}indexable: true,\n` +
    `${ind(4)}title: L("${esc(title)}"),\n` +
    `${ind(4)}description: L("${esc(description)}"),\n` +
    `${ind(4)}sections: [\n${body}\n${ind(4)}],\n` +
    `${ind(2)}},`
  );
}

// ── main ─────────────────────────────────────────────────────────────────────

const argv = process.argv.slice(2);
const editionAt = argv.indexOf("--edition");
const edition = editionAt >= 0 ? argv.splice(editionAt, 2)[1] : "";
const [offerDoc, refundDoc, privacyDoc] = argv;
if (!offerDoc || !refundDoc || !privacyDoc) {
  console.error('usage: node scripts/build-legal.js <оферта.docx|-> <возврат.docx|-> <конфиденциальность.docx|-> [--edition "<строка>"]');
  process.exit(1);
}

/** Текущий блок страницы из policies-legal.ts — для документов, переданных как "-". */
function keptPage(slug) {
  const current = fs.existsSync(OUT) ? fs.readFileSync(OUT, "utf8") : "";
  const start = current.indexOf(`  {\n    slug: "${slug}",`);
  const end = start < 0 ? -1 : current.indexOf("\n  },", start);
  if (start < 0 || end < 0) throw new Error(`"-" для ${slug}: в ${path.basename(OUT)} нет такой страницы`);
  return current.slice(start, end + "\n  },".length);
}

const PAGES = [
  {
    file: refundDoc,
    slug: "payment-refund",
    title: "Политика возврата и отмены",
    description:
      "Порядок изменения и отмены бронирований и возврата денежных средств. Горный курорт CHIMGAN DARBAZA.",
    preambleTitle: "Общие положения",
  },
  {
    file: privacyDoc,
    slug: "privacy-policy",
    title: "Политика конфиденциальности",
    description:
      "Порядок обработки и защиты персональных данных пользователей сайта и гостей курорта CHIMGAN DARBAZA.",
    preambleTitle: "Общие положения",
  },
  {
    file: offerDoc,
    slug: "public-offer",
    title: "Публичная оферта",
    description:
      "Условия оказания услуг размещения и дневного отдыха на территории горного курорта CHIMGAN DARBAZA.",
    preambleTitle: "Общие положения",
    edition,
  },
];

const built = PAGES.map((p) => {
  if (p.file === "-") {
    console.log(`${p.slug.padEnd(16)} без изменений (оставлена текущая страница)`);
    return keptPage(p.slug);
  }
  const paras = paragraphs(p.file);
  const sections = sectionise(paras, { preambleTitle: p.preambleTitle });
  const items = sections.reduce((n, s) => n + s.items.length, 0);
  console.log(`${p.slug.padEnd(16)} ${String(sections.length).padStart(2)} разделов, ${items} пунктов  ← ${path.basename(p.file)}`);
  return emitPage({ ...p, sections, edition: p.edition });
});

const header = `import type { PolicyPage } from "./policies";

/* ─────────────────────────────────────────────────────────────────────────────
   ГЕНЕРИРУЕМЫЙ ФАЙЛ — НЕ ПРАВИТЬ РУКАМИ.

   Собран из .docx оператора командой:
     node scripts/build-legal.js "<оферта>" "<возврат>" "<конфиденциальность>"

   Юридические тексты пишет юрист оператора в Word. Ручной перенос уже один раз
   разошёлся с оригиналом: 5 августа 2026 сайт утверждал, что предоплата
   невозвратная, тогда как подписанная политика давала полный возврат за 5 суток
   до заезда. Поэтому текст теперь выводится из документа, а не перепечатывается.

   Основные DOCX составлены на русском; L()/LL() отдают этот текст на всех
   локалях. Номер и дату редакции каждый документ указывает сам: оферта — в
   заголовке (п. 14.5), политики — в последней строке. Правила тюбинг-горки и
   зимнее приложение № 2 входят в оферту, генератор их не подменяет.
   ───────────────────────────────────────────────────────────────────────────── */
const L = (s: string) => ({ ru: s, uz: s, en: s });
const LL = (a: string[]) => ({ ru: a, uz: a, en: a });

export const legalPolicies: PolicyPage[] = [
`;

fs.writeFileSync(OUT, header + built.join("\n") + "\n];\n", "utf8");
console.log(`\n→ ${path.relative(path.join(__dirname, ".."), OUT)}`);
