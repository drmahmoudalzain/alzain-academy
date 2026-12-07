"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { RequireAuth } from "@/components/auth/require-auth";
import { portalKeyFor } from "@/lib/auth/login";
import { useAuth } from "@/lib/auth/session";
import { PORTALS, type PortalKey } from "@/lib/portals";
import { AppShell } from "./app-shell";

type SharedPageProps = {
  title: string;
  subtitle?: string;
  children: ReactNode;
  allowedPortals?: PortalKey[];
};

/**
 * هيكل الصفحات المشتركة بين البوابات (إشعارات/منتدى/مكتبة…):
 * يعرض شريط البوابة الخاص بالحساب الحالي مع حارس جلسة.
 */
export function SharedPage({
  title,
  subtitle,
  children,
  allowedPortals,
}: SharedPageProps) {
  const router = useRouter();
  const { profile } = useAuth();
  const key = portalKeyFor(profile?.role, profile?.platform_id);
  const config = key ? PORTALS[key] : null;
  const denied = Boolean(key && allowedPortals && !allowedPortals.includes(key));

  useEffect(() => {
    if (denied && key) {
      router.replace(PORTALS[key].homeHref);
    }
  }, [denied, key, router]);

  return (
    <RequireAuth>
      {config && !denied ? (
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
          <div
            role="status"
            aria-live="polite"
            className="flex flex-col items-center gap-3 text-az-muted"
          >
            <Loader2
              className="h-6 w-6 animate-spin text-az-gold"
              aria-hidden="true"
            />
            <p className="text-xs font-semibold">
              {denied ? "جارٍ تحويلك إلى صفحتك…" : "جارٍ تحميل الحساب…"}
            </p>
          </div>
        </div>
      )}
    </RequireAuth>
  );
}
