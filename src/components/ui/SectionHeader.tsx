import { RevealTitle } from "@/components/scenes/Reveal";
import { titleLines } from "@/lib/title-lines";

type SectionHeaderProps = {
  eyebrow?: string;
  title: string;
  text?: string;
  align?: "left" | "center";
  className?: string;
};

/**
 * Заголовок раздела (30.12.2026, рисунок витрины): крупно, в две строки,
 * слова выезжают из-под маски, вторая строка — курсивом золотом. Где делить
 * строку, решает lib/title-lines.ts.
 */
export function SectionHeader({ eyebrow, title, text, align = "left", className = "" }: SectionHeaderProps) {
  const center = align === "center";
  return (
    <div className={`sc-head ${center ? "sc-head--center mx-auto text-center" : ""} max-w-4xl ${className}`}>
      {eyebrow ? <p className="sc-eyebrow">{eyebrow}</p> : null}
      <RevealTitle text={titleLines(title).join("\n")} className="sc-title" />
      {text ? <p className="sc-head-text motion-reveal">{text}</p> : null}
    </div>
  );
}
