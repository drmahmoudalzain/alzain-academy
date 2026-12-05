import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type PillTone =
  | "neutral"
  | "navy"
  | "gold"
  | "success"
  | "warning"
  | "danger"
  | "info";

export type PillSize = "sm" | "md";

const tones: Record<PillTone, string> = {
  neutral: "border-az-line bg-az-subtle text-az-muted",
  navy: "border-az-navy/15 bg-az-navy/5 text-az-navy",
  gold: "border-az-gold/30 bg-az-gold/10 text-az-gold-dark",
  success: "border-az-ok/20 bg-az-ok-bg text-az-ok",
  warning: "border-az-warn/25 bg-az-warn-bg text-az-warn",
  danger: "border-az-danger/20 bg-az-danger-bg text-az-danger",
  info: "border-az-info/20 bg-az-info-bg text-az-info",
};

const sizes: Record<PillSize, string> = {
  sm: "px-2.5 py-0.5 text-[11px]",
  md: "px-3 py-1 text-xs",
};

type PillProps = HTMLAttributes<HTMLSpanElement> & {
  tone?: PillTone;
  size?: PillSize;
  dot?: boolean;
};

export function Pill({
  tone = "neutral",
  size = "sm",
  dot = false,
  className,
  children,
  ...props
}: PillProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border font-semibold",
        tones[tone],
        sizes[size],
        className,
      )}
      {...props}
    >
      {dot ? (
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 shrink-0 rounded-full bg-current"
        />
      ) : null}
      {children}
    </span>
  );
}
