import { cn } from "@/lib/cn";
import { avatarPublicUrl } from "@/lib/shared/account";

type AvatarSize = "sm" | "md" | "lg";

const SIZE_CLASSES: Record<AvatarSize, string> = {
  sm: "h-8 w-8 text-[10px]",
  md: "h-9 w-9 text-xs",
  lg: "h-16 w-16 text-2xl",
};

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}` || "؟";
}

type AvatarProps = {
  name: string;
  path?: string | null;
  size?: AvatarSize;
  className?: string;
};

export function Avatar({ name, path, size = "md", className }: AvatarProps) {
  const url = avatarPublicUrl(path);

  if (url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={url}
        alt=""
        loading="lazy"
        decoding="async"
        className={cn(
          "shrink-0 rounded-full border border-az-line bg-az-subtle object-cover",
          SIZE_CLASSES[size],
          className,
        )}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid shrink-0 place-items-center rounded-full bg-az-navy font-bold text-az-gold-light",
        SIZE_CLASSES[size],
        className,
      )}
    >
      {initialsOf(name)}
    </span>
  );
}
