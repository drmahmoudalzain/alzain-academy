"use client";

import { Loader2, LogIn, LogOut, Scale, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type RefObject } from "react";
import { portalKeyFor } from "@/lib/auth/login";
import { useAuth } from "@/lib/auth/session";
import { PORTALS } from "@/lib/portals";
import { normalizePath, type NavSection } from "./nav";
import { NAV_ICONS } from "./nav-icons";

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
  const pathname = normalizePath(usePathname());
  const { status, user, profile, signOut } = useAuth();
  const [signingOut, setSigningOut] = useState(false);

  const role =
    profile?.role ??
    (typeof user?.app_metadata?.role === "string"
      ? user.app_metadata.role
      : null);
  const platformId =
    profile?.platform_id ??
    (typeof user?.user_metadata?.platform_id === "string"
      ? user.user_metadata.platform_id
      : null);
  const accountPortal = portalKeyFor(role, platformId);
  const roleLabel = accountPortal ? PORTALS[accountPortal].label : "مستخدم الأكاديمية";
  const displayName =
    profile?.name ??
    (typeof user?.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name
      : "مستخدم الأكاديمية");
  const initial = displayName.trim().charAt(0) || "م";

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOut();
    } catch {
      setSigningOut(false);
    }
  }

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
                const Icon = NAV_ICONS[item.icon];
                const href = normalizePath(item.href ?? "/");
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

      <div className="border-t border-az-line px-3 py-3">
        {status === "authenticated" ? (
          <>
            <div className="flex items-center gap-2.5 px-1">
              <span
                aria-hidden="true"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-az-navy text-xs font-bold text-az-gold-light"
              >
                {initial}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-az-ink">
                  {displayName}
                </p>
                <p className="truncate text-[11px] text-az-muted">{roleLabel}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              aria-busy={signingOut}
              className="mt-2.5 flex min-h-9 w-full items-center justify-center gap-2 rounded-az-sm border border-az-line px-3 text-xs font-semibold text-az-muted transition-colors hover:border-az-danger/40 hover:bg-az-danger-bg hover:text-az-danger disabled:opacity-60"
            >
              {signingOut ? (
                <Loader2
                  className="h-3.5 w-3.5 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {signingOut ? "جارٍ الخروج…" : "تسجيل الخروج"}
            </button>
          </>
        ) : status === "loading" ? (
          <p className="px-1 text-[11px] text-az-muted">
            جارٍ التحقق من الجلسة…
          </p>
        ) : (
          <Link
            href="/login"
            className="flex min-h-9 w-full items-center justify-center gap-2 rounded-az-sm bg-az-navy px-3 text-xs font-semibold text-white transition-colors hover:bg-az-navy-mid"
          >
            <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
            تسجيل الدخول
          </Link>
        )}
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
