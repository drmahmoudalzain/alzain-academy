"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useAuth } from "@/lib/auth/session";
import { trackAudience } from "@/lib/auth/track";
import { BottomNav } from "./bottom-nav";
import type { NavSection } from "./nav";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";

type AppShellProps = {
  title: string;
  subtitle?: string;
  portalLabel: string;
  nav: NavSection[];
  backHref?: string;
  actions?: ReactNode;
  notificationCount?: number;
  children: ReactNode;
};

export function AppShell({
  title,
  subtitle,
  portalLabel,
  nav,
  backHref,
  actions,
  notificationCount,
  children,
}: AppShellProps) {
  const { profile } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const audience = trackAudience(profile?.track);
  const visibleNav = nav
    .map((section) => ({
      ...section,
      items: section.items.filter(
        (item) => !item.audience || item.audience === audience,
      ),
    }))
    .filter((section) => section.items.length > 0);

  const closeMenu = useCallback(() => {
    setMenuOpen(false);
    requestAnimationFrame(() => {
      document.getElementById("shell-menu-button")?.focus();
    });
  }, []);

  useEffect(() => {
    if (!menuOpen) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeMenu();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen, closeMenu]);

  const bottomItems = visibleNav
    .flatMap((section) => section.items)
    .slice(0, 4);

  return (
    <div className="min-h-dvh bg-az-bg">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-50 focus:rounded-az-sm focus:bg-az-navy focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        انتقل إلى المحتوى
      </a>

      <div className="mx-auto flex w-full max-w-[1440px]">
        <Sidebar
          portalLabel={portalLabel}
          nav={visibleNav}
          open={menuOpen}
          onClose={closeMenu}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar
            title={title}
            subtitle={subtitle}
            backHref={backHref}
            actions={actions}
            menuOpen={menuOpen}
            onMenuClick={() => setMenuOpen(true)}
            notificationCount={notificationCount}
          />
          <main
            id="main-content"
            className="flex-1 px-4 pb-24 pt-5 sm:px-6 lg:px-8 lg:pb-8"
          >
            {children}
          </main>
        </div>
      </div>

      <BottomNav
        items={bottomItems}
        menuOpen={menuOpen}
        onMore={() => setMenuOpen(true)}
      />
    </div>
  );
}
