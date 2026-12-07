"use client";

import {
  CheckCircle2,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
  WifiOff,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Pill, type PillTone } from "@/components/ui/pill";
import {
  ResponsiveTable,
  type TableColumn,
} from "@/components/ui/responsive-table";
import { SearchInput } from "@/components/ui/search-input";
import { SkeletonTable } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import { formatAbsoluteTime, formatCount } from "@/lib/owner/format";
import type { OwnerLecture } from "@/lib/owner/lectures";
import { useOwnerLectures } from "@/lib/owner/use-owner-lectures";
import { getSupabaseClient } from "@/lib/supabase";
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
  const [query, setQuery] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<OwnerLecture | null>(null);
  const [deleteCounts, setDeleteCounts] = useState<Record<string, number>>({});
  const [deleteBlockers, setDeleteBlockers] = useState<string[]>([]);
  const [deleteStatus, setDeleteStatus] = useState<
    "loading" | "ready" | "error"
  >("loading");
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [attendanceTarget, setAttendanceTarget] =
    useState<OwnerLecture | null>(null);
  const [attendanceStatus, setAttendanceStatus] = useState<
    "loading" | "ready" | "error"
  >("loading");
  const [attendanceOpen, setAttendanceOpen] = useState(false);
  const [attendanceCode, setAttendanceCode] = useState("");
  const [attendanceBusy, setAttendanceBusy] = useState(false);
  const [attendanceError, setAttendanceError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  const loading = status === "loading";

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();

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

      if (search) {
        const haystack =
          `${lecture.title} ${lecture.course_title ?? ""} ${lecture.course_code ?? ""}`.toLowerCase();
        if (!haystack.includes(search)) return false;
      }

      return true;
    });
  }, [lectures, courseId, type, attendance, query]);

  function handleLectureSaved(message: string) {
    setFormOpen(false);
    setNotice({ kind: "success", text: message });
    void refresh();
  }

  async function openAttendance(lecture: OwnerLecture) {
    setAttendanceTarget(lecture);
    setAttendanceStatus("loading");
    setAttendanceError(null);
    setAttendanceCode("");
    try {
      const { data, error } = await getSupabaseClient().rpc(
        "management_get_lecture",
        { p_lecture_id: lecture.id },
      );
      if (error) {
        setAttendanceError("تعذّر تحميل بيانات التحضير.");
        setAttendanceStatus("error");
        return;
      }
      const raw = data as {
        ok?: boolean;
        error?: string;
        data?: { attendance_open?: boolean; attendance_code?: string | null };
      } | null;
      if (raw?.ok !== true) {
        setAttendanceError(String(raw?.error ?? "تعذّر تحميل بيانات التحضير."));
        setAttendanceStatus("error");
        return;
      }
      setAttendanceOpen(raw.data?.attendance_open === true);
      setAttendanceCode(raw.data?.attendance_code ?? "");
      setAttendanceStatus("ready");
    } catch {
      setAttendanceError("تعذّر تحميل بيانات التحضير.");
      setAttendanceStatus("error");
    }
  }

  async function saveAttendance(open: boolean) {
    if (!attendanceTarget || attendanceBusy) return;
    setAttendanceBusy(true);
    setAttendanceError(null);
    const code =
      attendanceCode.trim() ||
      (open ? String(Math.floor(1000 + Math.random() * 9000)) : "");
    if (open && !attendanceCode.trim()) setAttendanceCode(code);
    try {
      const { data, error } = await getSupabaseClient().rpc(
        "management_set_attendance",
        {
          p_lecture_id: attendanceTarget.id,
          p_open: open,
          p_code: code || undefined,
        },
      );
      if (error) {
        setAttendanceError("تعذّر تحديث حالة التحضير.");
        return;
      }
      const raw = data as { ok?: boolean; error?: string } | null;
      if (raw?.ok !== true) {
        setAttendanceError(String(raw?.error ?? "تعذّر تحديث حالة التحضير."));
        return;
      }
      setAttendanceOpen(open);
      setNotice({
        kind: "success",
        text: open
          ? "تم فتح التحضير. شارك الرمز مع الطلاب."
          : "تم إغلاق التحضير.",
      });
      await refresh();
    } finally {
      setAttendanceBusy(false);
    }
  }

  async function openDelete(lecture: OwnerLecture) {
    setDeleteTarget(lecture);
    setDeleteStatus("loading");
    setDeleteCounts({});
    setDeleteBlockers([]);
    setDeleteError(null);
    try {
      const { data, error } = await getSupabaseClient().rpc(
        "management_preflight_delete_lecture",
        { p_lecture_id: lecture.id },
      );
      if (error) {
        setDeleteError("تعذّر فحص ارتباطات المحاضرة.");
        setDeleteStatus("error");
        return;
      }
      const raw = data as {
        ok?: boolean;
        error?: string;
        data?: { counts?: Record<string, unknown>; blockers?: unknown };
      } | null;
      if (raw?.ok !== true) {
        setDeleteError(String(raw?.error ?? "تعذّر فحص ارتباطات المحاضرة."));
        setDeleteStatus("error");
        return;
      }
      setDeleteCounts(
        Object.fromEntries(
          Object.entries(raw.data?.counts ?? {}).map(([key, value]) => [
            key,
            Number(value ?? 0) || 0,
          ]),
        ),
      );
      setDeleteBlockers(
        Array.isArray(raw.data?.blockers)
          ? raw.data.blockers.map(String)
          : [],
      );
      setDeleteStatus("ready");
    } catch {
      setDeleteError("تعذّر فحص ارتباطات المحاضرة.");
      setDeleteStatus("error");
    }
  }

  async function confirmDeleteLecture() {
    if (!deleteTarget || deleteBusy) return;
    setDeleteBusy(true);
    setDeleteError(null);
    try {
      const { data, error } = await getSupabaseClient().rpc(
        "management_delete_lecture",
        { p_lecture_id: deleteTarget.id },
      );
      if (error) {
        setDeleteError("تعذّر حذف المحاضرة.");
        return;
      }
      const raw = data as { ok?: boolean; error?: string } | null;
      if (raw?.ok !== true) {
        setDeleteError(String(raw?.error ?? "تعذّر حذف المحاضرة."));
        return;
      }
      setDeleteTarget(null);
      setNotice({
        kind: "success",
        text: `تم حذف «${deleteTarget.title}» نهائيًا.`,
      });
      await refresh();
    } finally {
      setDeleteBusy(false);
    }
  }

  async function confirmForceDeleteLecture() {
    if (!deleteTarget || deleteBusy) return;
    setDeleteBusy(true);
    setDeleteError(null);
    try {
      const { data, error } = await getSupabaseClient().rpc(
        "management_force_delete_lecture",
        { p_lecture_id: deleteTarget.id },
      );
      if (error) {
        setDeleteError("تعذّر حذف المحاضرة مع بياناتها.");
        return;
      }
      const raw = data as { ok?: boolean; error?: string } | null;
      if (raw?.ok !== true) {
        setDeleteError(String(raw?.error ?? "تعذّر حذف المحاضرة مع بياناتها."));
        return;
      }
      setDeleteTarget(null);
      setNotice({
        kind: "success",
        text: `تم حذف «${deleteTarget.title}» وكل بياناتها نهائيًا.`,
      });
      await refresh();
    } finally {
      setDeleteBusy(false);
    }
  }

  const columns: TableColumn<OwnerLecture>[] = [
    ...COLUMNS,
    {
      header: "إجراء",
      cell: (lecture) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            size="sm"
            variant="outline"
            onClick={() => void openAttendance(lecture)}
            aria-label={`إدارة تحضير ${lecture.title}`}
            className="whitespace-nowrap"
          >
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            التحضير
          </Button>
          <Button
            size="icon"
            variant="ghost"
            onClick={() => void openDelete(lecture)}
            aria-label={`حذف محاضرة ${lecture.title} نهائيًا`}
            title="حذف"
            className="text-az-danger"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </div>
      ),
    },
  ];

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
          <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
            <Field id="lecture-search" label="بحث">
              <SearchInput
                id="lecture-search"
                label="بحث في المحاضرات"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="عنوان المحاضرة أو المقرر…"
              />
            </Field>

            <Field id="lecture-course-filter" label="المقرر">
              <Select
                id="lecture-course-filter"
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
            </Field>

            <Field id="lecture-type-filter" label="النوع">
              <Select
                id="lecture-type-filter"
                aria-label="تصفية حسب نوع المحاضرة"
                value={type}
                onChange={(event) => setType(event.target.value)}
              >
                <option value="all">كل الأنواع</option>
                <option value="direct">مباشر</option>
                <option value="online">أونلاين</option>
                <option value="recorded">مسجل</option>
              </Select>
            </Field>

            <Field id="lecture-attendance-filter" label="التحضير">
              <Select
                id="lecture-attendance-filter"
                aria-label="تصفية حسب التحضير"
                value={attendance}
                onChange={(event) => setAttendance(event.target.value)}
                disabled={!attendanceAvailable}
              >
                <option value="all">كل حالات التحضير</option>
                <option value="with">عليها تحضير</option>
                <option value="none">بدون تحضير</option>
              </Select>
            </Field>

            <div className="flex items-end">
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
                columns={columns}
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

      <Modal
        open={attendanceTarget !== null}
        onClose={() => {
          if (!attendanceBusy) setAttendanceTarget(null);
        }}
        title="التحضير"
        description={attendanceTarget?.title ?? undefined}
        size="sm"
        closeOnBackdrop={!attendanceBusy}
        closeOnEscape={!attendanceBusy}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setAttendanceTarget(null)}
              disabled={attendanceBusy}
            >
              إغلاق
            </Button>
            <Button
              variant="outline"
              onClick={() => void saveAttendance(false)}
              disabled={attendanceBusy || attendanceStatus !== "ready"}
            >
              إيقاف التحضير
            </Button>
            <Button
              variant="gold"
              onClick={() => void saveAttendance(true)}
              disabled={attendanceBusy || attendanceStatus !== "ready"}
              aria-busy={attendanceBusy}
            >
              {attendanceBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              )}
              فتح التحضير
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {attendanceError ? (
            <p
              role="alert"
              className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs text-az-danger"
            >
              {attendanceError}
            </p>
          ) : null}

          {attendanceStatus === "loading" ? (
            <p className="text-xs text-az-muted">جارٍ تحميل البيانات…</p>
          ) : attendanceStatus === "ready" ? (
            <>
              <div className="flex items-center justify-between rounded-az-sm border border-az-line bg-az-subtle px-3 py-2 text-xs">
                <span className="text-az-muted">حالة التحضير</span>
                <Pill
                  tone={attendanceOpen ? "success" : "neutral"}
                  size="sm"
                  dot
                >
                  {attendanceOpen ? "مفتوح" : "مغلق"}
                </Pill>
              </div>

              <div>
                <label
                  htmlFor="lecture-attendance-code"
                  className="text-xs font-semibold text-az-ink"
                >
                  رمز التحضير
                </label>
                <div className="mt-1.5 flex gap-2">
                  <Input
                    id="lecture-attendance-code"
                    value={attendanceCode}
                    onChange={(event) => setAttendanceCode(event.target.value)}
                    placeholder="رمز من 4 أرقام"
                    inputMode="numeric"
                    maxLength={8}
                    dir="ltr"
                    disabled={attendanceBusy}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setAttendanceCode(
                        String(Math.floor(1000 + Math.random() * 9000)),
                      )
                    }
                    disabled={attendanceBusy}
                  >
                    توليد
                  </Button>
                </div>
                <p className="mt-1 text-[10px] leading-5 text-az-muted">
                  يكتب الطالب هذا الرمز في صفحة المحاضرات لتسجيل حضوره. إذا
                  تركته فارغًا سيُولَّد تلقائيًا عند الفتح.
                </p>
              </div>

              <p className="rounded-az-sm border border-az-gold/25 bg-az-gold/10 px-3 py-2 text-[11px] leading-5 text-az-ink">
                المحاضرة المجدولة تظهر للطلاب كقادمة، وعند فتح التحضير يظهر رابط
                البث المباشر للطلاب داخل التفاصيل.
              </p>
            </>
          ) : null}
        </div>
      </Modal>

      <Modal
        open={deleteTarget !== null}
        onClose={() => {
          if (!deleteBusy) setDeleteTarget(null);
        }}
        title="حذف المحاضرة نهائيًا"
        description={deleteTarget?.title}
        size="sm"
        closeOnBackdrop={!deleteBusy}
        closeOnEscape={!deleteBusy}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={deleteBusy}
            >
              إلغاء
            </Button>
            <Button
              variant="danger"
              onClick={() => void confirmDeleteLecture()}
              disabled={
                deleteBusy ||
                deleteStatus !== "ready" ||
                deleteBlockers.length > 0
              }
            >
              {deleteBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              )}
              حذف نهائي
            </Button>
            {deleteBlockers.length > 0 ? (
              <Button
                variant="danger"
                onClick={() => void confirmForceDeleteLecture()}
                disabled={deleteBusy || deleteStatus !== "ready"}
              >
                {deleteBusy ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                )}
                حذف مع البيانات المرتبطة
              </Button>
            ) : null}
          </>
        }
      >
        <div className="space-y-3">
          <p className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs leading-5 text-az-danger">
            لا يمكن التراجع. الحذف العادي مسموح فقط إذا لم توجد سجلات حضور أو
            اختبارات مرتبطة، ويمكن الحذف مع البيانات المرتبطة عند الحاجة.
          </p>

          {deleteError ? (
            <p
              role="alert"
              className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs text-az-danger"
            >
              {deleteError}
            </p>
          ) : null}

          {deleteStatus === "loading" ? (
            <p className="text-xs text-az-muted">جارٍ فحص الارتباطات…</p>
          ) : deleteStatus === "ready" ? (
            <>
              <div className="grid grid-cols-2 gap-2 text-center">
                <div className="rounded-az-sm border border-az-line bg-az-subtle px-2 py-1.5">
                  <p className="text-[10px] text-az-muted">سجلات الحضور</p>
                  <p className="mt-0.5 text-sm font-bold text-az-ink">
                    {formatCount(deleteCounts.attendance ?? 0)}
                  </p>
                </div>
                <div className="rounded-az-sm border border-az-line bg-az-subtle px-2 py-1.5">
                  <p className="text-[10px] text-az-muted">الاختبارات</p>
                  <p className="mt-0.5 text-sm font-bold text-az-ink">
                    {formatCount(deleteCounts.exams ?? 0)}
                  </p>
                </div>
              </div>
              {deleteBlockers.length > 0 ? (
                <div className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs leading-6 text-az-danger">
                  <p className="font-bold">الحذف غير متاح</p>
                  <ul className="mt-1 list-inside list-disc">
                    {deleteBlockers.map((blocker) => (
                      <li key={blocker}>{blocker}</li>
                    ))}
                  </ul>
                </div>
              ) : (
                <p className="rounded-az-sm border border-az-warn/25 bg-az-warn-bg px-3 py-2 text-xs text-az-warn">
                  لا توجد ارتباطات مانعة. يمكن الحذف النهائي.
                </p>
              )}
            </>
          ) : null}
        </div>
      </Modal>
    </div>
  );
}
