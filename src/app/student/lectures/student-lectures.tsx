"use client";

import {
  CalendarDays,
  CheckCircle2,
  ExternalLink,
  Eye,
  Loader2,
  RefreshCw,
  Video,
  WifiOff,
  XCircle,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Select } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Pill, type PillTone } from "@/components/ui/pill";
import { SearchInput } from "@/components/ui/search-input";
import { Skeleton, SkeletonStatCard } from "@/components/ui/skeleton";
import { StatCard, StatGrid } from "@/components/ui/stat-card";
import { cn } from "@/lib/cn";
import { formatAbsoluteTime, formatCount } from "@/lib/owner/format";
import {
  fetchStudentLectureDetail,
  recordAttendance,
  type StudentLectureDetail,
  type StudentLectureItem,
} from "@/lib/student/lectures";
import { useStudentLectures } from "@/lib/student/use-student-lectures";

const STATUS_META: Record<string, { label: string; tone: PillTone }> = {
  live: { label: "جارية الآن", tone: "success" },
  attended: { label: "حضرتها", tone: "info" },
  upcoming: { label: "قادمة", tone: "warning" },
  missed: { label: "فائتة", tone: "danger" },
};

const TYPE_LABELS: Record<string, string> = {
  direct: "مباشر",
  online: "أونلاين",
  recorded: "مسجل",
};

function statusMeta(status: string): { label: string; tone: PillTone } {
  return STATUS_META[status] ?? { label: status || "—", tone: "neutral" };
}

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

export function StudentLecturesPage() {
  const { status, lectures, courses, stats, refresh } = useStudentLectures();
  const [courseFilter, setCourseFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [query, setQuery] = useState("");

  const [attendanceTarget, setAttendanceTarget] =
    useState<StudentLectureItem | null>(null);
  const [code, setCode] = useState("");
  const [attendanceBusy, setAttendanceBusy] = useState(false);
  const [attendanceError, setAttendanceError] = useState<string | null>(null);
  const [detailsTarget, setDetailsTarget] =
    useState<StudentLectureItem | null>(null);
  const [detailsData, setDetailsData] = useState<StudentLectureDetail | null>(
    null,
  );
  const [detailsStatus, setDetailsStatus] = useState<
    "loading" | "ready" | "error"
  >("loading");
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  const loading = status === "loading";

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();

    return lectures.filter((lecture) => {
      if (
        courseFilter !== "all" &&
        String(lecture.course_id) !== courseFilter
      ) {
        return false;
      }
      if (statusFilter !== "all" && lecture.status !== statusFilter) {
        return false;
      }
      if (typeFilter !== "all" && lecture.lecture_type !== typeFilter) {
        return false;
      }
      if (search) {
        const haystack =
          `${lecture.title ?? ""} ${lecture.course_title ?? ""} ${lecture.course_code ?? ""} ${lecture.teacher ?? ""}`.toLowerCase();
        if (!haystack.includes(search)) return false;
      }
      return true;
    });
  }, [lectures, courseFilter, statusFilter, typeFilter, query]);

  async function openDetails(lecture: StudentLectureItem) {
    setDetailsTarget(lecture);
    setDetailsData(null);
    setDetailsError(null);
    setDetailsStatus("loading");
    try {
      const data = await fetchStudentLectureDetail(lecture.id);
      setDetailsData(data);
      setDetailsStatus("ready");
    } catch {
      setDetailsStatus("error");
      setDetailsError("تعذّر تحميل تفاصيل المحاضرة. أعد المحاولة.");
    }
  }

  function openAttendance(lecture: StudentLectureItem) {
    setAttendanceTarget(lecture);
    setCode("");
    setAttendanceError(null);
  }

  async function submitAttendance() {
    if (!attendanceTarget || attendanceBusy) return;

    if (!code.trim()) {
      setAttendanceError("أدخل رمز التحضير.");
      return;
    }

    setAttendanceBusy(true);
    setAttendanceError(null);

    try {
      const outcome = await recordAttendance(
        attendanceTarget.id,
        code.trim(),
      );

      if (!outcome.ok) {
        setAttendanceError(outcome.error);
        return;
      }

      setNotice({
        kind: "success",
        text: `تم تسجيل حضورك في «${attendanceTarget.title ?? "المحاضرة"}».`,
      });
      setAttendanceTarget(null);
      await refresh();
    } finally {
      setAttendanceBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-az-ink">المحاضرات</h2>
          <p className="mt-1 text-xs text-az-muted">
            صفّ محاضراتك وتابع حضورك وافتح التفاصيل.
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
                  value={formatCount(stats.total)}
                  icon={Video}
                  tone="navy"
                />
                <StatCard
                  label="حضرتها"
                  value={formatCount(stats.attended)}
                  icon={CheckCircle2}
                  tone="success"
                />
                <StatCard
                  label="قادمة"
                  value={formatCount(stats.upcoming)}
                  icon={CalendarDays}
                  tone="info"
                />
                <StatCard
                  label="فائتة"
                  value={formatCount(stats.missed)}
                  icon={XCircle}
                  tone="danger"
                />
              </StatGrid>
            )}
          </section>

          <Card>
            <CardHeader>
              <CardTitle>محاضراتي</CardTitle>
              {status === "ready" ? (
                <Pill tone="neutral" size="sm">
                  {formatCount(filtered.length)} من{" "}
                  {formatCount(lectures.length)}
                </Pill>
              ) : null}
            </CardHeader>

            <CardContent>
              <div
                className="flex flex-wrap gap-2"
                role="group"
                aria-label="تصفية حسب المقرر"
              >
                <FilterTab
                  label="كل المقررات"
                  count={lectures.length}
                  active={courseFilter === "all"}
                  onClick={() => setCourseFilter("all")}
                />
                {courses.map((course) => (
                  <FilterTab
                    key={course.id}
                    label={
                      [course.code, course.title].filter(Boolean).join(" — ") ||
                      "مقرر"
                    }
                    count={
                      lectures.filter(
                        (lecture) => lecture.course_id === course.id,
                      ).length
                    }
                    active={courseFilter === String(course.id)}
                    onClick={() => setCourseFilter(String(course.id))}
                  />
                ))}
              </div>

              <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                <SearchInput
                  label="بحث في المحاضرات"
                  placeholder="بحث بالعنوان أو المقرر أو الأستاذ…"
                  autoComplete="off"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />

                <Select
                  aria-label="تصفية حسب الحالة"
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                >
                  <option value="all">كل الحالات</option>
                  <option value="live">جارية الآن</option>
                  <option value="attended">حضرتها</option>
                  <option value="upcoming">قادمة</option>
                  <option value="missed">فائتة</option>
                </Select>

                <Select
                  aria-label="تصفية حسب النوع"
                  value={typeFilter}
                  onChange={(event) => setTypeFilter(event.target.value)}
                >
                  <option value="all">كل الأنواع</option>
                  <option value="direct">مباشر</option>
                  <option value="online">أونلاين</option>
                  <option value="recorded">مسجل</option>
                </Select>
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
                  <div className="grid gap-3 md:grid-cols-2">
                    {Array.from({ length: 4 }).map((_, index) => (
                      <Card key={index} className="p-4">
                        <Skeleton className="h-4 w-20" />
                        <Skeleton className="mt-3 h-6 w-2/3" />
                        <Skeleton className="mt-2 h-3 w-full" />
                        <Skeleton className="mt-3 h-9 w-full" />
                      </Card>
                    ))}
                  </div>
                ) : filtered.length === 0 ? (
                  <EmptyState
                    icon={Video}
                    title={
                      lectures.length === 0
                        ? "لا توجد محاضرات مسجلة"
                        : "لا توجد محاضرات مطابقة"
                    }
                    description={
                      lectures.length === 0
                        ? "ستظهر محاضراتك هنا فور إضافتها من قبل الأستاذ."
                        : "جرّب تغيير المقرر أو الحالة أو كلمة البحث."
                    }
                  />
                ) : (
                  <ul className="grid gap-3 md:grid-cols-2">
                    {filtered.map((lecture) => {
                      const meta = statusMeta(lecture.status);
                      const canAttend =
                        lecture.attendance_open && !lecture.attended;

                      return (
                        <li key={lecture.id}>
                          <Card className="flex h-full flex-col p-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <Pill tone="info" size="sm">
                                {lecture.lecture_type
                                  ? (TYPE_LABELS[lecture.lecture_type] ??
                                    lecture.lecture_type)
                                  : "محاضرة"}
                              </Pill>
                              <Pill tone={meta.tone} size="sm" dot>
                                {meta.label}
                              </Pill>
                            </div>

                            <h3 className="mt-2 text-sm font-bold text-az-ink">
                              {lecture.title || "محاضرة"}
                            </h3>

                            <p className="mt-0.5 text-[11px] text-az-muted">
                              {[lecture.course_code, lecture.course_title]
                                .filter(Boolean)
                                .join(" — ") || "—"}
                              {lecture.teacher ? ` · ${lecture.teacher}` : ""}
                            </p>

                            {lecture.description ? (
                              <p className="mt-1 line-clamp-2 text-[11px] leading-5 text-az-muted">
                                {lecture.description}
                              </p>
                            ) : null}

                            <p className="mt-2 text-[11px] leading-5 text-az-muted">
                              {lecture.scheduled_at
                                ? formatAbsoluteTime(lecture.scheduled_at)
                                : "—"}
                              {lecture.duration_min
                                ? ` · ${formatCount(lecture.duration_min)} دقيقة`
                                : ""}
                            </p>

                            <div className="mt-3 flex flex-wrap gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => void openDetails(lecture)}
                                className="flex-1"
                              >
                                <Eye
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                التفاصيل
                              </Button>
                              {canAttend ? (
                                <Button
                                  size="sm"
                                  variant="gold"
                                  onClick={() => openAttendance(lecture)}
                                  className="flex-1"
                                >
                                  <CheckCircle2
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                  تسجيل الحضور
                                </Button>
                              ) : null}
                            </div>
                          </Card>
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

      <Modal
        open={attendanceTarget !== null}
        onClose={() => {
          if (!attendanceBusy) setAttendanceTarget(null);
        }}
        title="تسجيل الحضور"
        description={
          attendanceTarget
            ? `${attendanceTarget.title ?? "محاضرة"} — ${
                attendanceTarget.course_title ?? ""
              }`
            : undefined
        }
        closeOnBackdrop={!attendanceBusy}
        closeOnEscape={!attendanceBusy}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setAttendanceTarget(null)}
              disabled={attendanceBusy}
            >
              إلغاء
            </Button>
            <Button
              onClick={() => void submitAttendance()}
              disabled={attendanceBusy}
              aria-busy={attendanceBusy}
            >
              {attendanceBusy ? (
                <Loader2
                  className="h-4 w-4 animate-spin"
                  aria-hidden="true"
                />
              ) : null}
              تسجيل الحضور
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {attendanceError ? (
            <p
              role="alert"
              className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs leading-5 text-az-danger"
            >
              {attendanceError}
            </p>
          ) : null}

          <p className="text-xs leading-6 text-az-muted">
            أدخل رمز التحضير الذي يعلنه الأستاذ خلال المحاضرة.
          </p>

          <div>
            <label
              htmlFor="attendance-code"
              className="text-xs font-semibold text-az-ink"
            >
              رمز التحضير
            </label>
            <Input
              id="attendance-code"
              className="mt-1.5 text-center text-lg tracking-[0.3em]"
              dir="ltr"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={8}
              value={code}
              onChange={(event) => setCode(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  void submitAttendance();
                }
              }}
              disabled={attendanceBusy}
              autoFocus
            />
          </div>
        </div>
      </Modal>

      <Modal
        open={detailsTarget !== null}
        onClose={() => setDetailsTarget(null)}
        title={detailsTarget?.title || "تفاصيل المحاضرة"}
        description={
          detailsTarget
            ? [detailsTarget.course_code, detailsTarget.course_title]
                .filter(Boolean)
                .join(" — ")
            : undefined
        }
        size="lg"
        footer={<Button onClick={() => setDetailsTarget(null)}>إغلاق</Button>}
      >
        {detailsStatus === "loading" ? (
          <div className="space-y-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : detailsStatus === "error" ? (
          <EmptyState
            icon={WifiOff}
            title="تعذّر تحميل التفاصيل"
            description={detailsError ?? "أعد المحاولة."}
            action={
              detailsTarget ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void openDetails(detailsTarget)}
                >
                  إعادة المحاولة
                </Button>
              ) : undefined
            }
          />
        ) : detailsData ? (
          <div className="space-y-4">
            {detailsData.description ? (
              <p className="text-sm leading-7 text-az-muted">
                {detailsData.description}
              </p>
            ) : null}

            <div className="flex flex-wrap gap-2">
              {detailsData.youtube_url ? (
                <a
                  href={detailsData.youtube_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-10 items-center gap-2 rounded-az-sm bg-az-navy px-4 text-xs font-bold text-white transition-colors hover:bg-az-navy-mid"
                >
                  <Video className="h-4 w-4" aria-hidden="true" />
                  {detailsData.lecture_type === "recorded"
                    ? "مشاهدة التسجيل"
                    : "مشاهدة المحاضرة"}
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              ) : null}

              {detailsData.live_url ? (
                <a
                  href={detailsData.live_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-10 items-center gap-2 rounded-az-sm bg-az-gold px-4 text-xs font-bold text-az-navy-deep transition-colors hover:bg-az-gold-light"
                >
                  <Video className="h-4 w-4" aria-hidden="true" />
                  دخول البث المباشر
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              ) : null}

              {!detailsData.youtube_url && !detailsData.live_url ? (
                <p className="rounded-az-sm border border-dashed border-az-line bg-az-subtle px-3 py-2 text-xs leading-6 text-az-muted">
                  سيظهر رابط البث هنا عند إتاحته من الأستاذ. إذا كانت
                  المحاضرة مجدولة، يُفتح الرابط عند بدء المحاضرة أو فتح التحضير.
                </p>
              ) : null}
            </div>

            <dl className="grid gap-3 sm:grid-cols-2">
              <div>
                <dt className="text-[11px] text-az-muted">النوع</dt>
                <dd className="mt-0.5 text-sm font-semibold text-az-ink">
                  {detailsData.lecture_type
                    ? (TYPE_LABELS[detailsData.lecture_type] ??
                      detailsData.lecture_type)
                    : "—"}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-az-muted">الحالة</dt>
                <dd className="mt-0.5 text-sm font-semibold text-az-ink">
                  {statusMeta(detailsTarget?.status ?? "upcoming").label}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-az-muted">الموعد</dt>
                <dd className="mt-0.5 text-sm font-semibold text-az-ink">
                  {detailsData.scheduled_at
                    ? formatAbsoluteTime(detailsData.scheduled_at)
                    : "—"}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-az-muted">المدة</dt>
                <dd className="mt-0.5 text-sm font-semibold text-az-ink">
                  {detailsData.duration_min
                    ? `${formatCount(detailsData.duration_min)} دقيقة`
                    : "—"}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-az-muted">الأستاذ</dt>
                <dd className="mt-0.5 text-sm font-semibold text-az-ink">
                  {detailsData.teacher || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-az-muted">الحضور</dt>
                <dd className="mt-0.5 text-sm font-semibold text-az-ink">
                  {detailsData.attended
                    ? "تم تسجيل الحضور"
                    : detailsData.attendance_open
                      ? "التحضير مفتوح"
                      : "لم يُسجَّل"}
                </dd>
              </div>
            </dl>

            {detailsData.recording_note ? (
              <p className="rounded-az-sm border border-az-line bg-az-subtle px-3 py-2 text-xs leading-6 text-az-muted">
                {detailsData.recording_note}
              </p>
            ) : null}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
