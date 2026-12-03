"use client";

import {
  BookOpen,
  FileBarChart,
  LayoutDashboard,
  Scale,
  Users,
  Video,
  X,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type RefObject } from "react";
import type { NavIcon, NavSection } from "./nav";

const ICONS: Record<NavIcon, LucideIcon> = {
  home: LayoutDashboard,
  users: Users,
  courses: BookOpen,
  lectures: Video,
  reports: FileBarChart,
};

type SidebarPanelProps = {
  portalLabel: string;
  nav: NavSection[];
  onNavigate?: () => void;
  onClose?: () => void;
  closeButtonRef?: RefObject<HTMLButtonElement | null>;
};

function SidebarPanel({
  portalLabel,
  nav,
  onNavigate,
  onClose,
  closeButtonRef,
}: SidebarPanelProps) {
  const rawPathname = usePathname();
  const pathname = rawPathname.replace(/\/+$/, "") || "/";

  return (
    <>
      <div className="flex items-center gap-3 border-b border-az-line px-5 py-4">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-az-md bg-az-navy text-az-gold-light">
          <Scale className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-az-ink">أكاديمية آل الزين</p>
          <p className="truncate text-[11px] text-az-muted">{portalLabel}</p>
        </div>
        {onClose ? (
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="إغلاق القائمة"
            className="grid h-9 w-9 place-items-center rounded-az-sm border border-az-line text-az-muted transition-colors hover:bg-az-subtle hover:text-az-ink"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      <nav aria-label="التنقل الرئيسي" className="flex-1 overflow-y-auto px-3 py-4">
        {nav.map((section) => (
          <div key={section.title} className="mb-4 last:mb-0">
            <p className="px-3 pb-1.5 text-[11px] font-semibold text-az-muted">
              {section.title}
            </p>
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = ICONS[item.icon];
                const href = item.href?.replace(/\/+$/, "") || "/";
                const active = item.href ? href === pathname : false;
                const content = (
                  <>
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </>
                );
                const base =
                  "flex min-h-10 items-center gap-2.5 rounded-az-sm border-s-[3px] px-3 text-sm transition-colors";

                return (
                  <li key={item.label}>
                    {item.href ? (
                      <Link
                        href={item.href}
                        onClick={onNavigate}
                        aria-current={active ? "page" : undefined}
                        className={
                          active
                            ? `${base} border-az-gold bg-az-gold/10 font-semibold text-az-ink`
                            : `${base} border-transparent font-medium text-az-muted hover:bg-az-subtle hover:text-az-ink`
                        }
                      >
                        {content}
                      </Link>
                    ) : (
                      <span
                        aria-disabled="true"
                        className={`${base} cursor-not-allowed border-transparent font-medium text-az-muted/60`}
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
    </>
  );
}

type SidebarProps = {
  portalLabel: string;
  nav: NavSection[];
  open: boolean;
  onClose: () => void;
};

export function Sidebar({ portalLabel, nav, open, onClose }: SidebarProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) {
      closeButtonRef.current?.focus();
    }
  }, [open]);

  return (
    <>
      <aside
        id="app-sidebar"
        aria-label="القائمة الجانبية"
        className="hidden w-64 shrink-0 border-e border-az-line bg-az-surface lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col"
      >
        <SidebarPanel portalLabel={portalLabel} nav={nav} />
      </aside>

      <div
        inert={!open}
        className={`fixed inset-0 z-50 lg:hidden ${open ? "" : "pointer-events-none"}`}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق القائمة"
          tabIndex={-1}
          className={`absolute inset-0 bg-az-navy-deep/40 backdrop-blur-[2px] transition-opacity duration-200 ${
            open ? "opacity-100" : "opacity-0"
          }`}
        />

        <aside
          id="app-sidebar-mobile"
          role="dialog"
          aria-modal="true"
          aria-label="القائمة الجانبية"
          className={`absolute inset-y-0 start-0 flex w-72 max-w-[85vw] flex-col bg-az-surface shadow-az-lg transition-transform duration-200 ${
            open ? "translate-x-0" : "translate-x-full"
          }`}
        >
          <SidebarPanel
            portalLabel={portalLabel}
            nav={nav}
            onNavigate={onClose}
            onClose={onClose}
            closeButtonRef={closeButtonRef}
          />
        </aside>
      </div>
    </>
  );
}
