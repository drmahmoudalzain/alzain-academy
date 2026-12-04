import { Search } from "lucide-react";
import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/cn";
import { controlBase } from "./input";

type SearchInputProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  wrapperClassName?: string;
};

export function SearchInput({
  label = "بحث",
  wrapperClassName,
  className,
  type = "search",
  ...props
}: SearchInputProps) {
  return (
    <div className={cn("relative w-full", wrapperClassName)}>
      <Search
        className="pointer-events-none absolute inset-y-0 start-3 my-auto h-4 w-4 text-az-muted"
        aria-hidden="true"
      />
      <input
        type={type}
        aria-label={label}
        className={cn(controlBase, "min-h-10 pe-3 ps-9", className)}
        {...props}
      />
    </div>
  );
}
