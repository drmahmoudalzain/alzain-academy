"use client";

import { Loader2, LockKeyhole } from "lucide-react";
import type { ReactNode } from "react";
import { EmptyState } from "@/components/ui/empty-state";
import { useAuth } from "@/lib/auth/session";
import {
  isBachelorTrack,
  isOtherTrack,
  type TrackAudience,
} from "@/lib/auth/track";

type TrackGuardProps = {
  audience: TrackAudience;
  children: ReactNode;
};

export function TrackGuard({ audience, children }: TrackGuardProps) {
  const { status, profile } = useAuth();

  if (status === "loading" || !profile) {
    return (
      <div className="grid min-h-48 place-items-center text-az-muted">
        <Loader2 className="h-5 w-5 animate-spin text-az-gold" aria-hidden="true" />
        <p className="mt-2 text-xs font-semibold">جارٍ التحقق من المسار…</p>
      </div>
    );
  }

  const allowed =
    audience === "bachelor"
      ? isBachelorTrack(profile.track)
      : isOtherTrack(profile.track);

  if (!allowed) {
    return (
      <EmptyState
        icon={LockKeyhole}
        title={
          audience === "bachelor"
            ? "الاختبارات مخصصة لطلاب البكالوريوس"
            : "الواجبات مخصصة للمسارات الأخرى"
        }
        description="هذه الصفحة غير متاحة لمسارك الدراسي. استخدم الزر المخصص لمسارك من لوحة التحكم."
      />
    );
  }

  return <>{children}</>;
}
