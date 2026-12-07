"use client";

import { MoreHorizontal } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { normalizePath, type NavItem } from "./nav";
import { NAV_ICONS } from "./nav-icons";

type BottomNavProps = {
  items: NavItem[];
  menuOpen: boolean;
  onMore: () => void;
};

export function BottomNav({ items, menuOpen, onMore }: BottomNavProps) {
  const pathname = normalizePath(usePathname());

  return (
    <nav
      aria-label="تنقل الجوال"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-az-line bg-az-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden print:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {items.map((item) => {
          const Icon = NAV_ICONS[item.icon];
          const active = item.href ? normalizePath(item.href) === pathname : false;
          const content = (
            <>
              <span
                className={`grid h-6 w-11 place-items-center rounded-full transition-colors ${
                  active ? "bg-az-gold/15 text-az-gold-dark" : "text-az-muted"
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <span
                className={`max-w-full truncate text-[10px] ${
                  active ? "font-bold text-az-ink" : "font-medium"
                }`}
              >
                {item.label}
              </span>
            </>
          );

          return (
            <li key={item.label}>
              {item.href ? (
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 ${
                    active ? "" : "text-az-muted"
                  }`}
                >
                  {content}
                </Link>
              ) : (
                <span
                  aria-disabled="true"
                  className="flex min-h-14 cursor-not-allowed flex-col items-center justify-center gap-0.5 px-1 text-az-muted/50"
                >
                  {content}
                </span>
              )}
            </li>
          );
        })}

        <li>
          <button
            type="button"
            onClick={onMore}
            aria-label="المزيد"
            aria-expanded={menuOpen}
            aria-controls="app-sidebar-mobile"
            className="flex min-h-14 w-full flex-col items-center justify-center gap-0.5 px-1 text-az-muted"
          >
            <span className="grid h-6 w-11 place-items-center rounded-full">
              <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-[10px] font-medium">المزيد</span>
          </button>
        </li>
      </ul>
    </nav>
  );
}
