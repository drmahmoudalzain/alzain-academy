"use client";

import {
  Archive,
  BookOpen,
  CheckCircle2,
  RefreshCw,
  Users,
  WifiOff,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Select } from "@/components/ui/input";
import { Pill } from "@/components/ui/pill";
import { SearchInput } from "@/components/ui/search-input";
import { Skeleton, SkeletonStatCard } from "@/components/ui/skeleton";
import { StatCard, StatGrid } from "@/components/ui/stat-card";
import { cn } from "@/lib/cn";
import { formatCount, formatDate } from "@/lib/owner/format";
import type { TeacherCourseItem } from "@/lib/teacher/courses";
import { useTeacherCourses } from "@/lib/teacher/use-teacher-courses";
import { CourseRosterModal } from "./course-roster";

const LEVEL_LABELS: Record<number, string> = {
  1: "الأول",
  2: "الثاني",
  3: "الثالث",
  4: "الرابع",
};

const TRACK_LABELS: Record<string, string> = {
  bachelor: "بكالوريوس مشترك",
  bachelor_m: "بكالوريوس · ذكور",
  bachelor_f: "بكالوريوس · إناث",
  equiv: "معادل",
  external: "خارجي",
  grad: "دراسات عليا",
};

const FILTERS = [
  { value: "all", label: "الكل" },
  { value: "active", label: "نشطة" },
  { value: "archived", label: "مؤرشفة" },
];

type FilterTabProps = {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
};

function FilterTab({ label, count, active, onClick }: FilterTabProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
        active
          ? "border-az-gold bg-az-gold/10 text-az-ink"
          : "border-az-line bg-az-surface text-az-muted hover:border-az-line-strong hover:text-az-ink",
      )}
    >
      {label}
      <span className="rounded-full bg-az-subtle px-1.5 text-[10px] font-bold text-az-muted">
        {formatCount(count)}
      </span>
    </button>
  );
}

export function TeacherCoursesPage() {
  const { status, courses, stats, refresh } = useTeacherCourses();
  const [filter, setFilter] = useState("all");
  const [level, setLevel] = useState("all");
  const [sort, setSort] = useState("code");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<TeacherCourseItem | null>(null);

  const loading = status === "loading";

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();

    return courses
      .filter((course) => {
        if (filter === "active" && course.archived) return false;
        if (filter === "archived" && !course.archived) return false;
        if (level !== "all" && String(course.level ?? "") !== level) {
          return false;
        }
        if (search) {
          const haystack =
            `${course.title} ${course.code} ${course.description ?? ""}`.toLowerCase();
          if (!haystack.includes(search)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sort === "students") return b.students - a.students;
        if (sort === "recent") {
          return String(b.created_at ?? "").localeCompare(
            String(a.created_at ?? ""),
          );
        }
        return String(a.code ?? "").localeCompare(String(b.code ?? ""));
      });
  }, [courses, filter, level, sort, query]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-az-ink">مقرراتي</h2>
          <p className="mt-1 text-xs text-az-muted">
            متابعة مقرراتك وطلابك ونتائجهم.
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
                  label="إجمالي المقررات"
                  value={formatCount(stats.total)}
                  icon={BookOpen}
                  tone="navy"
                />
                <StatCard
                  label="مقررات نشطة"
                  value={formatCount(stats.active)}
                  icon={CheckCircle2}
                  tone="success"
                />
                <StatCard
                  label="إجمالي الطلاب"
                  value={formatCount(stats.students)}
                  icon={Users}
                  tone="gold"
                />
                <StatCard
                  label="مقررات مؤرشفة"
                  value={formatCount(stats.archived)}
                  icon={Archive}
                  tone="info"
                />
              </StatGrid>
            )}
          </section>

          <Card>
            <CardContent className="pt-4">
              <div className="flex flex-wrap items-center gap-2">
                {FILTERS.map((item) => (
                  <FilterTab
                    key={item.value}
                    label={item.label}
                    count={
                      item.value === "all"
                        ? stats.total
                        : item.value === "active"
                          ? stats.active
                          : stats.archived
                    }
                    active={filter === item.value}
                    onClick={() => setFilter(item.value)}
                  />
                ))}
              </div>

              <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                <SearchInput
                  wrapperClassName="sm:col-span-2"
                  label="بحث في المقررات"
                  placeholder="بحث بالعنوان أو الرمز أو الوصف…"
                  autoComplete="off"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />

                <Select
                  aria-label="تصفية حسب المستوى"
                  value={level}
                  onChange={(event) => setLevel(event.target.value)}
                >
                  <option value="all">كل المستويات</option>
                  {Object.entries(LEVEL_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>

                <Select
                  aria-label="ترتيب المقررات"
                  value={sort}
                  onChange={(event) => setSort(event.target.value)}
                >
                  <option value="code">حسب الرمز</option>
                  <option value="students">حسب عدد الطلاب</option>
                  <option value="recent">الأحدث</option>
                </Select>
              </div>
            </CardContent>
          </Card>

          <div>
            {loading ? (
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 3 }).map((_, index) => (
                  <Card key={index} className="p-4">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="mt-3 h-6 w-2/3" />
                    <Skeleton className="mt-2 h-3 w-full" />
                    <Skeleton className="mt-2 h-3 w-4/5" />
                    <Skeleton className="mt-4 h-9 w-full" />
                  </Card>
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title={
                  courses.length === 0
                    ? "لا توجد مقررات بعد"
                    : "لا مقررات مطابقة"
                }
                description={
                  courses.length === 0
                    ? "تُنشأ المقررات من بوابة الإدارة."
                    : "جرّب تغيير التصفية أو كلمة البحث."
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
                        <Pill
                          tone={course.archived ? "neutral" : "success"}
                          size="sm"
                          dot
                        >
                          {course.archived ? "مؤرشف" : "نشط"}
                        </Pill>
                      </div>

                      <h3 className="mt-2 text-sm font-bold text-az-ink">
                        {course.title || "مقرر"}
                      </h3>

                      {course.description ? (
                        <p className="mt-1 line-clamp-2 text-[11px] leading-5 text-az-muted">
                          {course.description}
                        </p>
                      ) : null}

                      <p className="mt-1 text-[11px] text-az-muted">
                        {course.track
                          ? (TRACK_LABELS[course.track] ?? course.track)
                          : "—"}
                        {course.level
                          ? ` · المستوى ${
                              LEVEL_LABELS[course.level] ?? course.level
                            }`
                          : ""}
                      </p>

                      <p className="mt-2 text-[11px] leading-5 text-az-muted">
                        {formatCount(course.students)} طالب ·{" "}
                        {formatCount(course.lectures)} محاضرة ·{" "}
                        {formatCount(course.exams)} اختبار ·{" "}
                        {formatCount(course.assignments)} واجب
                        {course.pending > 0
                          ? ` · ${formatCount(course.pending)} بانتظار التصحيح`
                          : ""}
                      </p>

                      <p className="mt-1 text-[10px] text-az-muted">
                        أُنشئ: {course.created_at ? formatDate(course.created_at) : "—"}
                      </p>

                      <Button
                        size="sm"
                        variant="outline"
                        className="mt-3 w-full"
                        onClick={() => setSelected(course)}
                      >
                        <Users className="h-3.5 w-3.5" aria-hidden="true" />
                        طلاب المقرر
                      </Button>
                    </Card>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}

      {selected ? (
        <CourseRosterModal
          course={selected}
          onClose={() => setSelected(null)}
        />
      ) : null}
    </div>
  );
}
