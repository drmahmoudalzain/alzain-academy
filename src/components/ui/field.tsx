import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type FieldProps = {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
};

export function Field({
  id,
  label,
  hint,
  error,
  required = false,
  className,
  children,
}: FieldProps) {
  const descriptionId = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={id} className="flex items-center gap-1 text-xs font-semibold text-az-ink">
        {label}
        {required ? (
          <span className="text-az-danger" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>

      {children}

      {error ? (
        <p id={descriptionId} role="alert" className="text-[11px] font-medium text-az-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={descriptionId} className="text-[11px] leading-5 text-az-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
