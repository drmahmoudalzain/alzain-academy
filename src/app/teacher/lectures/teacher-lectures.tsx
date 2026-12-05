"use client";

import {
  BookOpen,
  CalendarDays,
  Eye,
  RefreshCw,
  Users,
  Video,
  WifiOff,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Select } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Pill, type PillTone } from "@/components/ui/pill";
import {
  ResponsiveTable,
  type TableColumn,
} from "@/components/ui/responsive-table";
import { SearchInput } from "@/components/ui/search-input";
import { SkeletonStatCard, SkeletonTable } from "@/components/ui/skeleton";
import { StatCard, StatGrid } from "@/components/ui/stat-card";
import { formatAbsoluteTime, formatCount } from "@/lib/owner/format";
import type { TeacherLecture } from "@/lib/teacher/lectures";
import { useTeacherLectures } from "@/lib/teacher/use-teacher-lectures";

const TYPE_LABELS: Record<string, string> = {
  direct: "مباشر",
  online: "أونلاين",
  recorded: "مسجل",
};

const STATUS_LABELS: Record<string, { label: string; tone: PillTone }> = {
  scheduled: { label: "مجدولة", tone: "info" },
  live: { label: "مباشرة", tone: "success" },
  ended: { label: "منتهية", tone: "neutral" },
};

const BROADCAST_MODE_LABELS: Record<string, string> = {
  internal: "على المنصة",
  youtube: "YouTube",
  meet: "Google Meet",
};

const BROADCAST_MEDIA_LABELS: Record<string, string> = {
  audio: "صوت",
  video: "صوت وصورة",
  both: "صوت وصورة (كامل)",
};

function typeLabel(type: string | null): string {
  return type ? (TYPE_LABELS[type] ?? type) : "—";
}

function statusMeta(status: string | null): { label: string; tone: PillTone } {
  return status
    ? (STATUS_LABELS[status] ?? { label: status, tone: "neutral" })
    : { label: "—", tone: "neutral" };
}

function DetailRow({
  label,
  value,
}: {
  label: string;
  value: string | null | undefined;
}) {
  return (
    <div>
      <dt className="text-[11px] text-az-muted">{label}</dt>
      <dd className="mt-0.5 text-sm font-semibold text-az-ink">
        {value || "—"}
      </dd>
    </div>
  );
}

export function TeacherLecturesPage() {
  const { status, lectures, courses, attendanceAvailable, refresh } =
    useTeacherLectures();
  const [query, setQuery] = useState("");
  const [courseId, setCourseId] = useState("all");
  const [type, setType] = useState("all");
  const [lectureStatus, setLectureStatus] = useState("all");
  const [selected, setSelected] = useState<TeacherLecture | null>(null);

  const loading = status === "loading";

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();

    return lectures.filter((lecture) => {
      if (courseId !== "all" && String(lecture.course_id) !== courseId) {
        return false;
      }
      if (type !== "all" && lecture.lecture_type !== type) return false;
      if (
        lectureStatus !== "all" &&
        lecture.status !== lectureStatus
      ) {
        return false;
      }

      if (search) {
        const haystack =
          `${lecture.title ?? ""} ${lecture.course_title ?? ""} ${lecture.course_code ?? ""}`.toLowerCase();
        if (!haystack.includes(search)) return false;
      }

      return true;
    });
  }, [lectures, query, courseId, type, lectureStatus]);

  const upcoming = lectures.filter(
    (lecture) => lecture.status === "scheduled",
  ).length;
  const attendanceTotal = attendanceAvailable
    ? lectures.reduce(
        (sum, lecture) => sum + (lecture.attendance_count ?? 0),
        0,
      )
    : null;

  const columns: TableColumn<TeacherLecture>[] = [
    {
      header: "المحاضرة",
      primary: true,
      cell: (lecture) => (
        <span className="block">
          <span className="block font-semibold">
            {lecture.title || "—"}
          </span>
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
      header: "الموعد",
      cell: (lecture) =>
        lecture.scheduled_at ? formatAbsoluteTime(lecture.scheduled_at) : "—",
    },
    {
      header: "المدة",
      cell: (lecture) =>
        lecture.duration_min ? `${formatCount(lecture.duration_min)} د` : "—",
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
    {
      header: "إجراء",
      cell: (lecture) => (
        <Button
          size="sm"
          variant="ghost"
          onClick={() => setSelected(lecture)}
          aria-label={`تفاصيل محاضرة ${lecture.title ?? ""}`}
          className="whitespace-nowrap"
        >
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          تفاصيل
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-az-ink">محاضراتي</h2>
          <p className="mt-1 text-xs text-az-muted">
            محاضرات مقرراتك مع الفلاتر وتفاصيل البث والتحضير.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Pill tone="info" size="md">
            للقراءة فقط
          </Pill>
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
      </div>

      {status === "error" ? (
        <EmptyState
          icon={WifiOff}
          title="تعذّر تحميل محاضراتك"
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
          <section aria-label="ملخص المحاضرات">
            {loading ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {Array.from({ length: 4 }).map((_, index) => (
                  <SkeletonStatCard key={index} />
                ))}
              </div>
            ) : (
              <StatGrid>
                <StatCard
                  label="إجمالي المحاضرات"
                  value={formatCount(lectures.length)}
                  icon={Video}
                  tone="navy"
                />
                <StatCard
                  label="محاضرات مجدولة"
                  value={formatCount(upcoming)}
                  icon={CalendarDays}
                  tone="gold"
                />
                <StatCard
                  label="سجلات التحضير"
                  value={formatCount(attendanceTotal)}
                  icon={Users}
                  tone="info"
                />
                <StatCard
                  label="المقررات"
                  value={formatCount(courses.length)}
                  icon={BookOpen}
                  tone="success"
                />
              </StatGrid>
            )}
          </section>

          <Card>
            <CardHeader>
              <CardTitle>قائمة المحاضرات</CardTitle>
              {status === "ready" ? (
                <Pill tone="neutral" size="sm">
                  {formatCount(filtered.length)} من{" "}
                  {formatCount(lectures.length)}
                </Pill>
              ) : null}
            </CardHeader>

            <CardContent>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
                <SearchInput
                  wrapperClassName="sm:col-span-2 lg:col-span-2"
                  label="بحث في المحاضرات"
                  placeholder="بحث بالعنوان أو المقرر…"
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
                  aria-label="تصفية حسب النوع"
                  value={type}
                  onChange={(event) => setType(event.target.value)}
                >
                  <option value="all">كل الأنواع</option>
                  <option value="direct">مباشر</option>
                  <option value="online">أونلاين</option>
                  <option value="recorded">مسجل</option>
                </Select>

                <Select
                  aria-label="تصفية حسب الحالة"
                  value={lectureStatus}
                  onChange={(event) => setLectureStatus(event.target.value)}
                >
                  <option value="all">كل الحالات</option>
                  <option value="scheduled">مجدولة</option>
                  <option value="live">مباشرة</option>
                  <option value="ended">منتهية</option>
                </Select>
              </div>

              <div className="mt-4">
                {loading ? (
                  <SkeletonTable rows={6} />
                ) : (
                  <ResponsiveTable
                    columns={columns}
                    rows={filtered}
                    getRowKey={(lecture) => String(lecture.id)}
                    caption="محاضرات الأستاذ"
                    emptyState={
                      lectures.length === 0
                        ? "لا توجد محاضرات مسجلة في مقرراتك."
                        : "لا توجد نتائج مطابقة للفلاتر."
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
        title={selected?.title || "تفاصيل المحاضرة"}
        description={
          selected
            ? `${typeLabel(selected.lecture_type)}${
                selected.course_title ? ` — ${selected.course_title}` : ""
              }`
            : undefined
        }
        size="lg"
        footer={<Button onClick={() => setSelected(null)}>إغلاق</Button>}
      >
        {selected ? (
          <div className="space-y-4">
            {selected.description ? (
              <p className="text-sm leading-7 text-az-muted">
                {selected.description}
              </p>
            ) : null}

            <dl className="grid gap-3 sm:grid-cols-2">
              <DetailRow
                label="المقرر"
                value={
                  selected.course_title
                    ? `${selected.course_code ?? ""} — ${selected.course_title}`
                    : null
                }
              />
              <DetailRow
                label="الموعد"
                value={
                  selected.scheduled_at
                    ? formatAbsoluteTime(selected.scheduled_at)
                    : null
                }
              />
              <DetailRow
                label="المدة"
                value={
                  selected.duration_min
                    ? `${formatCount(selected.duration_min)} دقيقة`
                    : null
                }
              />
              <DetailRow
                label="الحالة"
                value={statusMeta(selected.status).label}
              />
              <DetailRow
                label="وضع البث"
                value={
                  selected.broadcast_mode
                    ? (BROADCAST_MODE_LABELS[selected.broadcast_mode] ??
                      selected.broadcast_mode)
                    : null
                }
              />
              <DetailRow
                label="وسائط البث"
                value={
                  selected.broadcast_media
                    ? (BROADCAST_MEDIA_LABELS[selected.broadcast_media] ??
                      selected.broadcast_media)
                    : null
                }
              />
              <DetailRow
                label="سجلات التحضير"
                value={
                  selected.attendance_count === null
                    ? null
                    : formatCount(selected.attendance_count)
                }
              />
            </dl>

            <div className="space-y-2">
              {selected.youtube_url ? (
                <a
                  href={selected.youtube_url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex min-h-10 items-center justify-between gap-2 rounded-az-sm border border-az-line px-3 text-xs font-semibold text-az-info hover:bg-az-subtle"
                >
                  <span>رابط YouTube</span>
                  <span lang="en" dir="ltr" className="truncate text-az-muted">
                    {selected.youtube_url}
                  </span>
                </a>
              ) : null}
              {selected.live_url ? (
                <a
                  href={selected.live_url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex min-h-10 items-center justify-between gap-2 rounded-az-sm border border-az-line px-3 text-xs font-semibold text-az-info hover:bg-az-subtle"
                >
                  <span>رابط البث المباشر</span>
                  <span lang="en" dir="ltr" className="truncate text-az-muted">
                    {selected.live_url}
                  </span>
                </a>
              ) : null}
              {!selected.youtube_url && !selected.live_url ? (
                <p className="text-xs text-az-muted">
                  لا توجد روابط بث مسجلة لهذه المحاضرة.
                </p>
              ) : null}
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
