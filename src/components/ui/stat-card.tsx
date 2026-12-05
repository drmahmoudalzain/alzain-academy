import { TrendingDown, TrendingUp, type LucideIcon } from "lucide-react";
import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Card } from "./card";

export type StatTone = "navy" | "gold" | "success" | "warning" | "danger" | "info";

const tones: Record<StatTone, string> = {
  navy: "bg-az-navy/5 text-az-navy",
  gold: "bg-az-gold/10 text-az-gold-dark",
  success: "bg-az-ok-bg text-az-ok",
  warning: "bg-az-warn-bg text-az-warn",
  danger: "bg-az-danger-bg text-az-danger",
  info: "bg-az-info-bg text-az-info",
};

export type StatCardProps = {
  label: string;
  value: ReactNode;
  hint?: string;
  icon?: LucideIcon;
  tone?: StatTone;
  delta?: {
    value: string;
    direction: "up" | "down";
  };
};

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "navy",
  delta,
}: StatCardProps) {
  const TrendIcon = delta?.direction === "down" ? TrendingDown : TrendingUp;

  return (
    <Card className="flex items-start justify-between gap-3 p-4">
      <div className="min-w-0">
        <p className="text-xs font-semibold text-az-muted">{label}</p>
        <p className="mt-1 text-2xl font-bold leading-tight text-az-ink">{value}</p>
        {hint ? (
          <p className="mt-1 text-[11px] leading-5 text-az-muted">{hint}</p>
        ) : null}
        {delta ? (
          <p
            className={cn(
              "mt-2 inline-flex items-center gap-1 text-[11px] font-semibold",
              delta.direction === "up" ? "text-az-ok" : "text-az-danger",
            )}
          >
            <TrendIcon className="h-3.5 w-3.5" aria-hidden="true" />
            {delta.value}
          </p>
        ) : null}
      </div>

      {Icon ? (
        <span
          className={cn(
            "grid h-10 w-10 shrink-0 place-items-center rounded-az-sm",
            tones[tone],
          )}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
      ) : null}
    </Card>
  );
}

export function StatGrid({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("grid gap-3 sm:grid-cols-2 lg:grid-cols-4", className)}
      {...props}
    />
  );
}
