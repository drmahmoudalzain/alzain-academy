"use client";

import { Loader2 } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { portalKeyFor } from "@/lib/auth/login";
import { useAuth } from "@/lib/auth/session";
import type { PortalKey } from "@/lib/portals";

/**
 * حارس البوابات على العميل: لا تُعرض صفحة البوابة إلا بجلسة صالحة.
 * عدم وجود جلسة يحوّل إلى /login مع حفظ الوجهة الأصلية.
 * وعند معرفة دور الحساب يُعيد المستخدم إلى بوابته إن حاول فتح بوابة أخرى.
 */
export function RequireAuth({
  children,
  portal,
}: {
  children: ReactNode;
  portal?: PortalKey;
}) {
  const { status, profile } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const accountPortal = portalKeyFor(profile?.role, profile?.platform_id);
  const wrongPortal = Boolean(portal && accountPortal && accountPortal !== portal);

  useEffect(() => {
    if (status !== "anonymous") {
      return;
    }

    const next = `${pathname}${window.location.search}`;
    router.replace(`/login?next=${encodeURIComponent(next)}`);
  }, [status, pathname, router]);

  useEffect(() => {
    if (wrongPortal && accountPortal) {
      router.replace(`/${accountPortal}`);
    }
  }, [wrongPortal, accountPortal, router]);

  if (status === "authenticated" && !wrongPortal) {
    return <>{children}</>;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="grid min-h-dvh place-items-center bg-az-bg"
    >
      <div className="flex flex-col items-center gap-3 text-az-muted">
        <Loader2
          className="h-6 w-6 animate-spin text-az-gold"
          aria-hidden="true"
        />
        <p className="text-xs font-semibold">
          {wrongPortal ? "جارٍ التحويل إلى بوابتك…" : "جارٍ التحقق من الجلسة…"}
        </p>
      </div>
    </div>
  );
}
