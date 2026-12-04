"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { RequireAuth } from "@/components/auth/require-auth";
import { PORTALS, type PortalKey } from "@/lib/portals";
import { AppShell } from "./app-shell";
import { normalizePath } from "./nav";

type PortalChromeProps = {
  portal: PortalKey;
  children: ReactNode;
};

/**
 * هيكل البوابة المشترك: يعيش في layout كل بوابة، ويستنتج عنوان Topbar
 * من مسار الصفحة الحالية وتكوين تنقل البوابة.
 */
export function PortalChrome({ portal, children }: PortalChromeProps) {
  const pathname = normalizePath(usePathname());
  const config = PORTALS[portal];

  const activeItem = config.nav
    .flatMap((section) => section.items)
    .find((item) => item.href && normalizePath(item.href) === pathname);

  return (
    <RequireAuth portal={portal}>
      <AppShell
        title={activeItem?.label ?? config.title}
        subtitle={config.label}
        portalLabel={config.label}
        nav={config.nav}
        backHref="/"
      >
        {children}
      </AppShell>
    </RequireAuth>
  );
}
