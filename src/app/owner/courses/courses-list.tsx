"use client";

import {
  Archive,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
  Users,
  WifiOff,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Button, buttonClass } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Pill } from "@/components/ui/pill";
import {
  ResponsiveTable,
  type TableColumn,
} from "@/components/ui/responsive-table";
import { SearchInput } from "@/components/ui/search-input";
import { SkeletonTable } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import {
  setCourseArchived,
  type OwnerCourse,
} from "@/lib/owner/courses";
import { formatCount } from "@/lib/owner/format";
import { useOwnerCourses } from "@/lib/owner/use-owner-courses";
import { getSupabaseClient } from "@/lib/supabase";
import { CourseFormModal } from "./course-form";

const TRACK_LABELS: Record<string, string> = {
  bachelor: "بكالوريوس مشترك",
  bachelor_m: "بكالوريوس · ذكور",
  bachelor_f: "بكالوريوس · إناث",
  equiv: "معادل",
  external: "خارجي",
  grad: "دراسات عليا",
};

const LEVEL_LABELS: Record<number, string> = {
  1: "الأول",
  2: "الثاني",
  3: "الثالث",
  4: "الرابع",
};

type Notice = {
  kind: "success" | "error";
  text: string;
};

function trackLabel(track: string): string {
  return TRACK_LABELS[track] ?? track ?? "—";
}

function ArchivePill({ archived }: { archived: boolean }) {
  return (
    <Pill tone={archived ? "neutral" : "success"} size="sm" dot>
      {archived ? "مؤرشف" : "نشط"}
    </Pill>
  );
}

const BASE_COLUMNS: TableColumn<OwnerCourse>[] = [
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
    header: "المسار",
    cell: (course) => trackLabel(course.track),
  },
  {
    header: "المستوى",
    cell: (course) =>
      course.level ? (LEVEL_LABELS[course.level] ?? String(course.level)) : "—",
  },
  {
    header: "الأستاذ",
    cell: (course) => course.teacher_name || "—",
  },
  {
    header: "المقرر الأصل",
    cell: (course) => (
      <span lang="en" dir="ltr">
        {course.parent_code || "—"}
      </span>
    ),
  },
  {
    header: "الحالة",
    cell: (course) => <ArchivePill archived={course.archived} />,
  },
];

export function CoursesList() {
  const { status, courses, refresh } = useOwnerCourses();
  const [query, setQuery] = useState("");
  const [track, setTrack] = useState("all");
  const [archiveState, setArchiveState] = useState("active");
  const [pending, setPending] = useState<OwnerCourse | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<OwnerCourse | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<OwnerCourse | null>(null);
  const [deleteStatus, setDeleteStatus] = useState<
    "loading" | "ready" | "error"
  >("loading");
  const [deleteCounts, setDeleteCounts] = useState<Record<string, number>>({});
  const [deleteBlockers, setDeleteBlockers] = useState<string[]>([]);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const busy = busyId !== null;
  const loading = status === "loading";

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();

    return courses.filter((course) => {
      if (archiveState === "active" && course.archived) return false;
      if (archiveState === "archived" && !course.archived) return false;
      if (track !== "all" && course.track !== track) return false;

      if (search) {
        const haystack =
          `${course.title} ${course.code} ${course.teacher_name ?? ""} ${course.parent_code ?? ""}`.toLowerCase();
        if (!haystack.includes(search)) return false;
      }

      return true;
    });
  }, [courses, query, track, archiveState]);

  const activeCount = courses.filter((course) => !course.archived).length;
  const archivedCount = courses.length - activeCount;

  async function confirmArchive() {
    if (!pending || busy) return;

    const course = pending;
    const archived = !course.archived;
    setBusyId(course.id);
    setNotice(null);

    try {
      const result = await setCourseArchived(course, archived);

      if (!result.ok) {
        setPending(null);
        setNotice({ kind: "error", text: result.error });
        return;
      }

      setPending(null);
      setNotice({
        kind: "success",
        text: archived
          ? `تمت أرشفة «${course.title}».`
          : `تم استرجاع «${course.title}».`,
      });
      await refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function openDelete(course: OwnerCourse) {
    setDeleteTarget(course);
    setDeleteStatus("loading");
    setDeleteCounts({});
    setDeleteBlockers([]);
    setDeleteError(null);
    try {
      const { data, error } = await getSupabaseClient().rpc(
        "management_preflight_delete_course",
        { p_course_id: course.id },
      );
      if (error) {
        setDeleteError("تعذّر فحص ارتباطات المقرر.");
        setDeleteStatus("error");
        return;
      }
      const raw = data as {
        ok?: boolean;
        error?: string;
        data?: { counts?: Record<string, unknown>; blockers?: unknown };
      } | null;
      if (raw?.ok !== true) {
        setDeleteError(String(raw?.error ?? "تعذّر فحص ارتباطات المقرر."));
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
      setDeleteError("تعذّر فحص ارتباطات المقرر.");
      setDeleteStatus("error");
    }
  }

  async function confirmDeleteCourse() {
    if (!deleteTarget || deleteBusy) return;
    setDeleteBusy(true);
    setDeleteError(null);
    try {
      const { data, error } = await getSupabaseClient().rpc(
        "management_delete_course",
        { p_course_id: deleteTarget.id },
      );
      if (error) {
        setDeleteError("تعذّر حذف المقرر.");
        return;
      }
      const raw = data as { ok?: boolean; error?: string } | null;
      if (raw?.ok !== true) {
        setDeleteError(String(raw?.error ?? "تعذّر حذف المقرر."));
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

  async function confirmForceDeleteCourse() {
    if (!deleteTarget || deleteBusy) return;
    setDeleteBusy(true);
    setDeleteError(null);
    try {
      const { data, error } = await getSupabaseClient().rpc(
        "management_force_delete_course",
        { p_course_id: deleteTarget.id },
      );
      if (error) {
        setDeleteError("تعذّر حذف المقرر مع بياناته.");
        return;
      }
      const raw = data as { ok?: boolean; error?: string } | null;
      if (raw?.ok !== true) {
        setDeleteError(String(raw?.error ?? "تعذّر حذف المقرر مع بياناته."));
        return;
      }
      setDeleteTarget(null);
      setNotice({
        kind: "success",
        text: `تم حذف «${deleteTarget.title}» وكل بياناته نهائيًا.`,
      });
      await refresh();
    } finally {
      setDeleteBusy(false);
    }
  }

  function handleCourseSaved(message: string) {
    setFormOpen(false);
    setEditing(null);
    setNotice({ kind: "success", text: message });
    void refresh();
  }

  const columns: TableColumn<OwnerCourse>[] = [
    ...BASE_COLUMNS,
    {
      header: "إجراء",
      cell: (course) => (
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          <Link
            href={`/owner/enrollments?course=${course.id}`}
            className={buttonClass({ variant: "ghost", size: "icon" })}
            aria-label={`تسجيل طلاب مقرر ${course.title}`}
            title="تسجيل الطلاب"
          >
            <Users className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Button
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() => {
              setEditing(course);
              setFormOpen(true);
            }}
            aria-label={`تعديل مقرر ${course.title}`}
            className="whitespace-nowrap"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            تعديل
          </Button>

          <Button
            size="icon"
            variant="ghost"
            disabled={busy}
            onClick={() => setPending(course)}
            aria-label={`${course.archived ? "استرجاع" : "أرشفة"} مقرر ${course.title}`}
            title={course.archived ? "استرجاع" : "أرشفة"}
          >
            {course.archived ? (
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Archive className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </Button>

          <Button
            size="icon"
            variant="ghost"
            disabled={busy}
            onClick={() => void openDelete(course)}
            aria-label={`حذف مقرر ${course.title} نهائيًا`}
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
          <h2 className="text-lg font-bold text-az-ink">المقررات</h2>
          <p className="mt-1 text-xs text-az-muted">
            ابحث وصفّي المقررات، وأرشفها أو استرجعها.
          </p>
        </div>

        {status === "ready" ? (
          <div className="flex flex-wrap items-center gap-2">
            <Pill tone="success" size="sm" dot>
              نشطة: {formatCount(activeCount)}
            </Pill>
            <Pill tone="neutral" size="sm" dot>
              مؤرشفة: {formatCount(archivedCount)}
            </Pill>
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              إضافة مقرر
            </Button>
          </div>
        ) : (
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            إضافة مقرر
          </Button>
        )}
      </div>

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
          <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
            <Field id="course-search" label="بحث">
              <SearchInput
                id="course-search"
                label="بحث في المقررات"
                placeholder="بحث بالعنوان أو الرمز أو الأستاذ…"
                autoComplete="off"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </Field>

            <Field id="course-track-filter" label="المسار">
              <Select
                id="course-track-filter"
                aria-label="تصفية حسب المسار"
                value={track}
                onChange={(event) => setTrack(event.target.value)}
              >
                <option value="all">كل المسارات</option>
                {Object.entries(TRACK_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </Field>

            <Field id="course-archive-filter" label="الحالة">
              <Select
                id="course-archive-filter"
                aria-label="تصفية حسب حالة الأرشفة"
                value={archiveState}
                onChange={(event) => setArchiveState(event.target.value)}
              >
                <option value="active">النشطة</option>
                <option value="archived">المؤرشفة</option>
                <option value="all">الكل</option>
              </Select>
            </Field>

            <div className="flex items-end">
              <Button
                variant="outline"
                onClick={() => void refresh()}
                disabled={loading || busy}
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
                title="تعذّر تحميل المقررات"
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
                getRowKey={(course) => String(course.id)}
                caption="قائمة مقررات المنصة"
                emptyState={
                  courses.length === 0
                    ? "لا توجد مقررات مسجلة بعد."
                    : "لا توجد نتائج مطابقة للبحث أو التصفية."
                }
              />
            )}
          </div>
        </CardContent>
      </Card>

      {formOpen ? (
        <CourseFormModal
          course={editing}
          courses={courses}
          onClose={() => {
            setFormOpen(false);
            setEditing(null);
          }}
          onSaved={handleCourseSaved}
        />
      ) : null}

      <Modal
        open={pending !== null}
        onClose={() => {
          if (!busy) setPending(null);
        }}
        title={pending?.archived ? "استرجاع المقرر" : "أرشفة المقرر"}
        closeOnBackdrop={!busy}
        closeOnEscape={!busy}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setPending(null)}
              disabled={busy}
            >
              إلغاء
            </Button>
            <Button
              variant={pending?.archived ? "gold" : "danger"}
              onClick={() => void confirmArchive()}
              disabled={busy}
              aria-busy={busy}
            >
              {busy ? (
                <Loader2
                  className="h-4 w-4 animate-spin"
                  aria-hidden="true"
                />
              ) : null}
              {pending?.archived ? "استرجاع" : "أرشفة"}
            </Button>
          </>
        }
      >
        <p className="leading-7 text-az-muted">
          {pending?.archived
            ? `سيُسترجَع «${pending?.title}» إلى قائمة المقررات النشطة.`
            : `ستُؤرشف «${pending?.title}» وتختفي من القوائم النشطة، مع بقاء بياناتها.`}
        </p>
      </Modal>

      <Modal
        open={deleteTarget !== null}
        onClose={() => {
          if (!deleteBusy) setDeleteTarget(null);
        }}
        title="حذف المقرر نهائيًا"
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
              onClick={() => void confirmDeleteCourse()}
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
                onClick={() => void confirmForceDeleteCourse()}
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
            لا يمكن التراجع. الحذف العادي مسموح فقط إذا لم توجد ارتباطات، ويمكن
            الحذف مع البيانات المرتبطة عند الحاجة.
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
                {[
                  ["children", "مقررات فرعية"],
                  ["lectures", "محاضرات"],
                  ["exams", "اختبارات"],
                  ["assignments", "واجبات"],
                  ["enrollments", "تسجيلات"],
                  ["submissions", "تسليمات"],
                  ["points", "نقاط"],
                  ["attendance", "حضور"],
                ].map(([key, label]) => (
                  <div
                    key={key}
                    className="rounded-az-sm border border-az-line bg-az-subtle px-2 py-1.5"
                  >
                    <p className="text-[10px] text-az-muted">{label}</p>
                    <p className="mt-0.5 text-sm font-bold text-az-ink">
                      {formatCount(deleteCounts[key] ?? 0)}
                    </p>
                  </div>
                ))}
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
