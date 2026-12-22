import { toOldUzbek } from "@/lib/uz-alphabet";

/**
 * Текст гостя — каким его пишут с телефона, — и язык ответа.
 *
 * Владелец, 12.12.2026, по проверке бота @ChimganDarbazaChatBot:
 * — «научить читать узбекский язык на кириллице»: «узбеча гапир», «канча
 *   туради?» уходили консьержу как русский текст, и он отвечал по-русски;
 * — «использование только 1 алфавита: кто пишет на латинице — ответ по новому
 *   алфавиту, кто пишет на кириллице — ответ на кириллице»;
 * — «ломаный» текст: промахи по клавишам, не та раскладка («ghbdtn» вместо
 *   «привет»), кириллица вперемешку с латиницей в одном слове.
 *
 * Модель узбекскую кириллицу читает, но пишет ею плохо, а знания, термины и
 * все проверки кода — латиницей. Поэтому узбекская кириллица на входе
 * переводится в латиницу (uzCyrillicToLatin), модель отвечает латиницей, а
 * ответ гостю, писавшему кириллицей, переводится обратно (toUzbekCyrillic).
 */

// ── узбекская латиница и английский ───────────────────────────────────────────

/*
 * Узбекская латиница — по признакам, которых нет в английском: oʻ/gʻ (буква с
 * апострофом, а не голый апостроф — «don't» и «I'm» не узбекские), частые
 * слова и окончания.
 * 04.12.2026: «Kirishdan 6 kun oldin bekor qilsam pul qaytadimi?» не попадал ни
 * под один признак — модель получала указание «на языке гостя» и закончила
 * узбекский ответ английской оговоркой. Без слов, которые бывают в английском:
 * «ham», «joy», «dam», «biz», окончание -ami (Miami, salami), -lar (similar).
 * 08.12.2026: «Assalomu alaykum» не узнавалось. 09.12.2026: «bronni
 * köçirmoqçiman», «rasm yuboring», «manzil».
 * 12.12.2026: «Narxlar qanaqa», «2 kattalar 1 bola» не узнавались — бот брал
 * английский по языку Telegram и дописывал английские строки к узбекскому
 * ответу («ответ с англ пересекся»). Добавлены слова разговора о брони и
 * формы, которые даёт узбекская кириллица с русской клавиатуры (канча → kancha).
 */
const UZBEK_RE =
  /[og]['‘’`ʻ]|\b(assalomu|assalom|alaykum|aleykum|xayrli|qancha|kancha|qanaqa|kanaka|qanday|kanday|narx|narxi|narxlar|narxlari|kerak|kerakmas|mumkin|salom|rahmat|raxmat|nechta|necha|nechi|nechpul|qachon|kachon|qayerda|kayerda|qayerga|qayer|qayerdasiz|qayerdasizlar|nima|bormi|bor|yoq|uchun|yoki|bilan|qilish|qilamiz|bekor|oldin|keyin|kun|kunga|kunlik|pul|uy|uycha|uychalar|uyga|kirish|chiqish|kecha|kechasi|emas|manzil|rasm|rasmlar|rasmini|surat|xona|xonalar|joylar|iltimos|yuboring|yuborsangiz|chaqiring|ayting|bering|bron|bronni|kishi|kishilik|kishiga|bola|bolalar|bolam|katta|kattalar|yosh|yoshli|yaxshi|xop|mayli|ertaga|indinga|bugun|hozir|endi|lekin|gapir|gapiring|gaplash|uzbekcha|ozbekcha|tilida|siz|sizlar|sizda|sizga|menga|bizga|bizni|olish|ovqat|nonushta|tushlik|shanba|yakshanba|juma|dushanba|seshanba|chorshanba|payshanba|turadi|turadimi|buladi)\b|\w+(ning|larda|larga|larni|lardan|lari|dagi|ingiz|[bdgklnqrstxyz]mi|imi|moqchi|moqchiman|moqchimiz|mokchi|yapti|yaptimi|sizmi|miz)\b/i;
export const ENGLISH_RE =
  /\b(the|is|are|do|does|did|you|your|have|has|for|and|can|could|what|how|when|where|why|price|prices|room|rooms|book|booking|hello|hi|thanks|thank|we|my|me|with|there|about|free|available|night|stay)\b/i;

/**
 * Новая латиница (закон O'RQ-1184 от 21.10.2026): ö ğ ş ç вместо oʻ gʻ sh ch.
 * Признаки выше записаны по-старому, поэтому текст гостя проверяется ещё и
 * приведённым к старому написанию. ş и ğ сами по себе — узбекский признак, но
 * только если в тексте нет букв, которых в узбекском нет: турецкое ı/ü,
 * азербайджанское ə, немецкое ä/ß, французские é/è… (в турецком тоже есть ş и ğ).
 * ö и ç признаком не считаются — они есть в немецком и французском.
 */
const NON_UZBEK_LATIN = /[ıİüÜəƏäÄßéèêàâîôûœñ]/;

export function isUzbekLatin(text: string): boolean {
  if (UZBEK_RE.test(text)) return true;
  if (NON_UZBEK_LATIN.test(text)) return false;
  if (/[şğ]/i.test(text)) return true;
  return UZBEK_RE.test(toOldUzbek(text).replace(/([og])'/gi, "$1"));
}

/**
 * Русский транслитом: «skolko stoit shale», «est svobodnye nomera?». Два слова
 * из списка — это русский; ответ — по-русски, кириллицей.
 */
const RU_TRANSLIT =
  /\b(skolko|skolka|stoit|stoimost|est|zavtra|segodnya|sevodnya|nomer|nomera|svobodn\w*|privet|zdravstvuyte|zdravstvuite|zdrastvuyte|spasibo|mozhno|mojno|kak|gde|chto|shto|pozhaluysta|pojaluysta|pozhalujsta|dlya|nas|vas|hochu|khochu|xochu|zabronirovat|bronirovat|domik|domiki|noch|nochi|tsena|cena|deti|rebenok|vzroslyh|vzroslykh|kogda|dobryy|dobriy|dobryi|ochen|tolko|budet|mne|nam|ili|eto|net|da)\b/gi;

export function isRussianTranslit(text: string): boolean {
  const found = new Set((text.match(RU_TRANSLIT) ?? []).map((w) => w.toLowerCase()));
  return found.size >= 2;
}

// ── узбекская кириллица ───────────────────────────────────────────────────────

const CYR = /[Ѐ-ӿ]/g;
const LAT = /[A-Za-zÀ-ɏ]/g;
const count = (re: RegExp, s: string) => (s.match(re) ?? []).length;

/** Буквы, которых нет в русском: узбекский текст наверняка. */
const UZ_LETTER = /[ўЎқҚғҒҳҲ]/;

/** ў→у, қ→к, ғ→г, ҳ→х, ё→е: узбекский, набранный на русской клавиатуре, — те же слова. */
function fold(w: string): string {
  return w
    .toLowerCase()
    .replace(/ў/g, "у")
    .replace(/қ/g, "к")
    .replace(/ғ/g, "г")
    .replace(/ҳ/g, "х")
    .replace(/ё/g, "е");
}

/*
 * Узбекские слова кириллицей (в «сложенном» виде). Без тех, что бывают в
 * русском: «дам», «ха», «сум», «бор» оставлен — в разговоре о брони «бор»
 * («есть») узбекское.
 */
const UZ_WORDS = new Set(
  (
    "ассалому ассалом алайкум алейкум салом рахмат рахмет катта каттага катталар канча канака кандай качон каерда каерга каер нима нечта неча нечи нечпул " +
    "нарх нархи нархлар нархини нархлари бор борми йук йок керак кераги керакми кераксиз мумкин мумкинми учун билан еки кун кунга кунлик кеча кечаси кечага " +
    "бугун бугунга эртага эртагага индинга уй уйча уйчалар уйга уйда хона хоналар жой жойлар жойи киши кишилик кишига кишимиз бола болалар болам болани " +
    "ешли еш яхши хоп майли илтимос юборинг юборсангиз юбор курсатинг курсат расм расмлар расмини сурат манзил манзилингиз йул бекор килиш киламиз " +
    "килмокчимиз килмокчиман гапир гапиринг гаплашинг гаплашмокчиман узбекча узбеча узбек тилида тилда сиз сизлар сизда сизга сизларда менга мен биз бизга " +
    "бизни бизда бизлар олиш оламиз келамиз келмокчимиз борамиз туради турадими беринг айтинг айтиб тушлик нонушта овкат шанба якшанба жума душанба " +
    "сешанба чоршанба пайшанба бормикан булади буладими булса буш бушми ракам раками савол жавоб кунлари оила оиламиз ешда розиман кирилл кириллча кириллда"
  ).split(" "),
);
const UZ_SUFFIX = /(лари|ларни|ларга|ларда|лардан|ларнинг|нинг|ингиз|ингизни|ингизга|сизми|мизми|миз|мокчи|мокчиман|мокчимиз|япти|япсиз|япман|ябди|дими|ганмиз|ганман|сангиз)$/;

/** Частые русские слова — чтобы «Рахмат, а сколько стоит?» осталось русским. */
const RU_WORDS = new Set(
  (
    "и в на с по что как это есть можно сколько стоит стоимость у вас нас мы я не да нет для домик домики домика ночь ночи цена цены хочу хотим будет будем " +
    "свободно свободные свободный свободных свободен номер номера мне нам а или если когда где какой какие какая пожалуйста здравствуйте привет спасибо " +
    "сутки завтра сегодня нужно надо человек человека взрослых взрослые детей дети ребенок ребенка забронировать бронь бронировать подскажите скажите " +
    "адрес выходные субботу воскресенье пятницу день утро вечер добрый доброе через от до за из к о об при же ли бы ну вот еще тоже уже мой моя наш " +
    "будут есть ли можно ли хорошо ладно понятно здрасте почем почему сколько-то фото покажите пришлите отправьте"
  ).split(" "),
);

/** Сколько признаков узбекского и русского в кириллическом тексте. */
export function cyrillicScore(text: string): { uz: number; ru: number } {
  let uz = 0;
  let ru = 0;
  for (const w of text.match(/[Ѐ-ӿ]+/g) ?? []) {
    const f = fold(w);
    if (UZ_LETTER.test(w)) uz += 2;
    else if (UZ_WORDS.has(f)) uz += 1;
    else if (f.length > 4 && UZ_SUFFIX.test(f)) uz += 1;
    if (RU_WORDS.has(f)) ru += 1;
  }
  return { uz, ru };
}

/** Узбекский текст кириллицей: «узбеча гапир», «Эртага шале борми?», «қанча туради». */
export function isUzbekCyrillic(text: string): boolean {
  const t = text.slice(0, 500);
  const cyr = count(CYR, t);
  if (cyr < 2 || cyr < count(LAT, t)) return false;
  const { uz, ru } = cyrillicScore(t);
  return uz > 0 && uz > ru;
}

/**
 * Текст по-русски кириллицей, а не узбекская кириллица: «Вы потеряли кошелёк?».
 * Прод 15.12.2026: гость в узбекском разговоре написал «Кашелёг», модель ответила
 * по-русски, а ответ ушёл в узбекскую латиницу и обратно — «Ви забили кошелёк»,
 * «найденних вешей», «тсвет».
 */
export function isRussianCyrillic(text: string): boolean {
  const t = text.slice(0, 500);
  const cyr = count(CYR, t);
  if (cyr < 12 || cyr < count(LAT, t)) return false;
  const { uz, ru } = cyrillicScore(t);
  return ru > uz;
}

const CYR_TO_LAT: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", ж: "j", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r",
  с: "s", т: "t", у: "u", ф: "f", х: "x", ц: "ts", ч: "ch", ш: "sh", щ: "sh", ъ: "'", ы: "i", ь: "", э: "e", ю: "yu", я: "ya", ё: "yo",
  ў: "o'", қ: "q", ғ: "g'", ҳ: "h",
};
const CYR_VOWEL = /[аеёиоуўэюяыАЕЁИОУЎЭЮЯЫ]/;

/**
 * Узбекская кириллица → латиница в старом написании (oʻ gʻ sh ch): им записаны
 * признаки языка, проверки бота и термины в подсказке. «Е» в начале слова и
 * после гласной — «ye»: етиб → yetib.
 */
export function uzCyrillicToLatin(text: string): string {
  let out = "";
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    const l = c.toLowerCase();
    let lat: string | undefined;
    if (l === "е") {
      const prev = text[i - 1] ?? "";
      lat = !/\p{L}/u.test(prev) || CYR_VOWEL.test(prev) ? "ye" : "e";
    } else lat = CYR_TO_LAT[l];
    if (lat === undefined) {
      out += c;
      continue;
    }
    out += c !== l && lat ? lat[0].toUpperCase() + lat.slice(1) : lat;
  }
  return out;
}

// ── узбекская латиница → кириллица ────────────────────────────────────────────

const APOS = "'ʻ‘’`ʼ";

/*
 * Что не переводить: разметка ответа бота (теги, &quot;), адреса, почта,
 * @ники, бренд, слова капсом (UZS, CHIMGAN DARBAZA, ID) и английские названия,
 * которые кириллицей не узнать (Google → «Гоогле»).
 */
const KEEP = new RegExp(
  [
    String.raw`<[^>]*>`,
    String.raw`&(?:[a-z]+|#\d+);`,
    String.raw`\]\([^)\s]*\)`,
    String.raw`\b(?:https?:\/\/|www\.)[^\s<>"«»)]+`,
    String.raw`[\w.+-]+@[\w-]+(?:\.[\w-]+)+`,
    String.raw`@\w+`,
    String.raw`(?<![\p{L}\d])\/[\w\-./?=&#%]+`,
    String.raw`\b[\w-]+\.(?:uz|com|ru|org|net|io)\b`,
    String.raw`\b[Cc]himgan\s+[Dd]arbaza\b`,
    String.raw`\b[A-Z][A-Z0-9-]*[A-Z0-9]\b`,
    String.raw`\b(?:[Gg]oogle|[Ww]hats[Aa]pp|[Bb]ooking|[Cc]heck-?(?:in|out)|[Ww]i-?[Ff]i|[Aa]-frame|[Ee]xely|i[Pp]hone|[Aa]ndroid|[Ee]-?mail|[Aa]irbnb)\b`,
  ].join("|"),
  "gu",
);

/** Заимствования, которые кириллицей пишутся иначе, чем выходит по буквам. */
const LOANS: Record<string, string> = {
  yanvar: "январь",
  fevral: "февраль",
  aprel: "апрель",
  iyun: "июнь",
  iyul: "июль",
  sentyabr: "сентябрь",
  oktyabr: "октябрь",
  noyabr: "ноябрь",
  dekabr: "декабрь",
  konsyerj: "консьерж",
  aksiya: "акция",
  aksiyalar: "акциялар",
  yandex: "Яндекс",
};
const LOAN_RE = new RegExp(`\\b(${Object.keys(LOANS).join("|")})\\b`, "gi");

const LAT_TO_CYR: Record<string, string> = {
  a: "а", b: "б", c: "с", d: "д", f: "ф", g: "г", h: "ҳ", i: "и", j: "ж", k: "к", l: "л", m: "м", n: "н", o: "о", p: "п", q: "қ",
  r: "р", s: "с", t: "т", u: "у", v: "в", w: "в", x: "х", y: "й", z: "з", ö: "ў", ğ: "ғ", ş: "ш", ç: "ч",
};
const LAT_VOWEL = /[aeiouöAEIOUÖ]/;
const isLetter = (ch: string) => /\p{L}/u.test(ch);

function latinToCyr(s: string): string {
  let out = "";
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    const l = c.toLowerCase();
    const n = s[i + 1] ?? "";
    const nl = n.toLowerCase();
    const prev = s[i - 1] ?? "";
    let cyr: string | undefined;
    let len = 1;
    if ((l === "o" || l === "g") && n && APOS.includes(n) && (isLetter(s[i + 2] ?? "") || (l === "g" && LAT_VOWEL.test(prev)))) {
      cyr = l === "o" ? "ў" : "ғ";
      len = 2;
    } else if (l === "s" && nl === "h") {
      cyr = "ш";
      len = 2;
    } else if (l === "c" && nl === "h") {
      cyr = "ч";
      len = 2;
    } else if (l === "y" && nl === "o" && !APOS.includes(s[i + 2] ?? "")) {
      cyr = "ё";
      len = 2;
    } else if (l === "y" && (nl === "u" || nl === "a" || nl === "e")) {
      cyr = nl === "u" ? "ю" : nl === "a" ? "я" : "е";
      len = 2;
    } else if (l === "t" && nl === "s" && s.slice(i + 2, i + 5).toLowerCase() === "iya") {
      cyr = "ц";
      len = 2;
    } else if (l === "e") {
      cyr = !isLetter(prev) || LAT_VOWEL.test(prev) ? "э" : "е";
    } else if (APOS.includes(c) && LAT_VOWEL.test(prev) && isLetter(n)) {
      cyr = "ъ"; // маълумот, таълим
    } else cyr = LAT_TO_CYR[l];
    if (cyr === undefined) {
      out += c;
      i++;
      continue;
    }
    out += c !== l ? cyr[0].toUpperCase() + cyr.slice(1) : cyr;
    i += len;
  }
  return out;
}

/**
 * Узбекский текст латиницей (старой или новой) → кириллица. Не трогает
 * разметку, ссылки, @ники, цифры, слова капсом и английские названия.
 * Повторный вызов ничего не меняет: латинских букв в переведённом не остаётся.
 */
export function toUzbekCyrillic(text: string): string {
  if (!text) return text;
  let out = "";
  let last = 0;
  const plain = (s: string) =>
    latinToCyr(s.replace(LOAN_RE, (w) => {
      const c = LOANS[w.toLowerCase()];
      return w[0] !== w[0].toLowerCase() ? c[0].toUpperCase() + c.slice(1) : c;
    }));
  for (const m of text.matchAll(KEEP)) {
    const at = m.index ?? 0;
    out += plain(text.slice(last, at)) + m[0];
    last = at + m[0].length;
  }
  return out + plain(text.slice(last));
}

/**
 * Как гость набирает узбекскую кириллицу. «Бугун бўш жой борми?» — с ў қ ғ ҳ
 * ("full"). «кайси санага», «рахмат авалдан» — русской раскладкой, без них
 * ("plain"). Коротко или без кириллицы — не понять (undefined).
 */
export function uzCyrillicStyle(text: string): "full" | "plain" | undefined {
  if (/[ўқғҳЎҚҒҲ]/.test(text)) return "full";
  return (text.match(/[а-яё]/gi)?.length ?? 0) >= 8 ? "plain" : undefined;
}

/**
 * Узбекская кириллица без ў қ ғ ҳ — так пишет менеджер в бизнес-аккаунте, если
 * гость сам набирает русской раскладкой (переписки 11–12.12.2026: «кайси
 * санага?», «кутиб коламиз»).
 */
export function plainUzbekCyrillic(text: string): string {
  const MAP: Record<string, string> = { ў: "у", Ў: "У", қ: "к", Қ: "К", ғ: "г", Ғ: "Г", ҳ: "х", Ҳ: "Х" };
  return text.replace(/[ўқғҳЎҚҒҲ]/g, (c) => MAP[c]);
}

/** Кириллица в узбекском латинском ответе (модель вставила «маълумот») — латиницей. */
export function uzLatinOnly(text: string): string {
  return text.replace(/[Ѐ-ӿ]+(?:['ʻ‘’`ʼ][Ѐ-ӿ]+)*/g, (w) => uzCyrillicToLatin(w));
}

// ── ломаный текст ─────────────────────────────────────────────────────────────

/** Буквы-двойники: «шалe» с латинской e, «Kнопка» с латинской K. */
const LAT_TWIN: Record<string, string> = {
  a: "а", e: "е", o: "о", p: "р", c: "с", x: "х", y: "у", k: "к", m: "м", t: "т",
  A: "А", B: "В", E: "Е", K: "К", M: "М", H: "Н", O: "О", P: "Р", C: "С", T: "Т", X: "Х", Y: "У",
};
const CYR_TWIN: Record<string, string> = Object.fromEntries(Object.entries(LAT_TWIN).map(([l, c]) => [c, l]));

/**
 * Слово из кириллицы и латиницы вперемешку — к алфавиту, которого в нём
 * больше, если чужие буквы — двойники (а/a, е/e, о/o, р/p, с/c…).
 */
export function fixMixedScript(text: string): string {
  return text.replace(/\p{L}+/gu, (w) => {
    const cyr = count(CYR, w);
    const lat = count(LAT, w);
    if (!cyr || !lat) return w;
    const [twins, foreign] = cyr >= lat ? [LAT_TWIN, LAT] : [CYR_TWIN, CYR];
    const letters = w.match(new RegExp(foreign.source, "g")) ?? [];
    if (!letters.every((ch) => twins[ch])) return w;
    return w.replace(new RegExp(foreign.source, "g"), (ch) => twins[ch]);
  });
}

/* Раскладки: одна и та же клавиша в английской (QWERTY) и русской (ЙЦУКЕН). */
const EN_KEYS = "qwertyuiop[]asdfghjkl;'zxcvbnm,.`";
const RU_KEYS = "йцукенгшщзхъфывапролджэячсмитьбюё";
/** Знаки, которые в русской раскладке — буквы; в конце слова «,» и «.» — всё-таки знаки. */
const KEY_SIGNS = "[];',.`";

function toRuLayout(s: string): string {
  let out = "";
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    const l = c.toLowerCase();
    const k = EN_KEYS.indexOf(l);
    if (k < 0) {
      out += c;
      continue;
    }
    if (KEY_SIGNS.includes(c)) {
      // «,elysq» — «будный»: перед буквой знак — тоже буква; после буквы в конце
      // слова — только [ ] ; ' (х ъ ж э), а «,» и «.» там — обычные знаки.
      const prevLetter = /[a-z]/i.test(s[i - 1] ?? "");
      const nextLetter = /[a-z]/i.test(s[i + 1] ?? "");
      if (!nextLetter && !(prevLetter && "[];'".includes(c))) {
        out += c;
        continue;
      }
    }
    const r = RU_KEYS[k];
    out += c !== l ? r.toUpperCase() : r;
  }
  return out;
}

function toEnLayout(s: string): string {
  let out = "";
  for (const c of s) {
    const l = c.toLowerCase();
    const k = RU_KEYS.indexOf(l);
    if (k < 0) out += c;
    else out += c !== l ? EN_KEYS[k].toUpperCase() : EN_KEYS[k];
  }
  return out;
}

/** Хотя бы половина слов (из двух букв и длиннее) — знакомые. */
function mostlyKnown(all: string[], known: (w: string) => boolean): boolean {
  const words = all.filter((w) => w.length >= 2);
  if (!words.length) return false;
  const hits = words.filter(known).length;
  return hits >= 1 && hits * 2 >= words.length;
}

/**
 * Набрано не в той раскладке: «ghbdtn» → «привет», «crjkmrj cnjbn» →
 * «сколько стоит», «ыфдщь» → «salom». null — с раскладкой всё в порядке.
 * Переводим, только если исходный текст ни на что не похож, а переведённый —
 * почти весь из знакомых слов.
 */
export function fixKeyboardLayout(text: string): string | null {
  const t = text.slice(0, 500);
  const cyr = count(CYR, t);
  const lat = count(/[A-Za-z]/g, t);
  if (lat >= 2 && cyr === 0 && !/[^\x00-\x7F\s\d\p{P}\p{S}]/u.test(t)) {
    if (isUzbekLatin(t) || ENGLISH_RE.test(t) || isRussianTranslit(t)) return null;
    const ru = toRuLayout(t);
    const words = ru.match(/[а-яё]+/gi) ?? [];
    return mostlyKnown(words, (w) => RU_WORDS.has(fold(w))) ? ru : null;
  }
  if (cyr >= 2 && lat === 0) {
    const { uz, ru } = cyrillicScore(t);
    if (uz || ru) return null;
    const words = t.match(/[Ѐ-ӿ]+/g) ?? [];
    if (words.some((w) => RU_KEYS.indexOf(w[0].toLowerCase()) < 0)) return null;
    const en = toEnLayout(t);
    const latWords = en.match(/[a-z']+/gi) ?? [];
    const known = (w: string) => UZBEK_RE.test(w) || ENGLISH_RE.test(w);
    return mostlyKnown(latWords, known) ? en : null;
  }
  return null;
}

/** Текст гостя перед разбором и перед моделью: двойники букв и раскладка. */
export function cleanGuestText(text: string): string {
  const mixed = fixMixedScript(text);
  return fixKeyboardLayout(mixed) ?? mixed;
}
