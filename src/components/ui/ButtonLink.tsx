import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "./Icon";

type ButtonLinkProps = {
  href: string;
  children: ReactNode;
  variant?: "primary" | "secondary" | "ghost" | "light";
  className?: string;
  icon?: "arrow" | "phone" | "whatsapp" | "telegram" | "instagram";
  external?: boolean;
  /** Same-tab full page navigation (plain <a>) — e.g. so the Exely engine
   *  embeds on the booking page, which only happens on a full load. */
  reload?: boolean;
};

const variants = {
  primary:
    "bg-gradient-to-b from-[#ffdf98] via-[var(--sun)] to-[#f6bf55] text-[var(--on-accent)] shadow-[0_18px_44px_-18px_rgba(255,210,122,0.85),inset_0_1px_0_rgba(255,255,255,0.6)] hover:shadow-[0_26px_54px_-18px_rgba(255,210,122,0.95),inset_0_1px_0_rgba(255,255,255,0.6)]",
  secondary: "border border-white/20 bg-white/[0.08] text-white backdrop-blur-md hover:bg-white/[0.14]",
  ghost: "border border-[color:var(--line-strong)] text-[var(--ink)] hover:border-[var(--glow)] hover:text-[var(--accent-ink)] hover:bg-[var(--glow)]/5",
  light: "bg-[var(--paper)] text-[var(--ink)] ring-1 ring-[color:var(--line)] hover:bg-[var(--surface)] shadow-sm",
};

export function ButtonLink({
  href,
  children,
  variant = "primary",
  className = "",
  icon = "arrow",
  external = false,
  reload = false,
}: ButtonLinkProps) {
  const content = (
    <>
      <span>{children}</span>
      <Icon name={icon} className="h-4 w-4 shrink-0 transition-transform duration-300 group-hover:translate-x-0.5" />
    </>
  );

  const classes = `group inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-full px-6 py-3 text-[14.5px] font-bold transition-all duration-300 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sun)]/55 ${variants[variant]} ${className}`;

  if (external) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={classes}>
        {content}
      </a>
    );
  }

  if (reload) {
    return (
      <a href={href} className={classes}>
        {content}
      </a>
    );
  }

  return (
    <Link href={href} className={classes}>
      {content}
    </Link>
  );
}
