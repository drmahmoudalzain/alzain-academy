"use client";

import {
  CheckCircle2,
  ClipboardList,
  Edit3,
  FileText,
  Loader2,
  Plus,
  RefreshCw,
  Settings2,
  Trash2,
  WifiOff,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Button, buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Pill } from "@/components/ui/pill";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import { formatCount } from "@/lib/owner/format";
import {
  createAssessment,
  deleteAssessment,
  fetchAssessmentCourses,
  fetchAssessments,
  forceDeleteAssessment,
  setAssessmentPublished,
  updateAssessment,
  type AssessmentCourse,
  type AssessmentSummary,
} from "@/lib/shared/assessments";

const OTHER_TRACKS = new Set(["equiv", "external", "grad"]);
const REQUIRED_ASSIGNMENTS = 10;
const REQUIRED_POINTS = 300;

type Draft = {
  examId: number | null;
  title: string;
  description: string;
  startsAt: string | null;
  endsAt: string | null;
  durationMin: number | null;
  lectureId: number | null;
};

const EMPTY_DRAFT: Draft = {
  examId: null,
  title: "",
  description: "",
  startsAt: null,
  endsAt: null,
  durationMin: null,
  lectureId: null,
};

export function AssignmentAuthoringPage({
  editorBasePath = "/teacher/assessments",
}: {
  editorBasePath?: string;
}) {
  const router = useRouter();
  const [courses, setCourses] = useState<AssessmentCourse[]>([]);
  const [courseId, setCourseId] = useState("");
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [assessments, setAssessments] = useState<AssessmentSummary[] | null>(
    null,
  );
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] =
    useState<AssessmentSummary | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [publishingId, setPublishingId] = useState<number | null>(null);
  const [notice, setNotice] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    let active = true;

    void fetchAssessmentCourses()
      .then((all) => {
        if (!active) return;
        const other = all.filter((course) => OTHER_TRACKS.has(course.track));
        setCourses(other);
        setCourseId((current) =>
          current || (other[0] ? String(other[0].id) : ""),
        );
        setStatus(other.length === 0 ? "ready" : "loading");
      })
      .catch(() => {
        if (!active) return;
        setStatus("error");
      });

    return () => {
      active = false;
    };
  }, []);

  const loadAssessments = useCallback(async (id: string) => {
    if (!id) {
      setAssessments([]);
      setStatus("ready");
      return;
    }
    setStatus("loading");
    try {
      const rows = await fetchAssessments(Number(id));
      setAssessments(rows);
      setStatus("ready");
    } catch {
      setAssessments(null);
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    if (!courseId) return;
    let active = true;

    void fetchAssessments(Number(courseId))
      .then((rows) => {
        if (!active) return;
        setAssessments(rows);
        setStatus("ready");
      })
      .catch(() => {
        if (!active) return;
        setAssessments(null);
        setStatus("error");
      });

    return () => {
      active = false;
    };
  }, [courseId]);

  const selectedCourse = courses.find(
    (course) => String(course.id) === courseId,
  );
  const count = assessments?.length ?? 0;
  const totalPoints = (assessments ?? []).reduce(
    (sum, item) => sum + item.total_points,
    0,
  );
  const readyCount = (assessments ?? []).filter(
    (item) => item.question_count > 0 && item.total_points === 30,
  ).length;
  const countProgress = Math.min(100, (count / REQUIRED_ASSIGNMENTS) * 100);
  const pointsProgress = Math.min(100, (totalPoints / REQUIRED_POINTS) * 100);

  function selectCourse(value: string) {
    setCourseId(value);
    setAssessments(null);
    setNotice(null);
    setStatus("loading");
  }

  function openCreate() {
    setFormError(null);
    setDraft(EMPTY_DRAFT);
  }

  function openSettings(item: AssessmentSummary) {
    setFormError(null);
    setDraft({
      examId: item.id,
      title: item.title,
      description: item.description ?? "",
      startsAt: item.starts_at,
      endsAt: item.ends_at,
      durationMin: item.duration_min,
      lectureId: item.lecture_id,
    });
  }

  async function saveDraft() {
    if (!draft || saving) return;
    const title = draft.title.trim();
    if (!title) {
      setFormError("عنوان التقييم مطلوب.");
      return;
    }
    if (!courseId) {
      setFormError("اختر مقررًا أولًا.");
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      if (draft.examId === null) {
        const result = await createAssessment({
          courseId: Number(courseId),
          title,
          description: draft.description.trim(),
        });
        if (!result.ok) {
          setFormError(result.error);
          return;
        }
        setDraft(null);
        setNotice({ kind: "success", text: "تم إنشاء الواجب." });
        router.push(`${editorBasePath}?exam=${result.id}`);
        return;
      }

      const result = await updateAssessment({
        examId: draft.examId,
        title,
        description: draft.description.trim(),
        startsAt: draft.startsAt,
        endsAt: draft.endsAt,
        durationMin: draft.durationMin,
        lectureId: draft.lectureId,
      });
      if (!result.ok) {
        setFormError(result.error);
        return;
      }
      setDraft(null);
      setNotice({ kind: "success", text: "تم حفظ إعدادات الواجب." });
      await loadAssessments(courseId);
    } finally {
      setSaving(false);
    }
  }

  async function togglePublished(item: AssessmentSummary) {
    if (publishingId !== null) return;
    if (!item.is_published && (item.question_count === 0 || item.total_points !== 30)) {
      setNotice({
        kind: "error",
        text: "أكمل أسئلة الواجب بحيث يكون مجموع النقاط 30 قبل النشر.",
      });
      return;
    }

    setPublishingId(item.id);
    setNotice(null);
    try {
      const result = await setAssessmentPublished(item.id, !item.is_published);
      if (!result.ok) {
        setNotice({ kind: "error", text: result.error });
        return;
      }
      setNotice({
        kind: "success",
        text: item.is_published ? "تم إلغاء نشر الواجب." : "تم نشر الواجب.",
      });
      await loadAssessments(courseId);
    } finally {
      setPublishingId(null);
    }
  }

  async function removeAssessment(item: AssessmentSummary, force = false) {
    if (deletingId !== null) return;
    setDeletingId(item.id);
    setNotice(null);
    try {
      const result = force
        ? await forceDeleteAssessment(item.id)
        : await deleteAssessment(item.id);
      if (!result.ok) {
        setNotice({ kind: "error", text: result.error });
        return;
      }
      setPendingDelete(null);
      setNotice({
        kind: "success",
        text: force ? "تم حذف الواجب مع محاولاته ودرجاته." : "تم حذف الواجب.",
      });
      await loadAssessments(courseId);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-az-ink">تأليف الواجبات</h2>
          <p className="mt-1 text-xs text-az-muted">
            واجبات المسارات الأخرى: 10 واجبات × 30 نقطة = 300 نقطة للمقرر.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadAssessments(courseId)}
            disabled={!courseId || status === "loading"}
          >
            <RefreshCw
              className={cn(
                "h-3.5 w-3.5",
                status === "loading" && "animate-spin",
              )}
              aria-hidden="true"
            />
            تحديث
          </Button>
          <Button
            size="sm"
            onClick={openCreate}
            disabled={!courseId || status === "loading"}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            واجب جديد
          </Button>
        </div>
      </div>

      {courses.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="لا توجد مقررات للمسارات الأخرى"
          description="تُنشأ واجبات المسارات الأخرى من مقررات equiv / external / grad."
        />
      ) : (
        <>
          <Card className="p-4">
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:items-end">
              <Field id="assignment-course" label="المقرر">
                <Select
                  id="assignment-course"
                  value={courseId}
                  onChange={(event) => selectCourse(event.target.value)}
                >
                  {courses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.code} — {course.title}
                    </option>
                  ))}
                </Select>
              </Field>
              <p className="text-[11px] leading-5 text-az-muted">
                {selectedCourse
                  ? `${selectedCourse.code} · ${selectedCourse.title}`
                  : "اختر مقررًا"}
              </p>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-az-ink">الواجبات</span>
                  <span className="text-az-muted">
                    {formatCount(count)} / {formatCount(REQUIRED_ASSIGNMENTS)}
                  </span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-az-subtle">
                  <div
                    className="h-full rounded-full bg-az-gold transition-all"
                    style={{ width: `${countProgress}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-az-ink">النقاط</span>
                  <span className="text-az-muted">
                    {formatCount(totalPoints)} / {formatCount(REQUIRED_POINTS)}
                  </span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-az-subtle">
                  <div
                    className="h-full rounded-full bg-az-ok transition-all"
                    style={{ width: `${pointsProgress}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-az-muted">
              <Pill tone={count >= REQUIRED_ASSIGNMENTS ? "success" : "warning"} size="sm">
                {count >= REQUIRED_ASSIGNMENTS
                  ? "العدد مكتمل"
                  : `ناقص ${formatCount(REQUIRED_ASSIGNMENTS - count)} واجب`}
              </Pill>
              <Pill tone={totalPoints >= REQUIRED_POINTS ? "success" : "warning"} size="sm">
                {totalPoints >= REQUIRED_POINTS
                  ? "النقاط مكتملة"
                  : `ناقص ${formatCount(REQUIRED_POINTS - totalPoints)} نقطة`}
              </Pill>
              <span>{formatCount(readyCount)} واجب جاهز للنشر (30 نقطة).</span>
            </div>
          </Card>

          {notice ? (
            <div
              role={notice.kind === "error" ? "alert" : "status"}
              className={cn(
                "rounded-az-sm border px-3 py-2 text-xs",
                notice.kind === "error"
                  ? "border-az-danger/20 bg-az-danger-bg text-az-danger"
                  : "border-az-ok/20 bg-az-ok-bg text-az-ok",
              )}
            >
              {notice.text}
            </div>
          ) : null}

          {status === "error" ? (
            <EmptyState
              icon={WifiOff}
              title="تعذّر تحميل الواجبات"
              description="أعد المحاولة."
              action={
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void loadAssessments(courseId)}
                >
                  إعادة المحاولة
                </Button>
              }
            />
          ) : status === "loading" || assessments === null ? (
            <div className="grid gap-3 md:grid-cols-2">
              <Skeleton className="h-28 w-full" />
              <Skeleton className="h-28 w-full" />
            </div>
          ) : assessments.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="لا توجد واجبات بعد"
              description="أنشئ أول واجب ثم أضف أسئلته حتى 30 نقطة."
              action={
                <Button size="sm" onClick={openCreate}>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  إنشاء واجب
                </Button>
              }
            />
          ) : (
            <ul className="grid gap-3 md:grid-cols-2">
              {assessments.map((item) => {
                const ready = item.question_count > 0 && item.total_points === 30;
                return (
                  <li key={item.id}>
                    <Card className="flex h-full flex-col p-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-bold text-az-ink">
                            {item.title}
                          </h3>
                          <p className="mt-0.5 text-[11px] text-az-muted">
                            {item.question_count} سؤال · {formatCount(item.total_points)} / 30 نقطة
                          </p>
                        </div>
                        <Pill
                          tone={item.is_published ? "success" : "neutral"}
                          size="sm"
                          dot
                        >
                          {item.is_published ? "منشور" : "مسودة"}
                        </Pill>
                      </div>

                      {item.description ? (
                        <p className="mt-2 line-clamp-2 text-[11px] leading-5 text-az-muted">
                          {item.description}
                        </p>
                      ) : null}

                      {!ready && !item.is_published ? (
                        <p className="mt-2 rounded-az-sm border border-az-warn/20 bg-az-warn-bg px-2 py-1 text-[10px] text-az-warn">
                          أكمل 30 نقطة قبل النشر.
                        </p>
                      ) : null}

                      <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-3">
                        <Link
                          href={`${editorBasePath}?exam=${item.id}`}
                          className={buttonClass({ variant: "primary", size: "sm" })}
                        >
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          تحرير الأسئلة
                        </Link>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => openSettings(item)}
                          aria-label="إعدادات الواجب"
                          title="إعدادات"
                        >
                          <Settings2 className="h-4 w-4" aria-hidden="true" />
                        </Button>
                        <Button
                          size="sm"
                          variant={item.is_published ? "outline" : "gold"}
                          disabled={
                            publishingId !== null ||
                            (!item.is_published && !ready)
                          }
                          onClick={() => void togglePublished(item)}
                        >
                          {publishingId === item.id ? (
                            <Loader2
                              className="h-3.5 w-3.5 animate-spin"
                              aria-hidden="true"
                            />
                          ) : item.is_published ? (
                            <RefreshCw
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          ) : (
                            <CheckCircle2
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          )}
                          {item.is_published ? "إلغاء النشر" : "نشر"}
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label="حذف الواجب"
                          disabled={deletingId !== null}
                          onClick={() => setPendingDelete(item)}
                        >
                          <Trash2
                            className="h-4 w-4 text-az-danger"
                            aria-hidden="true"
                          />
                        </Button>
                      </div>
                    </Card>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      <Modal
        open={draft !== null}
        onClose={() => {
          if (!saving) setDraft(null);
        }}
        title={draft?.examId ? "إعدادات الواجب" : "واجب جديد"}
        description={selectedCourse?.title}
        closeOnBackdrop={!saving}
        closeOnEscape={!saving}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setDraft(null)}
              disabled={saving}
            >
              إلغاء
            </Button>
            <Button
              onClick={() => void saveDraft()}
              disabled={saving}
              aria-busy={saving}
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              )}
              {draft?.examId ? "حفظ" : "إنشاء ومتابعة"}
            </Button>
          </>
        }
      >
        {draft ? (
          <div className="space-y-4">
            {formError ? (
              <p
                role="alert"
                className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs text-az-danger"
              >
                {formError}
              </p>
            ) : null}

            <Field id="assignment-title" label="عنوان الواجب" required>
              <Input
                id="assignment-title"
                value={draft.title}
                onChange={(event) =>
                  setDraft((current) =>
                    current
                      ? { ...current, title: event.target.value }
                      : current,
                  )
                }
                disabled={saving}
                placeholder="مثال: واجب الوحدة الأولى"
              />
            </Field>

            <Field id="assignment-description" label="الوصف">
              <Textarea
                id="assignment-description"
                rows={3}
                value={draft.description}
                onChange={(event) =>
                  setDraft((current) =>
                    current
                      ? { ...current, description: event.target.value }
                      : current,
                  )
                }
                disabled={saving}
              />
            </Field>

            <p className="rounded-az-sm border border-dashed border-az-line bg-az-subtle px-3 py-2 text-[11px] leading-5 text-az-muted">
              درجة الواجب 30 نقطة. بعد الإنشاء أضف الأسئلة من محرر الأسئلة حتى
              يكتمل المجموع.
            </p>
          </div>
        ) : null}
      </Modal>

      <Modal
        open={pendingDelete !== null}
        onClose={() => {
          if (deletingId === null) setPendingDelete(null);
        }}
        title="حذف الواجب"
        description={pendingDelete?.title}
        size="sm"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setPendingDelete(null)}
              disabled={deletingId !== null}
            >
              إلغاء
            </Button>
            <Button
              variant="danger"
              onClick={() =>
                pendingDelete ? void removeAssessment(pendingDelete) : undefined
              }
              disabled={deletingId !== null}
            >
              {deletingId !== null ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              )}
              حذف
            </Button>
            <Button
              variant="danger"
              onClick={() =>
                pendingDelete
                  ? void removeAssessment(pendingDelete, true)
                  : undefined
              }
              disabled={deletingId !== null}
            >
              {deletingId !== null ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              )}
              حذف مع المحاولات والدرجات
            </Button>
          </>
        }
      >
        <p className="text-xs leading-6 text-az-muted">
          سيُحذف الواجب وأسئلته نهائيًا. استخدم «حذف مع المحاولات والدرجات»
          لإزالة محاولات الطلاب ونقاطه أيضًا.
        </p>
      </Modal>
    </div>
  );
}
