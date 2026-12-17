"use client";

import {
  AlertTriangle,
  BarChart3,
  BellRing,
  CheckCircle2,
  Clock,
  FileCheck2,
  RefreshCw,
  TrendingUp,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ResponsiveTable } from "@/components/ui/responsive-table";
import { Skeleton } from "@/components/ui/skeleton";
import { StatCard, StatGrid } from "@/components/ui/stat-card";
import { cn } from "@/lib/cn";
import { formatCount } from "@/lib/owner/format";
import {
  fetchPublicationStatistics,
  sendReviewReminders,
  type PublicationStats,
  type ReviewerPerformance,
} from "@/lib/shared/publications";

type Notice = { kind: "success" | "error"; text: string };

export function OwnerReports() {
  const [stats, setStats] = useState<PublicationStats | null>(null);
  const [error, setError] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [remindersBusy, setRemindersBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await fetchPublicationStatistics();
      setStats(data);
      setError(false);
    } catch {
      setStats(null);
      setError(true);
    }
  }, []);

  useEffect(() => {
    let active = true;

    fetchPublicationStatistics()
      .then((data) => {
        if (!active) return;
        setStats(data);
        setError(false);
      })
      .catch(() => {
        if (!active) return;
        setStats(null);
        setError(true);
      });

    return () => {
      active = false;
    };
  }, []);

  async function sendReminders() {
    if (remindersBusy) return;
    setRemindersBusy(true);
    setNotice(null);
    try {
      const outcome = await sendReviewReminders();
      if (!outcome.ok) {
        setNotice({ kind: "error", text: outcome.error });
        return;
      }
      setNotice({
        kind: "success",
        text:
          outcome.sent > 0
            ? `أُرسلت ${formatCount(outcome.sent)} تذكيرًا للمحكّمين.`
            : "لا توجد تذكيرات مستحقة اليوم.",
      });
    } finally {
      setRemindersBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div>
            <CardTitle>تقارير النشر والتحكيم</CardTitle>
            <p className="mt-1 text-[11px] text-az-muted">
              أعداد الأبحاث، زمن التحكيم، ومعدل القبول وأداء المحكّمين.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => void load()}
              disabled={remindersBusy}
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              تحديث
            </Button>
            <Button
              size="sm"
              onClick={() => void sendReminders()}
              disabled={remindersBusy}
              aria-busy={remindersBusy}
            >
              <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
              إرسال التذكيرات
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {notice ? (
            <div
              role={notice.kind === "error" ? "alert" : "status"}
              className={cn(
                "mb-3 rounded-az-sm border px-3 py-2 text-xs",
                notice.kind === "error"
                  ? "border-az-danger/20 bg-az-danger-bg text-az-danger"
                  : "border-az-ok/20 bg-az-ok-bg text-az-ok",
              )}
            >
              {notice.text}
            </div>
          ) : null}

          {stats === null ? (
            error ? (
              <EmptyState
                icon={BarChart3}
                title="تعذّر تحميل الإحصاءات"
                description="أعد المحاولة."
                action={
                  <Button size="sm" variant="outline" onClick={() => void load()}>
                    إعادة المحاولة
                  </Button>
                }
              />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {Array.from({ length: 8 }).map((_, index) => (
                  <Skeleton key={index} className="h-24 w-full" />
                ))}
              </div>
            )
          ) : (
            <>
              <StatGrid>
                <StatCard
                  label="إجمالي الأبحاث"
                  value={formatCount(stats.total)}
                  icon={FileCheck2}
                  tone="navy"
                />
                <StatCard
                  label="قيد التحكيم"
                  value={formatCount(stats.under_review)}
                  hint={`${formatCount(stats.due_soon)} تقترب مهلتها`}
                  icon={Clock}
                  tone="info"
                />
                <StatCard
                  label="منشورة"
                  value={formatCount(stats.published)}
                  hint={`${formatCount(stats.accepted)} مقبولة بانتظار النشر`}
                  icon={CheckCircle2}
                  tone="success"
                />
                <StatCard
                  label="متأخرة"
                  value={formatCount(stats.overdue)}
                  hint="مهام تحكيم تجاوزت الموعد"
                  icon={AlertTriangle}
                  tone="danger"
                />
                <StatCard
                  label="متوسط زمن التحكيم"
                  value={`${stats.avg_review_days} يوم`}
                  icon={TrendingUp}
                  tone="gold"
                />
                <StatCard
                  label="متوسط زمن النشر"
                  value={`${stats.avg_publish_days} يوم`}
                  hint="من التقديم إلى النشر"
                  icon={BarChart3}
                  tone="navy"
                />
                <StatCard
                  label="معدل القبول"
                  value={`${stats.acceptance_rate}%`}
                  hint="من الأبحاث المحسومة"
                  icon={CheckCircle2}
                  tone="success"
                />
                <StatCard
                  label="تعديلات مطلوبة"
                  value={formatCount(stats.revisions)}
                  icon={Clock}
                  tone="warning"
                />
              </StatGrid>

              <div className="mt-5">
                <h3 className="mb-2 text-xs font-bold text-az-ink">
                  أداء المحكّمين
                </h3>
                <ResponsiveTable<ReviewerPerformance>
                  rows={stats.reviewers}
                  getRowKey={(row) => String(row.id)}
                  emptyState="لا يوجد محكّمون بمؤهلات مسجلة."
                  columns={[
                    {
                      header: "المحكّم",
                      primary: true,
                      cell: (row) => row.name,
                    },
                    {
                      header: "المهام",
                      cell: (row) => formatCount(row.assignments),
                    },
                    {
                      header: "المكتملة",
                      cell: (row) => formatCount(row.completed),
                    },
                    {
                      header: "متوسط الدرجة",
                      cell: (row) => `${row.avg_score}/50`,
                    },
                    {
                      header: "في الموعد",
                      cell: (row) => formatCount(row.on_time),
                    },
                    {
                      header: "متأخرة",
                      cell: (row) => formatCount(row.overdue),
                    },
                  ]}
                />
              </div>

              <div className="mt-5">
                <h3 className="mb-2 text-xs font-bold text-az-ink">
                  آخر 6 أشهر
                </h3>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {stats.monthly.map((month) => (
                    <div
                      key={month.month}
                      className="rounded-az-sm border border-az-line bg-az-surface px-3 py-2"
                    >
                      <p className="text-[11px] font-semibold text-az-ink">
                        {month.month}
                      </p>
                      <p className="mt-1 text-[10px] text-az-muted">
                        مُقدَّم: {formatCount(month.submitted)} · منشور:{" "}
                        {formatCount(month.published)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
