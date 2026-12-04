"use client";

import { RefreshCw, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton, SkeletonGroup } from "@/components/ui/skeleton";
import { useOwnerDashboard } from "@/lib/owner/use-owner-dashboard";

const numberFormat = new Intl.NumberFormat("ar-EG");

function formatCount(value: number | null): string {
  return value === null ? "—" : numberFormat.format(value);
}

export function OwnerSummary() {
  const { status, data, refresh } = useOwnerDashboard();
  const counts = data?.counts;

  const summary = counts
    ? [
        counts.students !== null
          ? `${formatCount(counts.students)} طالبًا`
          : null,
        counts.courses !== null
          ? `${formatCount(counts.courses)} مقررًا نشطًا`
          : null,
        counts.lectures !== null
          ? `${formatCount(counts.lectures)} محاضرة`
          : null,
        counts.assessments !== null
          ? `${formatCount(counts.assessments)} اختبارًا وواجبًا`
          : null,
      ].filter((part): part is string => Boolean(part))
    : [];

  return (
    <Card className="mt-4">
      <CardHeader>
        <div>
          <CardTitle>ملخص بيانات البوابة</CardTitle>
          <p className="mt-1 text-[11px] text-az-muted">
            أرقام مباشرة من قاعدة بيانات الأكاديمية وفق صلاحيات حسابك.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void refresh()}
          disabled={status === "loading"}
        >
          <RefreshCw
            className={
              status === "loading"
                ? "h-3.5 w-3.5 animate-spin"
                : "h-3.5 w-3.5"
            }
            aria-hidden="true"
          />
          تحديث
        </Button>
      </CardHeader>

      <CardContent>
        {status === "loading" ? (
          <SkeletonGroup className="space-y-2">
            <span className="sr-only">جارٍ تحميل الإحصاءات…</span>
            <Skeleton className="h-3 w-full max-w-md" />
            <Skeleton className="h-3 w-2/3" />
          </SkeletonGroup>
        ) : status === "error" || !counts ? (
          <EmptyState
            icon={WifiOff}
            title="تعذّر تحميل الإحصاءات"
            description="تحقّق من الاتصال وصلاحية الحساب ثم أعد المحاولة."
            action={
              <Button size="sm" variant="outline" onClick={() => void refresh()}>
                إعادة المحاولة
              </Button>
            }
          />
        ) : (
          <>
            <p className="text-sm leading-7 text-az-ink">
              {summary.length > 0
                ? `نظرة عامة على البوابات الأربع: ${summary.join(" · ")}.`
                : "لا توجد بيانات لعرضها بعد."}
            </p>
            <p className="mt-2 text-[11px] text-az-muted">
              الطلاب النشطون: {formatCount(counts.activeStudents)} · الأساتذة
              والمساعدون: {formatCount(counts.staff)}
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
