import { Bell, BellOff, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Pill } from "@/components/ui/pill";
import { Skeleton, SkeletonGroup } from "@/components/ui/skeleton";
import type { OwnerNotification } from "@/lib/owner/dashboard";
import { formatAbsoluteTime, formatRelativeTime } from "@/lib/owner/format";

type OwnerActivityProps = {
  notifications: OwnerNotification[] | null;
  loading: boolean;
  onRetry: () => void;
};

export function OwnerActivity({
  notifications,
  loading,
  onRetry,
}: OwnerActivityProps) {
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>آخر النشاطات</CardTitle>
          <p className="mt-1 text-[11px] text-az-muted">
            آخر الإشعارات المسجلة في المنصة.
          </p>
        </div>
        {!loading && notifications && notifications.length > 0 ? (
          <Pill tone="neutral" size="sm">
            {notifications.length}
          </Pill>
        ) : null}
      </CardHeader>

      <CardContent>
        {loading ? (
          <SkeletonGroup className="space-y-2">
            <span className="sr-only">جارٍ تحميل النشاطات…</span>
            {Array.from({ length: 3 }).map((_, index) => (
              <div
                key={index}
                className="rounded-az-sm border border-az-line bg-az-subtle p-3"
              >
                <Skeleton className="h-3 w-2/3" />
                <Skeleton className="mt-2 h-3 w-full" />
                <Skeleton className="mt-2 h-2.5 w-20" />
              </div>
            ))}
          </SkeletonGroup>
        ) : notifications === null ? (
          <EmptyState
            icon={WifiOff}
            title="تعذّر تحميل النشاطات"
            description="لم نتمكن من قراءة الإشعارات الآن."
            action={
              <Button size="sm" variant="outline" onClick={onRetry}>
                إعادة المحاولة
              </Button>
            }
          />
        ) : notifications.length === 0 ? (
          <EmptyState
            icon={BellOff}
            title="لا توجد نشاطات حديثة"
            description="ستظهر هنا آخر الإشعارات المسجلة في المنصة."
          />
        ) : (
          <ul className="space-y-2">
            {notifications.map((notification) => (
              <li
                key={notification.id}
                className="rounded-az-sm border border-az-line bg-az-subtle p-3"
              >
                <div className="flex items-start gap-2.5">
                  <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-az-gold/10 text-az-gold-dark">
                    <Bell className="h-4 w-4" aria-hidden="true" />
                  </span>

                  <div className="min-w-0">
                    <p className="text-xs font-bold text-az-ink">
                      {notification.title || "إشعار"}
                    </p>
                    {notification.body ? (
                      <p className="mt-1 line-clamp-2 text-[11px] leading-5 text-az-muted">
                        {notification.body}
                      </p>
                    ) : null}
                    <time
                      dateTime={notification.created_at}
                      title={formatAbsoluteTime(notification.created_at)}
                      className="mt-1.5 block text-[10px] font-medium text-az-muted/80"
                    >
                      {formatRelativeTime(notification.created_at)}
                    </time>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
