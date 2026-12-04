import type {
  InputHTMLAttributes,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { cn } from "@/lib/cn";

export const controlBase =
  "w-full rounded-az-sm border border-az-line bg-az-surface text-sm text-az-ink transition-colors placeholder:text-az-muted/70 hover:border-az-line-strong focus:border-az-gold disabled:cursor-not-allowed disabled:bg-az-subtle disabled:opacity-60 aria-invalid:border-az-danger";

export function Input({ className, type = "text", ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      type={type}
      className={cn(controlBase, "min-h-10 px-3", className)}
      {...props}
    />
  );
}

export function Select({
  className,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(controlBase, "min-h-10 pe-8 ps-3", className)} {...props}>
      {children}
    </select>
  );
}

export function Textarea({
  className,
  rows = 4,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      rows={rows}
      className={cn(controlBase, "resize-y px-3 py-2 leading-6", className)}
      {...props}
    />
  );
}
