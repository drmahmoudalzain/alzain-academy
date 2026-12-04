"use client";

import {
  BookOpen,
  CheckCircle2,
  Eye,
  RefreshCw,
  UserX,
  Users,
  WifiOff,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Select } from "@/components/ui/input";
import { Pill } from "@/components/ui/pill";
import {
  ResponsiveTable,
  type TableColumn,
} from "@/components/ui/responsive-table";
import { SearchInput } from "@/components/ui/search-input";
import { SkeletonStatCard, SkeletonTable } from "@/components/ui/skeleton";
import { StatCard, StatGrid } from "@/components/ui/stat-card";
import { formatCount } from "@/lib/owner/format";
import type { TeacherStudent } from "@/lib/teacher/students";
import { useTeacherStudents } from "@/lib/teacher/use-teacher-students";
import { TeacherStudentDetails } from "./teacher-student-details";

function StatusPill({ active }: { active: boolean }) {
  return (
    <Pill tone={active ? "success" : "danger"} size="sm" dot>
      {active ? "نشط" : "موقوف"}
    </Pill>
  );
}

const COLUMNS: TableColumn<TeacherStudent>[] = [
  {
    header: "الطالب",
    primary: true,
    cell: (student) => (
      <span className="block">
        <span className="block font-semibold">{student.name || "—"}</span>
        <span
          lang="en"
          dir="ltr"
          className="mt-0.5 block text-[11px] font-medium text-az-muted"
        >
          {student.platform_id || "—"}
        </span>
      </span>
    ),
  },
  {
    header: "الرقم الجامعي",
    cell: (student) => (
      <span lang="en" dir="ltr">
        {student.university_id || "—"}
      </span>
    ),
  },
  {
    header: "البريد",
    cell: (student) => (
      <span lang="en" dir="ltr">
        {student.email || "—"}
      </span>
    ),
  },
  {
    header: "المقررات",
    cell: (student) => formatCount(student.courses.length),
  },
  {
    header: "الحالة",
    cell: (student) => <StatusPill active={student.is_active} />,
  },
];

export function TeacherStudentsPage() {
  const { status, students, courses, activeEnrollments, refresh } =
    useTeacherStudents();
  const [query, setQuery] = useState("");
  const [courseId, setCourseId] = useState("all");
  const [accountState, setAccountState] = useState("all");
  const [selected, setSelected] = useState<TeacherStudent | null>(null);

  const loading = status === "loading";

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();

    return students.filter((student) => {
      if (courseId !== "all") {
        const enrolled = student.courses.some(
          (course) => String(course.course_id) === courseId,
        );
        if (!enrolled) return false;
      }

      if (accountState === "active" && !student.is_active) return false;
      if (accountState === "suspended" && student.is_active) return false;

      if (search) {
        const haystack =
          `${student.name} ${student.email ?? ""} ${student.university_id ?? ""} ${student.platform_id ?? ""}`.toLowerCase();
        if (!haystack.includes(search)) return false;
      }

      return true;
    });
  }, [students, query, courseId, accountState]);

  const suspended = students.filter((student) => !student.is_active).length;

  const columns: TableColumn<TeacherStudent>[] = [
    ...COLUMNS,
    {
      header: "إجراء",
      cell: (student) => (
        <Button
          size="sm"
          variant="ghost"
          onClick={() => setSelected(student)}
          aria-label={`تفاصيل الطالب ${student.name}`}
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
          <h2 className="text-lg font-bold text-az-ink">طلابي</h2>
          <p className="mt-1 text-xs text-az-muted">
            الطلاب المسجلون في مقرراتك مع تفاصيل تسجيلاتهم.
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
          title="تعذّر تحميل طلابك"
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
          <section aria-label="ملخص طلاب الأستاذ">
            {loading ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {Array.from({ length: 4 }).map((_, index) => (
                  <SkeletonStatCard key={index} />
                ))}
              </div>
            ) : (
              <StatGrid>
                <StatCard
                  label="الطلاب"
                  value={formatCount(students.length)}
                  icon={Users}
                  tone="navy"
                />
                <StatCard
                  label="المقررات"
                  value={formatCount(courses.length)}
                  icon={BookOpen}
                  tone="gold"
                />
                <StatCard
                  label="التسجيلات النشطة"
                  value={formatCount(activeEnrollments)}
                  icon={CheckCircle2}
                  tone="success"
                />
                <StatCard
                  label="طلاب موقوفون"
                  value={formatCount(suspended)}
                  icon={UserX}
                  tone="danger"
                />
              </StatGrid>
            )}
          </section>

          <Card>
            <CardHeader>
              <CardTitle>قائمة الطلاب</CardTitle>
              {status === "ready" ? (
                <Pill tone="neutral" size="sm">
                  {formatCount(filtered.length)} من{" "}
                  {formatCount(students.length)}
                </Pill>
              ) : null}
            </CardHeader>

            <CardContent>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                <SearchInput
                  wrapperClassName="sm:col-span-2"
                  label="بحث في الطلاب"
                  placeholder="بحث بالاسم أو البريد أو الرقم الجامعي…"
                  autoComplete="off"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />

                <Select
                  aria-label="تصفية حسب المقرر"
                  value={courseId}
                  onChange={(event) => setCourseId(event.target.value)}
                >
                  <option value="all">كل المقررات</option>
                  {courses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.code} — {course.title}
                    </option>
                  ))}
                </Select>

                <Select
                  aria-label="تصفية حسب الحالة"
                  value={accountState}
                  onChange={(event) => setAccountState(event.target.value)}
                >
                  <option value="all">كل الحالات</option>
                  <option value="active">نشطون</option>
                  <option value="suspended">موقوفون</option>
                </Select>
              </div>

              <div className="mt-4">
                {loading ? (
                  <SkeletonTable rows={6} />
                ) : (
                  <ResponsiveTable
                    columns={columns}
                    rows={filtered}
                    getRowKey={(student) => String(student.id)}
                    caption="طلاب مقررات الأستاذ"
                    emptyState={
                      students.length === 0
                        ? "لا توجد طلاب مسجلون في مقرراتك."
                        : "لا توجد نتائج مطابقة للبحث أو التصفية."
                    }
                  />
                )}
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {selected ? (
        <TeacherStudentDetails
          student={selected}
          onClose={() => setSelected(null)}
        />
      ) : null}
    </div>
  );
}
