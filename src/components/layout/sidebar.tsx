import { Scale } from "lucide-react";
import Link from "next/link";
import type { NavSection } from "./nav";

type SidebarProps = {
  portalLabel: string;
  nav: NavSection[];
};

export function Sidebar({ portalLabel, nav }: SidebarProps) {
  return (
    <aside className="hidden w-64 shrink-0 border-e border-az-line bg-az-surface lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col">
      <div className="flex items-center gap-3 border-b border-az-line px-5 py-4">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-az-md bg-az-navy text-az-gold-light">
          <Scale className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-az-ink">أكاديمية آل الزين</p>
          <p className="truncate text-[11px] text-az-muted">{portalLabel}</p>
        </div>
      </div>

      <nav aria-label="التنقل الرئيسي" className="flex-1 overflow-y-auto px-3 py-4">
        {nav.map((section) => (
          <div key={section.title} className="mb-4 last:mb-0">
            <p className="px-3 pb-1.5 text-[11px] font-semibold text-az-muted">
              {section.title}
            </p>
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = item.icon;
                const content = (
                  <>
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </>
                );

                return (
                  <li key={item.label}>
                    {item.href ? (
                      <Link
                        href={item.href}
                        className="flex min-h-10 items-center gap-2.5 rounded-az-sm px-3 text-sm font-medium text-az-muted transition-colors hover:bg-az-subtle hover:text-az-ink"
                      >
                        {content}
                      </Link>
                    ) : (
                      <span
                        aria-disabled="true"
                        className="flex min-h-10 cursor-not-allowed items-center gap-2.5 rounded-az-sm px-3 text-sm font-medium text-az-muted/60"
                      >
                        {content}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-az-line px-4 py-3">
        <p className="text-xs font-semibold text-az-ink">وضع المعاينة</p>
        <p className="text-[11px] text-az-muted">نسخة الواجهة الجديدة</p>
      </div>
    </aside>
  );
}
