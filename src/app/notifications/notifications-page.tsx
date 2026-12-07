"use client";

import {
  Bell,
  BookOpen,
  CheckCheck,
  ClipboardList,
  FileText,
  MessageSquare,
  RefreshCw,
  Scale,
  Settings,
  Star,
  WifiOff,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Pill } from "@/components/ui/pill";
import { Skeleton, SkeletonStatCard } from "@/components/ui/skeleton";
import { StatCard, StatGrid } from "@/components/ui/stat-card";
import { useAuth } from "@/lib/auth/session";
import { cn } from "@/lib/cn";
import { formatAbsoluteTime, formatCount, formatRelativeTime } from "@/lib/owner/format";
import type { AppNotification } from "@/lib/shared/notifications";
import { useNotifications } from "@/lib/shared/use-notifications";

const TYPE_META: Record<
  string,
  { label: string; icon: typeof Bell }
> = {
  announcement: { label: "إعلانات", icon: Bell },
  course: { label: "المقررات", icon: BookOpen },
  exam: { label: "الاختبارات", icon: FileText },
  assignment: { label: "الواجبات", icon: ClipboardList },
  message: { label: "الرسائل", icon: MessageSquare },
  grade: { label: "الدرجات", icon: Star },
  publication: { label: "النشر العلمي", icon: Scale },
  system: { label: "النظام", icon: Settings },
};

function typeMeta(type: string) {
  return TYPE_META[type] ?? { label: type || "إشعار", icon: Bell };
}

export function NotificationsPage() {
  const { profile } = useAuth();
  const { status, items, refresh, markRead, markAllRead } = useNotifications(
    profile?.id ?? null,
  );
  const [filter, setFilter] = useState("all");
  const [notice, setNotice] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  const loading = status === "loading";

  const counts = useMemo(() => {
    const result: Record<string, number> = {
      all: items.length,
      unread: items.filter((item) => !item.is_read).length,
    };
    for (const item of items) {
      result[item.type] = (result[item.type] ?? 0) + 1;
    }
    return result;
  }, [items]);

  const filtered = useMemo(() => {
    if (filter === "all") return items;
    if (filter === "unread") return items.filter((item) => !item.is_read);
    return items.filter((item) => item.type === filter);
  }, [items, filter]);

  const tabs = useMemo(() => {
    const list = [
      { value: "all", label: "الكل" },
      { value: "unread", label: "غير المقروء" },
    ];
    for (const [type, meta] of Object.entries(TYPE_META)) {
      if ((counts[type] ?? 0) > 0) {
        list.push({ value: type, label: meta.label });
      }
    }
    return list;
  }, [counts]);

  async function handleMarkAll() {
    if (busy || counts.unread === 0) return;
    setBusy(true);
    setNotice(null);
    try {
      await markAllRead();
      setNotice({
        kind: "success",
        text: "تم تعليم جميع الإشعارات كمقروءة.",
      });
    } catch (error) {
      setNotice({
        kind: "error",
        text:
          error instanceof Error
            ? error.message
            : "تعذّر تعليم الإشعارات كمقروءة.",
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleMarkRead(notification: AppNotification) {
    if (notification.is_read) return;
    setNotice(null);
    try {
      await markRead(notification);
    } catch (error) {
      setNotice({
        kind: "error",
        text:
          error instanceof Error
            ? error.message
            : "تعذّر تعليم الإشعار كمقروء.",
      });
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-az-ink">مركز الإشعارات</h2>
          <p className="mt-1 text-xs text-az-muted">
            {counts.unread > 0
              ? `لديك ${formatCount(counts.unread)} إشعارًا غير مقروء.`
              : "لا توجد إشعارات غير مقروءة."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            onClick={() => void refresh()}
            disabled={loading}
            aria-busy={loading}
          >
            <RefreshCw
              className={loading ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"}
              aria-hidden="true"
            />
            تحديث
          </Button>
          <Button
            variant="gold"
            onClick={() => void handleMarkAll()}
            disabled={busy || loading || counts.unread === 0}
          >
            <CheckCheck className="h-4 w-4" aria-hidden="true" />
            تعليم الكل كمقروء
          </Button>
        </div>
      </div>

      {status === "error" ? (
        <EmptyState
          icon={WifiOff}
          title="تعذّر تحميل الإشعارات"
          description="تحقّق من الاتصال وصلاحية الحساب ثم أعد المحاولة."
          action={
            <Button
              size="sm"
              variant="outline"
              onClick={() => void refresh()}
            >
              إعادة المحاولة
            </Button>
          }
        />
      ) : (
        <>
          <section aria-label="ملخص الإشعارات">
            {loading ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {Array.from({ length: 4 }).map((_, index) => (
                  <SkeletonStatCard key={index} />
                ))}
              </div>
            ) : (
              <StatGrid>
                <StatCard
                  label="إجمالي الإشعارات"
                  value={formatCount(counts.all)}
                  icon={Bell}
                  tone="navy"
                />
                <StatCard
                  label="غير المقروء"
                  value={formatCount(counts.unread)}
                  icon={Bell}
                  tone={counts.unread > 0 ? "warning" : "success"}
                />
                <StatCard
                  label="إشعارات المقررات"
                  value={formatCount(counts.course ?? 0)}
                  icon={BookOpen}
                  tone="gold"
                />
                <StatCard
                  label="إشعارات النظام"
                  value={formatCount(counts.system ?? 0)}
                  icon={Settings}
                  tone="info"
                />
              </StatGrid>
            )}
          </section>

          <Card>
            <CardHeader>
              <CardTitle>الإشعارات</CardTitle>
              <Pill tone="neutral" size="sm">
                {formatCount(filtered.length)} من {formatCount(items.length)}
              </Pill>
            </CardHeader>

            <CardContent>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {tabs.map((tab) => (
                  <button
                    key={tab.value}
                    type="button"
                    onClick={() => setFilter(tab.value)}
                    aria-pressed={filter === tab.value}
                    className={cn(
                      "inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
                      filter === tab.value
                        ? "border-az-gold bg-az-gold/10 text-az-ink"
                        : "border-az-line bg-az-surface text-az-muted hover:border-az-line-strong hover:text-az-ink",
                    )}
                  >
                    {tab.label}
                    <span className="rounded-full bg-az-subtle px-1.5 text-[10px] font-bold text-az-muted">
                      {formatCount(counts[tab.value] ?? 0)}
                    </span>
                  </button>
                ))}
              </div>

              {notice ? (
                <div
                  role={notice.kind === "error" ? "alert" : "status"}
                  className={cn(
                    "mt-3 rounded-az-sm border px-3 py-2 text-xs leading-5",
                    notice.kind === "error"
                      ? "border-az-danger/20 bg-az-danger-bg text-az-danger"
                      : "border-az-ok/20 bg-az-ok-bg text-az-ok",
                  )}
                >
                  {notice.text}
                </div>
              ) : null}

              <div className="mt-4">
                {loading ? (
                  <div className="space-y-2">
                    <Skeleton className="h-16 w-full" />
                    <Skeleton className="h-16 w-full" />
                    <Skeleton className="h-16 w-full" />
                  </div>
                ) : filtered.length === 0 ? (
                  <EmptyState
                    icon={Bell}
                    title={
                      items.length === 0
                        ? "لا توجد إشعارات"
                        : "لا توجد إشعارات مطابقة"
                    }
                    description={
                      items.length === 0
                        ? "ستظهر هنا إشعارات المنصة والمقررات."
                        : "جرّب تغيير التصفية."
                    }
                  />
                ) : (
                  <ul className="divide-y divide-az-line rounded-az-sm border border-az-line">
                    {filtered.map((notification) => {
                      const meta = typeMeta(notification.type);
                      const Icon = meta.icon;

                      return (
                        <li
                          key={notification.id}
                          className={cn(
                            "flex items-start gap-3 border-s-2 px-3 py-2.5",
                            !notification.is_read
                              ? "border-s-az-gold bg-az-gold/[0.04]"
                              : "border-s-transparent",
                          )}
                        >
                          <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-az-gold/10 text-az-gold-dark">
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </span>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <p
                                className={cn(
                                  "text-xs text-az-ink",
                                  notification.is_read
                                    ? "font-medium"
                                    : "font-bold",
                                )}
                              >
                                {notification.title || "إشعار"}
                              </p>
                              <time
                                dateTime={notification.created_at}
                                title={
                                  notification.created_at
                                    ? formatAbsoluteTime(
                                        notification.created_at,
                                      )
                                    : undefined
                                }
                                className="shrink-0 text-[10px] text-az-muted"
                              >
                                {notification.created_at
                                  ? formatRelativeTime(
                                      notification.created_at,
                                    )
                                  : "—"}
                              </time>
                            </div>

                            {notification.body ? (
                              <p className="mt-0.5 line-clamp-2 text-[11px] leading-5 text-az-muted">
                                {notification.body}
                              </p>
                            ) : null}

                            <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] text-az-muted">
                              <Pill tone="neutral" size="sm">
                                {meta.label}
                              </Pill>
                              {notification.course_title ? (
                                <span>{notification.course_title}</span>
                              ) : null}
                              <span>· {notification.creator_name}</span>
                              {!notification.is_read ? (
                                <>
                                  <span
                                    aria-hidden="true"
                                    className="h-1.5 w-1.5 rounded-full bg-az-danger"
                                  />
                                  <span className="sr-only">غير مقروء</span>
                                </>
                              ) : null}
                            </div>
                          </div>

                          {!notification.is_read ? (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => void handleMarkRead(notification)}
                              aria-label={`تعليم إشعار «${notification.title}» كمقروء`}
                              className="shrink-0 whitespace-nowrap"
                            >
                              <CheckCheck
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              مقروء
                            </Button>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
