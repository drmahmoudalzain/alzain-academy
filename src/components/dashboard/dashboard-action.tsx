import { ArrowLeft, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/cn";

export type DashboardActionTone = "primary" | "secondary" | "quiet";

const tones: Record<DashboardActionTone, string> = {
  primary:
    "border-az-gold bg-az-gold text-az-navy-deep shadow-az-md hover:bg-az-gold-light",
  secondary:
    "border-az-line bg-az-surface text-az-ink shadow-az-sm hover:border-az-gold/50 hover:bg-az-gold/5",
  quiet:
    "border-transparent bg-transparent text-az-muted hover:bg-az-subtle hover:text-az-ink",
};

const iconTones: Record<DashboardActionTone, string> = {
  primary: "bg-az-navy/10 text-az-navy-deep",
  secondary: "bg-az-gold/10 text-az-gold-dark",
  quiet: "bg-az-subtle text-az-muted",
};

const descriptionTones: Record<DashboardActionTone, string> = {
  primary: "text-az-navy-deep/70",
  secondary: "text-az-muted",
  quiet: "text-az-muted",
};

const labelTones: Record<DashboardActionTone, string> = {
  primary: "",
  secondary: "",
  quiet: "text-az-ink",
};

const interactions: Record<DashboardActionTone, string> = {
  primary:
    "hover:-translate-y-px active:translate-y-px active:shadow-none",
  secondary:
    "hover:-translate-y-px hover:shadow-az-md active:translate-y-px active:shadow-none",
  quiet: "active:translate-y-px active:bg-az-subtle",
};

type DashboardActionProps = {
  href: string;
  icon: LucideIcon;
  label: string;
  description?: string;
  tone?: DashboardActionTone;
  badge?: string;
  className?: string;
};

export function DashboardAction({
  href,
  icon: Icon,
  label,
  description,
  tone = "secondary",
  badge,
  className,
}: DashboardActionProps) {
  return (
    <Link
      href={href}
      className={cn(
        "group flex min-h-12 items-center gap-3 rounded-az-md border px-3.5 py-3 transition-[transform,box-shadow,background-color,border-color] duration-150 ease-out motion-reduce:transition-none",
        tones[tone],
        interactions[tone],
        className,
      )}
    >
      <span
        className={cn(
          "grid h-9 w-9 shrink-0 place-items-center rounded-full",
          iconTones[tone],
        )}
      >
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>

      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
          <span className={labelTones[tone]}>{label}</span>
          {badge ? (
            <span
              className={cn(
                "rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
                tone === "primary"
                  ? "bg-az-navy/10 text-az-navy-deep"
                  : "bg-az-gold/10 text-az-gold-dark",
              )}
            >
              {badge}
            </span>
          ) : null}
        </span>
        {description ? (
          <span
            className={cn(
              "mt-0.5 block text-[11px] leading-5",
              descriptionTones[tone],
            )}
          >
            {description}
          </span>
        ) : null}
      </span>

      <ArrowLeft
        className={cn(
          "h-4 w-4 shrink-0 transition-transform duration-150 ease-out motion-reduce:transition-none group-hover:-translate-x-0.5",
          tone === "primary" ? "text-az-navy-deep/60" : "text-az-muted",
        )}
        aria-hidden="true"
      />
    </Link>
  );
}
