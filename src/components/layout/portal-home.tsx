import { Construction } from "lucide-react";
import type { ReactNode } from "react";
import { EmptyState } from "@/components/ui/empty-state";
import { PORTALS, type PortalKey } from "@/lib/portals";

type PortalHomeProps = {
  portal: PortalKey;
  children?: ReactNode;
};

export function PortalHome({ portal, children }: PortalHomeProps) {
  const config = PORTALS[portal];

  return (
    <>
      <section className="rounded-az-xl bg-[linear-gradient(135deg,var(--az-navy-deep),var(--az-navy-mid))] p-6 text-white shadow-lg sm:p-8">
        <span className="inline-flex items-center gap-2 rounded-full border border-az-gold/35 bg-az-gold/10 px-3 py-1 text-xs font-semibold text-az-gold-light">
          {config.label}
        </span>
        <h2 className="mt-4 text-2xl font-bold sm:text-3xl">{config.title}</h2>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-white/65">
          {config.description}
        </p>
      </section>

      {children}

      <EmptyState
        className="mt-4"
        icon={Construction}
        title="الواجهة قيد النقل"
        description="تم تجهيز مسار البوابة وربطه بالهيكل المشترك. ستُنقل بيانات البوابة في المهام التالية."
      />
    </>
  );
}
