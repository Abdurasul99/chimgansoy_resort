import type { CSSProperties, ReactNode } from "react";
import type { ImageAsset } from "@/content/types";
import type { Locale } from "@/i18n/config";
import { NightSparkles } from "@/components/motion/NightSparkles";
import { PageHeroStage } from "@/components/scenes/PageHeroStage";
import { Rise } from "@/components/scenes/Rise";
import { frameStyle, imageStyle, optimizedSrc } from "@/lib/images";
import { text } from "@/lib/localize";
import { isLongTitle, longestWord, titleLines } from "@/lib/title-lines";

/**
 * Первый экран внутренней страницы (30.12.2026, рисунок витрины): кадр во всю
 * ширину медленно отъезжает, заголовок поднимается по буквам — вторая строка
 * курсивом золотом, при прокрутке экран уходит в ночь.
 *
 * Фон: либо кадр из реестра с тремя подписями, либо загруженный оператором —
 * у такого подпись одна, и притворяться, что их три, незачем.
 */
type PageHeroProps = {
  locale: Locale;
  title: string;
  lead: string;
  image?: ImageAsset;
  frame?: { src: string; localSrc?: string; position?: string };
  frameAlt?: string;
  eyebrow?: string;
  /** tall — страница домика; compact — документы и бронь: там пришли за текстом. */
  size?: "page" | "tall" | "compact";
  /** Плашки и кнопки под подзаголовком. */
  children?: ReactNode;
};

const delay = (s: string) => ({ "--d": s }) as CSSProperties;

export function PageHero({ locale, title, lead, image, frame, frameAlt, eyebrow, size = "page", children }: PageHeroProps) {
  const style = image ? imageStyle(image) : frameStyle(frame ?? { src: "" });
  const alt = image ? text(image.alt, locale) : (frameAlt ?? "");
  const lines = titleLines(title);
  // Фон из CSS браузер находит последним; те же адреса и граница, что у
  // --bg-sm/--bg-lg (globals.css), — качаем вместе со стилями.
  const photo = image ? (image.localSrc ?? image.src) : (frame?.localSrc ?? frame?.src);
  return (
    <>
      {photo ? (
        <>
          <link rel="preload" as="image" href={optimizedSrc(photo, 1080)} media="(max-width: 639px)" fetchPriority="high" />
          <link rel="preload" as="image" href={optimizedSrc(photo, 1920)} media="(min-width: 640px)" fetchPriority="high" />
        </>
      ) : null}
      <PageHeroStage
        label={title}
        className={size === "page" ? "" : `sc-ph--${size}`}
        media={
          <>
            <div className="sc-ph-photo" style={style} role="img" aria-label={alt} />
            <NightSparkles />
            <div className="sc-ph-shade" />
          </>
        }
      >
        {eyebrow ? (
          <p className="sc-kicker sc-in" style={delay("0.05s")}>
            {eyebrow}
          </p>
        ) : null}
        <h1 className={`sc-ph-title${isLongTitle(title) ? " sc-ph-title--long" : ""}`} style={{ "--w": longestWord(title) } as CSSProperties}>
          {lines.map((line, i) => (
            <Rise key={line} text={line} from={i * Array.from(lines[0]).length} className={i ? "sc-it" : ""} />
          ))}
        </h1>
        {lead ? (
          <p className="sc-ph-lead sc-in" style={delay("0.55s")}>
            {lead}
          </p>
        ) : null}
        {children ? (
          <div className="sc-ph-extra sc-in" style={delay("0.75s")}>
            {children}
          </div>
        ) : null}
      </PageHeroStage>
    </>
  );
}
