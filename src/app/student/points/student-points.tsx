"use client";

import {
  CheckCircle2,
  ClipboardList,
  FileText,
  MessageSquare,
  RefreshCw,
  Star,
  Trophy,
  Users,
  WifiOff,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Pill } from "@/components/ui/pill";
import {
  ResponsiveTable,
  type TableColumn,
} from "@/components/ui/responsive-table";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import { useAuth } from "@/lib/auth/session";
import { isOtherTrack } from "@/lib/auth/track";
import { formatAbsoluteTime, formatCount } from "@/lib/owner/format";
import type { PointsLecture } from "@/lib/student/points";
import { useStudentPoints } from "@/lib/student/use-student-points";

const TRACK_LABELS: Record<string, string> = {
  equiv: "المسار المعادل",
  external: "المسار الخارجي",
  grad: "الدراسات العليا",
};

const SOURCE_META: Record<
  string,
  { label: string; icon: typeof CheckCircle2; color: string }
> = {
  attendance: {
    label: "الحضور",
    icon: CheckCircle2,
    color: "bg-az-ok",
  },
  interaction: {
    label: "التفاعل",
    icon: MessageSquare,
    color: "bg-az-info",
  },
  assignment: {
    label: "الواجبات",
    icon: ClipboardList,
    color: "bg-az-gold",
  },
  exam: {
    label: "الاختبارات",
    icon: FileText,
    color: "bg-az-owner",
  },
};

const FILTERS = [
  { value: "all", label: "الكل" },
  { value: "attendance", label: "الحضور" },
  { value: "interaction", label: "التفاعل" },
  { value: "assignment", label: "الواجبات" },
  { value: "exam", label: "الاختبارات" },
];

function sourceMeta(type: string) {
  return (
    SOURCE_META[type] ?? {
      label: type || "نقاط",
      icon: Star,
      color: "bg-az-navy",
    }
  );
}

function Bar({
  value,
  max,
  color,
}: {
  value: number;
  max: number;
  color: string;
}) {
  const width = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-az-subtle">
      <div
        className={`h-full rounded-full ${color}`}
        style={{ width: `${width}%` }}
      />
    </div>
  );
}

function SourceCard({
  label,
  value,
  total,
  color,
  icon: Icon,
  unit = "نقطة",
}: {
  label: string;
  value: number;
  total: number;
  color: string;
  icon: typeof CheckCircle2;
  unit?: string;
}) {
  const share = total > 0 ? Math.round((value / total) * 100) : 0;

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-xs font-semibold text-az-ink">
          <span className={`grid h-8 w-8 place-items-center rounded-full bg-az-subtle text-az-muted`}>
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
          {label}
        </span>
        <span className="text-[11px] text-az-muted">
          {total > 0 ? `${formatCount(share)}%` : "—"}
        </span>
      </div>
      <p className="mt-2 text-xl font-bold text-az-ink">
        {formatCount(value)}
        <span className="ms-1 text-[11px] font-medium text-az-muted">{unit}</span>
      </p>
      <Bar value={value} max={total} color={color} />
    </Card>
  );
}

const LECTURE_COLUMNS: TableColumn<PointsLecture>[] = [
  {
    header: "المحاضرة",
    primary: true,
    cell: (lecture) => (
      <span className="block">
        <span className="block font-semibold">
          {lecture.title || "محاضرة"}
        </span>
        <span className="mt-0.5 block text-[11px] text-az-muted">
          {[lecture.course_code, lecture.course_title]
            .filter(Boolean)
            .join(" — ") || "—"}
        </span>
      </span>
    ),
  },
  {
    header: "التاريخ",
    cell: (lecture) =>
      lecture.scheduled_at
        ? formatAbsoluteTime(lecture.scheduled_at)
        : "—",
  },
  {
    header: "الحضور",
    cell: (lecture) => formatCount(lecture.attendance),
  },
  {
    header: "التفاعل",
    cell: (lecture) => formatCount(lecture.interaction),
  },
  {
    header: "الاختبار",
    cell: (lecture) => formatCount(lecture.exam),
  },
  {
    header: "الإجمالي",
    cell: (lecture) => (
      <span className="font-bold text-az-ink">
        {formatCount(lecture.total)}
      </span>
    ),
  },
];

export function StudentPointsPage() {
  const { profile } = useAuth();
  const isOther = isOtherTrack(profile?.track);
  const { status, data, refresh } = useStudentPoints();
  const [filter, setFilter] = useState("all");

  const loading = status === "loading";
  const filters = isOther
    ? FILTERS.filter(
        (item) => item.value === "all" || item.value === "assignment",
      )
    : FILTERS;
  const trackLabel = profile?.track
    ? TRACK_LABELS[profile.track] ?? "مسارك"
    : "مسارك";

  const ledger = useMemo(() => {
    if (!data) return [];
    return filter === "all"
      ? data.ledger
      : data.ledger.filter((entry) => entry.source_type === filter);
  }, [data, filter]);

  const maxCoursePoints = isOther
    ? 300
    : Math.max(1, ...(data?.byCourse.map((course) => course.points) ?? [0]));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-az-ink">نقاطي</h2>
          <p className="mt-1 text-xs text-az-muted">
            رصيدك ومصادره وترتيبك وسجل كل مكسب موثّق.
          </p>
        </div>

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
      </div>

      {status === "error" ? (
        <EmptyState
          icon={WifiOff}
          title="تعذّر تحميل النقاط"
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
          <section
            aria-labelledby="points-total"
            className="rounded-az-xl border border-az-gold/25 bg-[linear-gradient(135deg,var(--az-navy-deep),var(--az-navy-mid))] p-6 text-white shadow-az-lg sm:p-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-6">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full border border-az-gold/35 bg-az-gold/10 px-3 py-1 text-xs font-semibold text-az-gold-light">
                  <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                  رصيد النقاط
                </span>
                <h2
                  id="points-total"
                  className="mt-3 text-4xl font-bold text-white"
                >
                  {loading ? "—" : formatCount(data?.total ?? 0)}
                  <span className="ms-2 text-sm font-medium text-white/60">
                    نقطة
                  </span>
                </h2>
                <p className="mt-2 text-sm text-white/60">
                  هذا الأسبوع:{" "}
                  {loading ? "—" : formatCount(data?.week ?? 0)} نقطة
                </p>
                {isOther ? (
                  <p className="mt-1 text-xs text-white/50">
                    تُحتسب أفضل 10 واجبات لكل مقرر بحد 300 نقطة.
                  </p>
                ) : null}
              </div>

              <div className="flex flex-wrap gap-2">
                <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-white/70">
                  <Users
                    className="me-1 inline h-3.5 w-3.5"
                    aria-hidden="true"
                  />
                  {loading || !data || data.rank <= 0
                    ? "الترتيب غير متاح"
                    : `المرتبة ${formatCount(data.rank)} من ${formatCount(
                        data.studentsCount,
                      )}`}
                </span>
                <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-white/70">
                  {loading ? "—" : `${formatCount(data?.ledger.length ?? 0)} حركة`}
                </span>
              </div>
            </div>
          </section>

          <section
            aria-label="مصادر النقاط"
            className={cn(
              "grid gap-3 sm:grid-cols-2",
              isOther ? "lg:grid-cols-3" : "lg:grid-cols-4",
            )}
          >
            {loading ? (
              Array.from({ length: isOther ? 3 : 4 }).map((_, index) => (
                <Card key={index} className="p-4">
                  <Skeleton className="h-8 w-8 rounded-full" />
                  <Skeleton className="mt-3 h-6 w-20" />
                  <Skeleton className="mt-2 h-1.5 w-full" />
                </Card>
              ))
            ) : isOther ? (
              <>
                <SourceCard
                  label="الواجبات"
                  value={data?.breakdown.assignment ?? 0}
                  total={data?.total ?? 0}
                  color="bg-az-gold"
                  icon={ClipboardList}
                />
                <SourceCard
                  label="المقررات"
                  value={data?.byCourse.length ?? 0}
                  total={data?.byCourse.length ?? 0}
                  color="bg-az-navy"
                  icon={FileText}
                  unit="مقرر"
                />
                <SourceCard
                  label="سقف المقرر"
                  value={300}
                  total={300}
                  color="bg-az-ok"
                  icon={Star}
                />
              </>
            ) : (
              <>
                <SourceCard
                  label="الحضور"
                  value={data?.breakdown.attendance ?? 0}
                  total={data?.total ?? 0}
                  color="bg-az-ok"
                  icon={CheckCircle2}
                />
                <SourceCard
                  label="التفاعل"
                  value={data?.breakdown.interaction ?? 0}
                  total={data?.total ?? 0}
                  color="bg-az-info"
                  icon={MessageSquare}
                />
                <SourceCard
                  label="الواجبات"
                  value={data?.breakdown.assignment ?? 0}
                  total={data?.total ?? 0}
                  color="bg-az-gold"
                  icon={ClipboardList}
                />
                <SourceCard
                  label="الاختبارات"
                  value={data?.breakdown.exam ?? 0}
                  total={data?.total ?? 0}
                  color="bg-az-owner"
                  icon={FileText}
                />
              </>
            )}
          </section>

          <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
            <Card>
              <CardHeader>
                <CardTitle>النقاط حسب المقرر</CardTitle>
                {data ? (
                  <Pill tone="neutral" size="sm">
                    {formatCount(data.byCourse.length)}
                  </Pill>
                ) : null}
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="space-y-2">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                ) : data && data.byCourse.length > 0 ? (
                  <ul className="space-y-3">
                    {data.byCourse.map((course) => (
                      <li key={course.course_id}>
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="flex min-w-0 items-center gap-2 font-semibold text-az-ink">
                            <span
                              aria-hidden="true"
                              className="h-2 w-2 shrink-0 rounded-full bg-az-gold"
                            />
                            <span className="truncate">
                              {course.course_title || "مقرر"}
                            </span>
                          </span>
                          <span className="shrink-0 font-bold text-az-ink">
                            {isOther
                              ? `${formatCount(course.points)} / 300`
                              : formatCount(course.points)}
                          </span>
                        </div>
                        <Bar
                          value={course.points}
                          max={maxCoursePoints}
                          color="bg-az-navy"
                        />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <EmptyState
                    icon={Star}
                    title="لا توجد نقاط حسب المقرر"
                    description={
                      isOther
                        ? "ستظهر النقاط بعد تسليم واجباتك."
                        : "ستظهر النقاط بعد الحضور والتفاعل وتسليم الواجبات."
                    }
                  />
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>
                  {isOther ? `ترتيب ${trackLabel}` : "لوحة الترتيب"}
                </CardTitle>
                <Pill tone="gold" size="sm">
                  أفضل 10
                </Pill>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="space-y-2">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                ) : data && data.leaderboard.length > 0 ? (
                  <ol className="space-y-1.5">
                    {data.leaderboard.map((entry, index) => (
                      <li
                        key={entry.user_id}
                        className={cn(
                          "flex items-center gap-2 rounded-az-sm border px-2.5 py-2 text-xs",
                          entry.is_me
                            ? "border-az-gold/40 bg-az-gold/10"
                            : "border-az-line bg-az-subtle",
                        )}
                      >
                        <span className="w-5 text-center text-[11px] font-bold text-az-muted">
                          {formatCount(index + 1)}
                        </span>
                        <span
                          aria-hidden="true"
                          className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-az-navy text-[11px] font-bold text-az-gold-light"
                        >
                          {String(entry.name || "?").trim().charAt(0) || "?"}
                        </span>
                        <span className="min-w-0 flex-1 truncate font-semibold text-az-ink">
                          {entry.name || "طالب"}
                          {entry.is_me ? " (أنت)" : ""}
                        </span>
                        <span className="shrink-0 font-bold text-az-ink">
                          {formatCount(entry.points)}
                        </span>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <EmptyState
                    icon={Trophy}
                    title="لا يوجد ترتيب بعد"
                    description="سيظهر الترتيب بعد تسجيل نقاط الطلاب."
                  />
                )}
              </CardContent>
            </Card>
          </div>

          {!isOther ? (
            <Card>
              <CardHeader>
                <CardTitle>نقاط المحاضرات</CardTitle>
                {data ? (
                  <Pill tone="neutral" size="sm">
                    {formatCount(data.byLecture.length)}
                  </Pill>
                ) : null}
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="space-y-2">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                ) : data && data.byLecture.length > 0 ? (
                  <ResponsiveTable
                    columns={LECTURE_COLUMNS}
                    rows={data.byLecture}
                    getRowKey={(lecture) => String(lecture.lecture_id)}
                    caption="نقاط المحاضرات"
                    emptyState="لا توجد نقاط محاضرات بعد."
                  />
                ) : (
                  <EmptyState
                    icon={Star}
                    title="لا توجد نقاط محاضرات"
                    description="ستظهر نقاط الحضور والتفاعل والاختبارات المرتبطة بالمحاضرات هنا."
                  />
                )}
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle>سجل النقاط</CardTitle>
              {data ? (
                <Pill tone="neutral" size="sm">
                  {formatCount(ledger.length)} حركة
                </Pill>
              ) : null}
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {filters.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setFilter(item.value)}
                    aria-pressed={filter === item.value}
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
                      filter === item.value
                        ? "border-az-gold bg-az-gold/10 text-az-ink"
                        : "border-az-line bg-az-surface text-az-muted hover:border-az-line-strong hover:text-az-ink",
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="mt-4">
                {loading ? (
                  <div className="space-y-2">
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                  </div>
                ) : ledger.length === 0 ? (
                  <EmptyState
                    icon={FileText}
                    title="لا توجد حركات"
                    description={
                      filter === "all"
                        ? isOther
                          ? "ستظهر هنا حركات النقاط بعد تسليم الواجبات."
                          : "ستظهر هنا حركات النقاط بعد الحضور والتفاعل والواجبات."
                        : "لا توجد حركات من هذا النوع."
                    }
                  />
                ) : (
                  <ol className="divide-y divide-az-line rounded-az-sm border border-az-line">
                    {ledger.map((entry) => {
                      const meta = sourceMeta(entry.source_type);
                      const Icon = meta.icon;
                      const positive = entry.points >= 0;

                      return (
                        <li
                          key={entry.id}
                          className="flex items-start gap-2.5 px-3 py-2.5"
                        >
                          <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-az-subtle text-az-muted">
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-semibold text-az-muted">
                                {meta.label}
                              </span>
                              <span
                                className={cn(
                                  "text-xs font-bold",
                                  positive ? "text-az-ok" : "text-az-danger",
                                )}
                              >
                                {positive ? "+" : "-"}
                                {formatCount(Math.abs(entry.points))}
                              </span>
                            </div>
                            <p className="truncate text-xs font-semibold text-az-ink">
                              {entry.source_detail || meta.label}
                            </p>
                            <p className="mt-0.5 text-[10px] text-az-muted">
                              {entry.course_title
                                ? `${entry.course_title} · `
                                : ""}
                              {entry.created_at
                                ? formatAbsoluteTime(entry.created_at)
                                : "—"}
                            </p>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
