import { cn } from "@/lib/cn";

const SOURCE_SIZES = [32, 64, 128, 256, 512] as const;

function sourceFor(target: number): number {
  return (
    SOURCE_SIZES.find((size) => size >= target) ??
    SOURCE_SIZES[SOURCE_SIZES.length - 1]
  );
}

type BrandMarkProps = {
  size?: number;
  className?: string;
  decorative?: boolean;
  priority?: boolean;
};

export function BrandMark({
  size = 48,
  className,
  decorative = false,
  priority = false,
}: BrandMarkProps) {
  const one = sourceFor(size);
  const two = sourceFor(size * 2);

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/brand/alzain-seal-${one}.png`}
      srcSet={`/brand/alzain-seal-${one}.png 1x, /brand/alzain-seal-${two}.png 2x`}
      width={size}
      height={size}
      alt={decorative ? "" : "شعار أكاديمية آل الزين للعلوم القانونية والعدلية"}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
      className={cn("shrink-0 rounded-full object-contain", className)}
    />
  );
}
