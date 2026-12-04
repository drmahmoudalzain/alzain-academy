"use client";

import { Plus, RefreshCw, WifiOff } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Select } from "@/components/ui/input";
import { Pill, type PillTone } from "@/components/ui/pill";
import {
  ResponsiveTable,
  type TableColumn,
} from "@/components/ui/responsive-table";
import { SkeletonTable } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import { formatAbsoluteTime, formatCount } from "@/lib/owner/format";
import type { OwnerLecture } from "@/lib/owner/lectures";
import { useOwnerLectures } from "@/lib/owner/use-owner-lectures";
import { LectureFormModal } from "./lecture-form";

const TYPE_LABELS: Record<string, string> = {
  direct: "مباشر",
  online: "أونلاين",
  recorded: "مسجل",
};

function typeLabel(type: string | null): string {
  return type ? (TYPE_LABELS[type] ?? type) : "—";
}

function statusMeta(status: string | null): {
  label: string;
  tone: PillTone;
} {
  switch (status) {
    case "scheduled":
      return { label: "مجدولة", tone: "info" };
    case "live":
      return { label: "مباشرة", tone: "success" };
    case "ended":
      return { label: "منتهية", tone: "neutral" };
    default:
      return { label: status || "—", tone: "neutral" };
  }
}

const COLUMNS: TableColumn<OwnerLecture>[] = [
  {
    header: "المحاضرة",
    primary: true,
    cell: (lecture) => (
      <span className="block">
        <span className="block font-semibold">{lecture.title || "—"}</span>
        <span className="mt-0.5 block text-[11px] font-medium text-az-muted">
          {typeLabel(lecture.lecture_type)}
        </span>
      </span>
    ),
  },
  {
    header: "المقرر",
    cell: (lecture) =>
      lecture.course_title ? (
        <span>
          <span className="block">{lecture.course_title}</span>
          <span
            lang="en"
            dir="ltr"
            className="mt-0.5 block text-[11px] text-az-muted"
          >
            {lecture.course_code || "—"}
          </span>
        </span>
      ) : (
        "—"
      ),
  },
  {
    header: "النوع",
    cell: (lecture) => typeLabel(lecture.lecture_type),
  },
  {
    header: "الموعد",
    cell: (lecture) =>
      lecture.scheduled_at ? formatAbsoluteTime(lecture.scheduled_at) : "—",
  },
  {
    header: "المدة",
    cell: (lecture) =>
      lecture.duration_min
        ? `${formatCount(lecture.duration_min)} د`
        : "—",
  },
  {
    header: "الحالة",
    cell: (lecture) => {
      const meta = statusMeta(lecture.status);
      return (
        <Pill tone={meta.tone} size="sm" dot>
          {meta.label}
        </Pill>
      );
    },
  },
  {
    header: "التحضير",
    cell: (lecture) =>
      lecture.attendance_count === null ? (
        <span className="text-az-muted">—</span>
      ) : (
        <Pill
          tone={lecture.attendance_count > 0 ? "success" : "neutral"}
          size="sm"
        >
          {formatCount(lecture.attendance_count)}
        </Pill>
      ),
  },
];

export function LecturesList() {
  const { status, lectures, courses, attendanceAvailable, refresh } =
    useOwnerLectures();
  const [courseId, setCourseId] = useState("all");
  const [type, setType] = useState("all");
  const [attendance, setAttendance] = useState("all");
  const [formOpen, setFormOpen] = useState(false);
  const [notice, setNotice] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  const loading = status === "loading";

  const filtered = useMemo(() => {
    return lectures.filter((lecture) => {
      if (courseId !== "all" && String(lecture.course_id) !== courseId) {
        return false;
      }

      if (type !== "all" && lecture.lecture_type !== type) {
        return false;
      }

      if (attendance === "with" && (lecture.attendance_count ?? 0) === 0) {
        return false;
      }

      if (attendance === "none" && (lecture.attendance_count ?? 0) > 0) {
        return false;
      }

      return true;
    });
  }, [lectures, courseId, type, attendance]);

  function handleLectureSaved(message: string) {
    setFormOpen(false);
    setNotice({ kind: "success", text: message });
    void refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-az-ink">المحاضرات</h2>
          <p className="mt-1 text-xs text-az-muted">
            تصفّح محاضرات المقررات حسب المقرر والنوع وحالة التحضير.
          </p>
        </div>

        <Button
          onClick={() => setFormOpen(true)}
          disabled={courses.length === 0 && !loading}
          title={courses.length === 0 ? "أضف مقررًا أولًا." : undefined}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          إضافة محاضرة
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>قائمة المحاضرات</CardTitle>
          {status === "ready" ? (
            <Pill tone="neutral" size="sm">
              {formatCount(filtered.length)} من {formatCount(lectures.length)}
            </Pill>
          ) : null}
        </CardHeader>

        <CardContent>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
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
              aria-label="تصفية حسب نوع المحاضرة"
              value={type}
              onChange={(event) => setType(event.target.value)}
            >
              <option value="all">كل الأنواع</option>
              <option value="direct">مباشر</option>
              <option value="online">أونلاين</option>
              <option value="recorded">مسجل</option>
            </Select>

            <Select
              aria-label="تصفية حسب التحضير"
              value={attendance}
              onChange={(event) => setAttendance(event.target.value)}
              disabled={!attendanceAvailable}
            >
              <option value="all">كل حالات التحضير</option>
              <option value="with">عليها تحضير</option>
              <option value="none">بدون تحضير</option>
            </Select>

            <Button
              variant="outline"
              onClick={() => void refresh()}
              disabled={loading}
              aria-busy={loading}
              className="w-full"
            >
              <RefreshCw
                className={
                  loading ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"
                }
                aria-hidden="true"
              />
              تحديث
            </Button>
          </div>

          {!attendanceAvailable && status === "ready" ? (
            <p className="mt-2 text-[11px] text-az-muted">
              تعذّر تحميل سجلات التحضير؛ فلتر التحضير معطّل مؤقتًا.
            </p>
          ) : null}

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
              <SkeletonTable rows={6} />
            ) : status === "error" ? (
              <EmptyState
                icon={WifiOff}
                title="تعذّر تحميل المحاضرات"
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
              <ResponsiveTable
                columns={COLUMNS}
                rows={filtered}
                getRowKey={(lecture) => String(lecture.id)}
                caption="قائمة محاضرات المنصة"
                emptyState={
                  lectures.length === 0
                    ? "لا توجد محاضرات مسجلة بعد."
                    : "لا توجد نتائج مطابقة للفلاتر."
                }
              />
            )}
          </div>
        </CardContent>
      </Card>

      {formOpen ? (
        <LectureFormModal
          courses={courses}
          onClose={() => setFormOpen(false)}
          onSaved={handleLectureSaved}
        />
      ) : null}
    </div>
  );
}
