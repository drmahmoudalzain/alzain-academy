"use client";

import { BookOpen, Eye, RefreshCw, Star, TrendingUp, WifiOff } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { Pill, type PillTone } from "@/components/ui/pill";
import { SearchInput } from "@/components/ui/search-input";
import { Skeleton, SkeletonStatCard } from "@/components/ui/skeleton";
import { StatCard, StatGrid } from "@/components/ui/stat-card";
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

export function StudentCoursesPage() {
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

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-az-ink">مقرراتي</h2>
          <p className="mt-1 text-xs text-az-muted">
            مقرراتك النشطة مع نسب الحضور والاختبارات والواجبات والنتيجة.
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
          title="تعذّر تحميل مقرراتك"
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
          <section aria-label="ملخص المقررات">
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
                  hint="لها نتيجة محسوبة"
                  icon={BookOpen}
                  tone="info"
                />
              </StatGrid>
            )}
          </section>

          <Card>
            <CardHeader>
              <CardTitle>قائمة المقررات</CardTitle>
              {status === "ready" ? (
                <Pill tone="neutral" size="sm">
                  {formatCount(filtered.length)} من {formatCount(courses.length)}
                </Pill>
              ) : null}
            </CardHeader>

            <CardContent>
              <SearchInput
                label="بحث في المقررات"
                placeholder="بحث بالعنوان أو الرمز…"
                autoComplete="off"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />

              <div className="mt-4">
                {loading ? (
                  <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                    {Array.from({ length: 3 }).map((_, index) => (
                      <Card key={index} className="p-4">
                        <Skeleton className="h-4 w-20" />
                        <Skeleton className="mt-3 h-6 w-2/3" />
                        <Skeleton className="mt-3 h-3 w-full" />
                        <Skeleton className="mt-2 h-3 w-4/5" />
                      </Card>
                    ))}
                  </div>
                ) : filtered.length === 0 ? (
                  <EmptyState
                    icon={BookOpen}
                    title={
                      courses.length === 0
                        ? "لا توجد مقررات مسجلة"
                        : "لا توجد نتائج مطابقة"
                    }
                    description={
                      courses.length === 0
                        ? "تواصل مع إدارة الأكاديمية لتسجيل مقرراتك."
                        : "جرّب تغيير كلمة البحث."
                    }
                  />
                ) : (
                  <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                    {filtered.map((course) => (
                      <li key={course.id}>
                        <Card className="flex h-full flex-col p-4">
                          <div className="flex items-start justify-between gap-2">
                            <span
                              lang="en"
                              dir="ltr"
                              className="rounded-az-sm bg-az-navy px-2 py-0.5 text-[11px] font-bold text-az-gold-light"
                            >
                              {course.code || "—"}
                            </span>
                            <Pill tone={letterTone(course.letter)} size="sm">
                              {course.letter || "—"}
                            </Pill>
                          </div>

                          <h3 className="mt-2 text-sm font-bold text-az-ink">
                            {course.title || "مقرر"}
                          </h3>

                          <p className="mt-1 text-2xl font-bold text-az-ink">
                            {formatCount(course.final_pct)}
                            <span className="ms-1 text-xs font-medium text-az-muted">
                              %
                            </span>
                          </p>

                          <div className="mt-2 space-y-2">
                            <ProgressRow
                              label="الحضور"
                              value={course.attendance_pct}
                              color="bg-az-ok"
                            />
                            <ProgressRow
                              label="الاختبارات"
                              value={course.exam_pct}
                              color="bg-az-info"
                            />
                            <ProgressRow
                              label="الواجبات"
                              value={course.assignment_pct}
                              color="bg-az-gold"
                            />
                          </div>

                          <p className="mt-3 text-[11px] text-az-muted">
                            {formatCount(course.lectures_count)} محاضرة ·{" "}
                            {formatCount(course.exams_count)} اختبار ·{" "}
                            {formatCount(course.assignments_count)} واجب
                          </p>

                          <Button
                            size="sm"
                            variant="outline"
                            className="mt-3 w-full"
                            onClick={() => setSelected(course)}
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            التفاصيل
                          </Button>
                        </Card>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </CardContent>
          </Card>
        </>
      )}

      <Modal
        open={selected !== null}
        onClose={() => setSelected(null)}
        title={selected?.title || "تفاصيل المقرر"}
        description={
          selected ? `${selected.code} · النتيجة ${formatCount(selected.final_pct)}%` : undefined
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
              <Pill tone={letterTone(selected.letter)} size="md">
                النتيجة النهائية {formatCount(selected.final_pct)}%
              </Pill>
            </div>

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

            <dl className="grid grid-cols-3 gap-2 border-t border-az-line pt-3 text-center">
              <div>
                <dt className="text-[11px] text-az-muted">المحاضرات</dt>
                <dd className="mt-0.5 text-sm font-bold text-az-ink">
                  {formatCount(selected.lectures_count)}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-az-muted">الاختبارات</dt>
                <dd className="mt-0.5 text-sm font-bold text-az-ink">
                  {formatCount(selected.exams_count)}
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
