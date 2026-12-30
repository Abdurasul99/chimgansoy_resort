import { Fragment, type CSSProperties } from "react";

/**
 * Строка, которая поднимается по буквам. Чистый CSS с задержкой на букву:
 * заголовок — самое крупное, что видит гость, и ждать ради него JavaScript
 * нельзя. Слова не рвутся внутри; диктору и поиску — целая строка.
 */
export function Rise({ text, from = 0, className = "" }: { text: string; from?: number; className?: string }) {
  let n = from;
  const words = text.split(" ");
  return (
    <span className={`sc-rise-line ${className}`}>
      <span className="sr-only">{text}</span>
      {words.map((word, w) => (
        <Fragment key={`${w}-${word}`}>
          <span className="sc-rise-word" aria-hidden="true">
            {Array.from(word).map((ch) => {
              const i = n++;
              return (
                <span key={i} className="sc-rise-ch" style={{ "--i": i } as CSSProperties}>
                  {ch}
                </span>
              );
            })}
          </span>
          {w < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </span>
  );
}
