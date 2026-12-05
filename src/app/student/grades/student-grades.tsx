"use client";

import {
  BookOpen,
  CheckCircle2,
  Eye,
  RefreshCw,
  Star,
  TrendingUp,
  WifiOff,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { Pill, type PillTone } from "@/components/ui/pill";
import {
  ResponsiveTable,
  type TableColumn,
} from "@/components/ui/responsive-table";
import { SearchInput } from "@/components/ui/search-input";
import { SkeletonStatCard, SkeletonTable } from "@/components/ui/skeleton";
import { StatCard, StatGrid } from "@/components/ui/stat-card";
import { useAuth } from "@/lib/auth/session";
import { isOtherTrack } from "@/lib/auth/track";
import { formatCount } from "@/lib/owner/format";
import type { StudentGradeCourse } from "@/lib/student/courses";
import { useStudentCourses } from "@/lib/student/use-student-courses";

function letterTone(letter: string): PillTone {
  if (letter.startsWith("A")) return "success";
  if (letter.startsWith("B")) return "info";
  if (letter.startsWith("C")) return "warning";
  return "danger";
}

function ProgressRow({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  const width = Math.max(0, Math.min(100, value));
  return (
    <div>
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-az-muted">{label}</span>
        <span className="font-semibold text-az-ink">{formatCount(value)}%</span>
      </div>
      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-az-subtle">
        <div
          className={`h-full rounded-full ${color}`}
          style={{ width: `${width}%` }}
        />
      </div>
    </div>
  );
}

const COLUMNS: TableColumn<StudentGradeCourse>[] = [
  {
    header: "المقرر",
    primary: true,
    cell: (course) => (
      <span className="block">
        <span className="block font-semibold">{course.title || "—"}</span>
        <span
          lang="en"
          dir="ltr"
          className="mt-0.5 block text-[11px] font-medium text-az-muted"
        >
          {course.code || "—"}
        </span>
      </span>
    ),
  },
  {
    header: "الحضور",
    cell: (course) => `${formatCount(course.attendance_pct)}%`,
  },
  {
    header: "الاختبارات",
    cell: (course) => `${formatCount(course.exam_pct)}%`,
  },
  {
    header: "الواجبات",
    cell: (course) => `${formatCount(course.assignment_pct)}%`,
  },
  {
    header: "النهائي",
    cell: (course) => `${formatCount(course.final_pct)}%`,
  },
  {
    header: "التقدير",
    cell: (course) => (
      <Pill tone={letterTone(course.letter)} size="sm">
        {course.letter || "—"}
      </Pill>
    ),
  },
];

const OTHER_COLUMNS: TableColumn<StudentGradeCourse>[] = [
  COLUMNS[0]!,
  {
    header: "النقاط",
    cell: (course) =>
      `${formatCount(course.points_earned)} / ${formatCount(course.points_total || 300)}`,
  },
  {
    header: "الحالة",
    cell: (course) => (
      <Pill
        tone={course.status === "complete" ? "success" : "warning"}
        size="sm"
        dot
      >
        {course.status === "complete" ? "مكتمل" : "غير مكتمل"}
      </Pill>
    ),
  },
  COLUMNS[5]!,
];

export function StudentGradesPage() {
  const { profile } = useAuth();
  const isOther = isOtherTrack(profile?.track);
  const { status, data, courses, refresh } = useStudentCourses();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<StudentGradeCourse | null>(null);

  const loading = status === "loading";

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    if (!search) return courses;
    return courses.filter((course) =>
      `${course.title} ${course.code}`.toLowerCase().includes(search),
    );
  }, [courses, query]);

  const completed = courses.filter((course) =>
    isOther ? course.status === "complete" : course.final_pct > 0,
  );
  const distribution = [
    {
      label: "ممتاز",
      hint: "90% فأكثر",
      count: completed.filter((course) => course.final_pct >= 90).length,
      tone: "success" as const,
    },
    {
      label: "جيد جدًا",
      hint: "80–89%",
      count: completed.filter(
        (course) => course.final_pct >= 80 && course.final_pct < 90,
      ).length,
      tone: "info" as const,
    },
    {
      label: "جيد",
      hint: "70–79%",
      count: completed.filter(
        (course) => course.final_pct >= 70 && course.final_pct < 80,
      ).length,
      tone: "navy" as const,
    },
    {
      label: "مقبول",
      hint: "60–69%",
      count: completed.filter(
        (course) => course.final_pct >= 60 && course.final_pct < 70,
      ).length,
      tone: "warning" as const,
    },
    {
      label: "ضعيف",
      hint: "أقل من 60%",
      count: completed.filter((course) => course.final_pct < 60).length,
      tone: "danger" as const,
    },
  ];

  const columns: TableColumn<StudentGradeCourse>[] = [
    ...(isOther ? OTHER_COLUMNS : COLUMNS),
    {
      header: "إجراء",
      cell: (course) => (
        <Button
          size="sm"
          variant="ghost"
          onClick={() => setSelected(course)}
          aria-label={`تفاصيل درجة ${course.title}`}
          className="whitespace-nowrap"
        >
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          التفاصيل
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-az-ink">الدرجات</h2>
          <p className="mt-1 text-xs text-az-muted">
            نتائجك التفصيلية في المقررات مع التوزيع والتقديرات.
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

      {isOther ? (
        <p className="rounded-az-sm border border-az-gold/25 bg-az-gold/10 px-3 py-2 text-xs leading-5 text-az-ink">
          نظام مسارك: 10 واجبات × 30 نقطة = 300 نقطة لكل مقرر. تظهر النتيجة
          غير مكتملة حتى تسليم 10 واجبات على الأقل.
        </p>
      ) : null}

      {status === "error" ? (
        <EmptyState
          icon={WifiOff}
          title="تعذّر تحميل الدرجات"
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
          <section aria-label="ملخص الدرجات">
            {loading ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {Array.from({ length: 4 }).map((_, index) => (
                  <SkeletonStatCard key={index} />
                ))}
              </div>
            ) : (
              <StatGrid>
                <StatCard
                  label="المعدل التراكمي"
                  value={formatCount(data?.gpa ?? 0)}
                  hint="من 4.00"
                  icon={Star}
                  tone="gold"
                />
                <StatCard
                  label="المتوسط"
                  value={`${formatCount(data?.average ?? 0)}%`}
                  icon={TrendingUp}
                  tone="success"
                />
                <StatCard
                  label="المقررات"
                  value={formatCount(data?.coursesCount ?? 0)}
                  icon={BookOpen}
                  tone="navy"
                />
                <StatCard
                  label="مقررات مكتملة"
                  value={formatCount(data?.completedCount ?? 0)}
                  icon={CheckCircle2}
                  tone="info"
                />
              </StatGrid>
            )}
          </section>

          <Card>
            <CardHeader>
              <CardTitle>توزيع التقديرات</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
                  {Array.from({ length: 5 }).map((_, index) => (
                    <div
                      key={index}
                      className="h-16 animate-pulse rounded-az-sm bg-az-subtle"
                    />
                  ))}
                </div>
              ) : (
                <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
                  {distribution.map((bucket) => (
                    <li
                      key={bucket.label}
                      className="rounded-az-sm border border-az-line bg-az-subtle px-3 py-2 text-center"
                    >
                      <p className="text-[11px] text-az-muted">{bucket.hint}</p>
                      <p className="mt-0.5 text-lg font-bold text-az-ink">
                        {formatCount(bucket.count)}
                      </p>
                      <p className="text-[10px] font-semibold text-az-muted">
                        {bucket.label}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>سجل الدرجات</CardTitle>
              {status === "ready" ? (
                <Pill tone="neutral" size="sm">
                  {formatCount(filtered.length)} من {formatCount(courses.length)}
                </Pill>
              ) : null}
            </CardHeader>
            <CardContent>
              <SearchInput
                label="بحث في الدرجات"
                placeholder="بحث بالعنوان أو الرمز…"
                autoComplete="off"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />

              <div className="mt-4">
                {loading ? (
                  <SkeletonTable rows={6} />
                ) : (
                  <ResponsiveTable
                    columns={columns}
                    rows={filtered}
                    getRowKey={(course) => String(course.id)}
                    caption="درجات الطالب في المقررات"
                    emptyState={
                      courses.length === 0
                        ? "لا توجد مقررات مسجلة بعد."
                        : "لا توجد نتائج مطابقة للبحث."
                    }
                  />
                )}
              </div>
            </CardContent>
          </Card>
        </>
      )}

      <Modal
        open={selected !== null}
        onClose={() => setSelected(null)}
        title={selected?.title || "تفاصيل الدرجة"}
        description={
          selected
            ? `${selected.code} · النتيجة ${formatCount(selected.final_pct)}%`
            : undefined
        }
        footer={<Button onClick={() => setSelected(null)}>إغلاق</Button>}
      >
        {selected ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] text-az-muted">التقدير</p>
                <p className="mt-0.5 text-lg font-bold text-az-ink">
                  {selected.letter}
                </p>
              </div>
              <Pill
                tone={letterTone(selected.letter)}
                size="md"
              >
                {isOther
                  ? `${formatCount(selected.points_earned)} من ${formatCount(selected.points_total || 300)} نقطة`
                  : `النتيجة النهائية ${formatCount(selected.final_pct)}%`}
              </Pill>
            </div>

            {isOther ? (
              <>
                <ProgressRow
                  label="النقاط"
                  value={
                    (selected.points_earned /
                      (selected.points_total || 300)) *
                    100
                  }
                  color="bg-az-gold"
                />
                <div className="flex items-center justify-between rounded-az-sm border border-az-line bg-az-subtle px-3 py-2 text-xs">
                  <span className="text-az-muted">حالة المقرر</span>
                  <Pill
                    tone={selected.status === "complete" ? "success" : "warning"}
                    size="sm"
                    dot
                  >
                    {selected.status === "complete" ? "مكتمل" : "غير مكتمل"}
                  </Pill>
                </div>
              </>
            ) : (
              <div className="space-y-3">
                <ProgressRow
                  label="الحضور"
                  value={selected.attendance_pct}
                  color="bg-az-ok"
                />
                <ProgressRow
                  label="الاختبارات"
                  value={selected.exam_pct}
                  color="bg-az-info"
                />
                <ProgressRow
                  label="الواجبات"
                  value={selected.assignment_pct}
                  color="bg-az-gold"
                />
              </div>
            )}

            <dl className="grid grid-cols-3 gap-2 border-t border-az-line pt-3 text-center">
              <div>
                <dt className="text-[11px] text-az-muted">المحاضرات</dt>
                <dd className="mt-0.5 text-sm font-bold text-az-ink">
                  {formatCount(selected.lectures_count)}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-az-muted">
                  {isOther ? "النقاط" : "الاختبارات"}
                </dt>
                <dd className="mt-0.5 text-sm font-bold text-az-ink">
                  {isOther
                    ? `${formatCount(selected.points_earned)} / ${formatCount(selected.points_total || 300)}`
                    : formatCount(selected.exams_count)}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-az-muted">الواجبات</dt>
                <dd className="mt-0.5 text-sm font-bold text-az-ink">
                  {formatCount(selected.assignments_count)}
                </dd>
              </div>
            </dl>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
