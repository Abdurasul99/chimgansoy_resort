/**
 * Заголовок в две строки: первая — прямым, вторая — курсивом золотом.
 *
 * Разрыв можно поставить руками (\n). Иначе — после тире или двоеточия, а без
 * них — посередине. Предлог не остаётся висеть в конце первой строки, а длинный
 * заголовок (больше шести слов) не делится: он и так читается абзацем.
 */
const SHORT = /^(и|в|во|на|с|со|к|о|об|от|до|по|за|из|у|для|без|не|а|va|the|a|an|of|and|to|in|on|at|for|with)$/i;

export function titleLines(title: string): string[] {
  const t = title.trim();
  if (t.includes("\n")) return t.split("\n").map((x) => x.trim()).filter(Boolean);
  const words = t.split(/\s+/);
  if (words.length < 2 || words.length > 6) return [t];
  const dash = words.findIndex((w, i) => (i > 0 && /^[—–]$/.test(w)) || w.endsWith(":"));
  let cut = dash >= 0 && dash < words.length - 1 ? dash + 1 : Math.ceil(words.length / 2);
  while (cut > 1 && SHORT.test(words[cut - 1])) cut--;
  // «О курорте»: одинокий предлог в первой строке хуже, чем одна строка.
  if (cut === 1 && SHORT.test(words[0])) return [t];
  return [words.slice(0, cut).join(" "), words.slice(cut).join(" ")];
}

/** Длина самого длинного слова — под неё ужимается крупный заголовок. */
export const longestWord = (title: string): number =>
  Math.max(...title.split(/[\s\u2011-]+/).map((w) => Array.from(w).length), 1);

/** Заголовок-предложение: такому нужен размер помельче. */
export const isLongTitle = (title: string): boolean => Array.from(title).length > 34;
