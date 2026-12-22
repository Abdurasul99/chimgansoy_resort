import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { oldUzbekWords } from "@/lib/uz-alphabet";

/**
 * Узбекская версия сайта — новой латиницей (ö ğ ş ç), с 07.12.2026.
 *
 * Тексты лежат в коде в сотне файлов: поля `uz:` объектов, ветки
 * `locale === "uz" ? … : …`, аргументы функций с параметром `uz`. Перевод был
 * сделан один раз скриптом, а этот тест держит его: новая строка, написанная
 * по привычке старой латиницей (oʻ, gʻ, sh, ch), сломает его с адресом строки.
 *
 * Чего тест не трогает:
 * — тесты (там бывает текст гостя — он пишет как хочет);
 * — что приходит со стороны (ответы ИИ, меню из панели) — это переводит
 *   toNewUzbek при показе;
 * — значения, которые не текст: className, href, ключи и т. п.
 */

const SRC = path.join(process.cwd(), "src");

function sourceFiles(dir: string, out: string[] = []): string[] {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name !== "__tests__" && e.name !== "node_modules") sourceFiles(p, out);
    } else if (/\.tsx?$/.test(e.name) && !/\.(test|d)\.tsx?$/.test(e.name)) out.push(p);
  }
  return out;
}

const isUz = (n: ts.Node) => (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) && n.text === "uz";
const nameOf = (n: ts.Node | undefined) => (n && (ts.isIdentifier(n) || ts.isStringLiteral(n)) ? n.text : null);

/** Ветка, в которой locale — "uz": "then" | "else" | null. */
function uzBranch(cond: ts.Expression): "then" | "else" | null {
  while (ts.isParenthesizedExpression(cond)) cond = cond.expression;
  if (!ts.isBinaryExpression(cond) || !(isUz(cond.left) || isUz(cond.right))) return null;
  const k = cond.operatorToken.kind;
  if (k === ts.SyntaxKind.EqualsEqualsEqualsToken || k === ts.SyntaxKind.EqualsEqualsToken) return "then";
  if (k === ts.SyntaxKind.ExclamationEqualsEqualsToken || k === ts.SyntaxKind.ExclamationEqualsToken) return "else";
  return null;
}

/** Имена параметров функций файла: f(name, ru, uz, en) → третий аргумент — узбекский. */
function paramNames(sf: ts.SourceFile): Map<string, string[]> {
  const out = new Map<string, string[]>();
  const names = (ps: ts.NodeArray<ts.ParameterDeclaration>) => ps.map((p) => nameOf(p.name) ?? "");
  sf.forEachChild(function visit(n) {
    if (ts.isFunctionDeclaration(n) && n.name) out.set(n.name.text, names(n.parameters));
    if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.initializer && (ts.isArrowFunction(n.initializer) || ts.isFunctionExpression(n.initializer)))
      out.set(n.name.text, names(n.initializer.parameters));
    n.forEachChild(visit);
  });
  return out;
}

function inUzContext(node: ts.Node, params: Map<string, string[]>): boolean {
  let child: ts.Node = node;
  for (let p = node.parent; p; child = p, p = p.parent) {
    if (ts.isPropertyAssignment(p) && child === p.initializer && nameOf(p.name) === "uz") return true;
    if (ts.isConditionalExpression(p)) {
      const b = uzBranch(p.condition);
      if ((b === "then" && child === p.whenTrue) || (b === "else" && child === p.whenFalse)) return true;
    }
    if (ts.isIfStatement(p)) {
      const b = uzBranch(p.expression);
      if ((b === "then" && child === p.thenStatement) || (b === "else" && child === p.elseStatement)) return true;
    }
    if (ts.isCaseClause(p) && isUz(p.expression)) return true;
    if (ts.isCallExpression(p) && ts.isIdentifier(p.expression)) {
      const i = p.arguments.indexOf(child as ts.Expression);
      if (i >= 0 && params.get(p.expression.text)?.[i] === "uz") return true;
    }
  }
  return false;
}

/** Атрибуты JSX, в которых текст для человека; остальные (className, href…) не текст. */
const TEXT_ATTRS = new Set(["aria-label", "aria-description", "title", "alt", "placeholder", "label", "content", "summary"]);
const NOT_TEXT_KEYS = /^(href|url|src|image|icon|slug|id|key|className|type|path|anchor|link|kind|tone|variant|field|code|cover|poster|video|photo|gallery|hreflang|locale|ogLocale)$/;

function isText(n: ts.Node): boolean {
  const p = n.parent;
  if (ts.isPropertyAssignment(p) && p.name === n) return false;
  if (ts.isPropertyAssignment(p) && p.initializer === n && NOT_TEXT_KEYS.test(nameOf(p.name) ?? "")) return false;
  if (ts.isElementAccessExpression(p) || ts.isLiteralTypeNode(p) || ts.isImportDeclaration(p) || ts.isExportDeclaration(p)) return false;
  const attr = p && ts.isJsxExpression(p) ? p.parent : p;
  if (attr && ts.isJsxAttribute(attr)) return TEXT_ATTRS.has(attr.name.getText());
  return true;
}

type Hit = { at: string; words: string[] };

function scan(): { uzLiterals: number; old: Hit[] } {
  const old: Hit[] = [];
  let uzLiterals = 0;
  for (const file of sourceFiles(SRC)) {
    const text = fs.readFileSync(file, "utf8");
    const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const params = paramNames(sf);
    const rel = path.relative(process.cwd(), file).split(path.sep).join("/");
    sf.forEachChild(function visit(n) {
      if (
        (ts.isStringLiteral(n) ||
          ts.isNoSubstitutionTemplateLiteral(n) ||
          ts.isTemplateHead(n) ||
          ts.isTemplateMiddle(n) ||
          ts.isTemplateTail(n) ||
          ts.isJsxText(n)) &&
        n.parent &&
        isText(n) &&
        inUzContext(n, params)
      ) {
        uzLiterals++;
        const words = oldUzbekWords(n.text);
        if (words.length) old.push({ at: `${rel}:${sf.getLineAndCharacterOfPosition(n.getStart()).line + 1}`, words });
      }
      n.forEachChild(visit);
    });
  }
  return { uzLiterals, old };
}

describe("узбекские тексты в коде — новой латиницей", () => {
  const { uzLiterals, old } = scan();

  it("сканер видит узбекские тексты (не пустой проход)", () => {
    expect(uzLiterals).toBeGreaterThan(1000);
  });

  it("ни одного слова старой латиницей (oʻ gʻ sh ch → ö ğ ş ç, см. src/lib/uz-alphabet.ts)", () => {
    expect(old.map((h) => `${h.at}  ${h.words.join(" ")}`)).toEqual([]);
  });
});
