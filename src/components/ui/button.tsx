import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type ButtonVariant =
  | "primary"
  | "gold"
  | "outline"
  | "inverse"
  | "ghost"
  | "link"
  | "danger"
  | "success";

export type ButtonSize = "sm" | "md" | "lg" | "icon";

const base =
  "inline-flex items-center justify-center gap-2 rounded-az-sm font-semibold transition-[transform,box-shadow,background-color,border-color,color] duration-150 ease-out motion-reduce:transition-none disabled:pointer-events-none disabled:opacity-50";

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-az-navy text-white shadow-az-sm hover:bg-az-navy-mid hover:shadow-az-md",
  gold: "bg-az-gold text-az-navy-deep shadow-az-sm hover:bg-az-gold-light hover:shadow-az-md",
  outline:
    "border border-az-line bg-az-surface text-az-ink shadow-az-sm hover:border-az-line-strong hover:bg-az-subtle hover:shadow-az-md",
  inverse:
    "border border-white/20 bg-white/[0.06] text-white shadow-az-sm backdrop-blur-sm hover:border-white/35 hover:bg-white/10 hover:shadow-az-md",
  ghost: "text-az-ink hover:bg-az-subtle",
  link: "!px-0 text-az-info hover:text-az-ink hover:underline underline-offset-4",
  danger:
    "bg-az-danger text-white shadow-az-sm hover:opacity-90 hover:shadow-az-md",
  success:
    "bg-az-ok text-white shadow-az-sm hover:opacity-90 hover:shadow-az-md",
};

const sizes: Record<ButtonSize, string> = {
  sm: "min-h-9 px-3 text-xs",
  md: "min-h-10 px-4 text-sm",
  lg: "min-h-12 px-5 text-base",
  icon: "h-11 w-11 p-0 sm:h-9 sm:w-9",
};

type ButtonClassOptions = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
};

export function buttonClass({
  variant = "primary",
  size = "md",
  fullWidth = false,
}: ButtonClassOptions = {}) {
  const interaction =
    variant === "link"
      ? ""
      : "hover:-translate-y-px active:translate-y-px active:shadow-none";

  return cn(
    base,
    variants[variant],
    sizes[size],
    interaction,
    fullWidth && "w-full",
  );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & ButtonClassOptions;

export function Button({
  variant = "primary",
  size = "md",
  fullWidth = false,
  type = "button",
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(buttonClass({ variant, size, fullWidth }), className)}
      {...props}
    />
  );
}
