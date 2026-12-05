"use client";

import { Loader2 } from "lucide-react";
import type { ReactNode } from "react";
import { RequireAuth } from "@/components/auth/require-auth";
import { portalKeyFor } from "@/lib/auth/login";
import { useAuth } from "@/lib/auth/session";
import { PORTALS } from "@/lib/portals";
import { AppShell } from "./app-shell";

type SharedPageProps = {
  title: string;
  subtitle?: string;
  children: ReactNode;
};

/**
 * هيكل الصفحات المشتركة بين البوابات (إشعارات/منتدى/مكتبة…):
 * يعرض شريط البوابة الخاص بالحساب الحالي مع حارس جلسة.
 */
export function SharedPage({ title, subtitle, children }: SharedPageProps) {
  const { profile } = useAuth();
  const key = portalKeyFor(profile?.role, profile?.platform_id);
  const config = key ? PORTALS[key] : null;

  return (
    <RequireAuth>
      {config ? (
        <AppShell
          title={title}
          subtitle={subtitle ?? config.label}
          portalLabel={config.label}
          nav={config.nav}
          backHref="/"
        >
          {children}
        </AppShell>
      ) : (
        <div className="grid min-h-dvh place-items-center bg-az-bg">
          <div className="flex flex-col items-center gap-3 text-az-muted">
            <Loader2
              className="h-6 w-6 animate-spin text-az-gold"
              aria-hidden="true"
            />
            <p className="text-xs font-semibold">جارٍ تحميل الحساب…</p>
          </div>
        </div>
      )}
    </RequireAuth>
  );
}
