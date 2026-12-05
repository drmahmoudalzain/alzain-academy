import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type EmptyStateProps = {
  icon?: LucideIcon;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
};

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      role="status"
      className={cn(
        "flex flex-col items-center justify-center rounded-az-md border border-dashed border-az-line bg-az-subtle px-6 py-10 text-center",
        className,
      )}
    >
      {Icon ? (
        <span className="grid h-12 w-12 place-items-center rounded-az-md bg-az-navy/5 text-az-muted">
          <Icon className="h-6 w-6" aria-hidden="true" />
        </span>
      ) : null}

      <p className="mt-3 text-sm font-bold text-az-ink">{title}</p>
      {description ? (
        <p className="mt-1 max-w-sm text-xs leading-5 text-az-muted">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
