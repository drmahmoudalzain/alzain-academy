"use client";

import {
  CheckCircle2,
  ClipboardList,
  FileText,
  Loader2,
  Lock,
  Plus,
  RefreshCw,
  Settings2,
  Trash2,
  WifiOff,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Select } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Pill } from "@/components/ui/pill";
import {
  ResponsiveTable,
  type TableColumn,
} from "@/components/ui/responsive-table";
import { SearchInput } from "@/components/ui/search-input";
import { SkeletonStatCard, SkeletonTable } from "@/components/ui/skeleton";
import { StatCard, StatGrid } from "@/components/ui/stat-card";
import { isBachelorTrack } from "@/lib/auth/track";
import { formatAbsoluteTime, formatCount } from "@/lib/owner/format";
import {
  deleteAssessment,
  forceDeleteAssessment,
  setAssessmentPublished,
} from "@/lib/shared/assessments";
import type {
  TeacherAssignment,
  TeacherExam,
} from "@/lib/teacher/assessments";
import { useTeacherAssessments } from "@/lib/teacher/use-teacher-assessments";
import { AssignmentFormModal } from "./assignment-form";
import { ExamFormModal } from "./exam-form";

const KIND_LABELS: Record<string, string> = {
  exam: "اختبار",
  assignment: "واجب",
  quiz: "اختبار قصير",
};

function kindLabel(kind: string): string {
  return KIND_LABELS[kind] ?? kind;
}

const ASSIGNMENT_COLUMNS: TableColumn<TeacherAssignment>[] = [
  {
    header: "الواجب",
    primary: true,
    cell: (assignment) => (
      <span className="block">
        <span className="block font-semibold">
          {assignment.title || "—"}
        </span>
        <span className="mt-0.5 block text-[11px] font-medium text-az-muted">
          الدرجة القصوى: {formatCount(assignment.max_points)}
        </span>
      </span>
    ),
  },
  {
    header: "المقرر",
    cell: (assignment) =>
      assignment.course_title ? (
        <span>
          <span className="block">{assignment.course_title}</span>
          <span
            lang="en"
            dir="ltr"
            className="mt-0.5 block text-[11px] text-az-muted"
          >
            {assignment.course_code || "—"}
          </span>
        </span>
      ) : (
        "—"
      ),
  },
  {
    header: "تاريخ التسليم",
    cell: (assignment) =>
      assignment.due_at ? formatAbsoluteTime(assignment.due_at) : "—",
  },
  {
    header: "التسليمات",
    cell: (assignment) =>
      assignment.pending === null || assignment.submissions_total === null ? (
        <span className="text-az-muted">—</span>
      ) : (
        <span>
          {formatCount(assignment.pending)}
          <span className="text-[11px] text-az-muted">
            {" "}
            / {formatCount(assignment.submissions_total)}
          </span>
        </span>
      ),
  },
];

function examColumns(editorBasePath: string): TableColumn<TeacherExam>[] {
  return [
  {
    header: "الاختبار",
    primary: true,
    cell: (exam) => (
      <span className="block">
        <span className="block font-semibold">{exam.title || "—"}</span>
        <span className="mt-0.5 block text-[11px] font-medium text-az-muted">
          {kindLabel(exam.exam_kind)}
        </span>
      </span>
    ),
  },
  {
    header: "المقرر",
    cell: (exam) =>
      exam.course_title ? (
        <span>
          <span className="block">{exam.course_title}</span>
          <span
            lang="en"
            dir="ltr"
            className="mt-0.5 block text-[11px] text-az-muted"
          >
            {exam.course_code || "—"}
          </span>
        </span>
      ) : (
        "—"
      ),
  },
  {
    header: "البداية",
    hideOnCard: true,
    cell: (exam) => (exam.starts_at ? formatAbsoluteTime(exam.starts_at) : "—"),
  },
  {
    header: "النهاية",
    hideOnCard: true,
    cell: (exam) => (exam.ends_at ? formatAbsoluteTime(exam.ends_at) : "—"),
  },
  {
    header: "المدة",
    hideOnCard: true,
    cell: (exam) =>
      exam.duration_min ? `${formatCount(exam.duration_min)} د` : "—",
  },
  {
    header: "المحاولات",
    hideOnCard: true,
    cell: (exam) => formatCount(exam.max_attempts),
  },
  {
    header: "الحالة",
    cell: (exam) => (
      <Pill
        tone={exam.is_published ? "success" : "neutral"}
        size="sm"
        dot
      >
        {exam.is_published ? "منشور" : "مسودة"}
      </Pill>
    ),
  },
  {
    header: "الأسئلة",
    cell: (exam) => (
      <Link
        href={`${editorBasePath}?exam=${exam.id}`}
        className="text-xs font-semibold text-az-navy underline-offset-4 hover:underline"
      >
        {formatCount(exam.question_count)} سؤال · تحرير
      </Link>
    ),
  },
  ];
}

export function TeacherAssessmentsPage({
  editorBasePath = "/teacher/assessments",
  ownerView = false,
}: {
  editorBasePath?: string;
  ownerView?: boolean;
} = {}) {
  const { status, courses, assignments, exams, refresh } =
    useTeacherAssessments();
  const [formOpen, setFormOpen] = useState(false);
  const [examForm, setExamForm] = useState<{
    exam: TeacherExam | null;
  } | null>(null);
  const [publishingId, setPublishingId] = useState<number | null>(null);
  const [pendingDelete, setPendingDelete] = useState<TeacherExam | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [examQuery, setExamQuery] = useState("");
  const [examStatus, setExamStatus] = useState("all");
  const [examCourse, setExamCourse] = useState("all");
  const [assignmentQuery, setAssignmentQuery] = useState("");
  const [assignmentCourse, setAssignmentCourse] = useState("all");
  const [notice, setNotice] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  const loading = status === "loading";
  const bachelorCourses = courses.filter(
    (course) => isBachelorTrack(course.track) && !course.archived,
  );
  const bachelorExams = exams.filter((exam) => exam.audience === "bachelor");
  const visibleExams = bachelorExams.filter((exam) => {
    if (examCourse !== "all" && String(exam.course_id) !== examCourse) {
      return false;
    }
    if (examStatus === "published" && !exam.is_published) return false;
    if (examStatus === "draft" && exam.is_published) return false;
    const search = examQuery.trim().toLowerCase();
    if (!search) return true;
    return `${exam.title} ${exam.course_title ?? ""} ${exam.course_code ?? ""}`
      .toLowerCase()
      .includes(search);
  });
  const visibleAssignments = assignments.filter((assignment) => {
    if (
      assignmentCourse !== "all" &&
      String(assignment.course_id) !== assignmentCourse
    ) {
      return false;
    }
    const search = assignmentQuery.trim().toLowerCase();
    if (!search) return true;
    return `${assignment.title} ${assignment.course_title ?? ""} ${
      assignment.course_code ?? ""
    }`
      .toLowerCase()
      .includes(search);
  });
  const published = bachelorExams.filter((exam) => exam.is_published).length;
  const pendingTotal = assignments.every(
    (assignment) => assignment.pending !== null,
  )
    ? assignments.reduce(
        (sum, assignment) => sum + (assignment.pending ?? 0),
        0,
      )
    : null;

  function handleSaved(message: string) {
    setFormOpen(false);
    setNotice({ kind: "success", text: message });
    void refresh();
  }

  function handleExamSaved(message: string) {
    setExamForm(null);
    setNotice({ kind: "success", text: message });
    void refresh();
  }

  async function togglePublished(exam: TeacherExam) {
    if (publishingId !== null) return;
    setPublishingId(exam.id);
    setNotice(null);
    try {
      const outcome = await setAssessmentPublished(
        exam.id,
        !exam.is_published,
      );
      if (!outcome.ok) {
        setNotice({ kind: "error", text: outcome.error });
        return;
      }
      setNotice({
        kind: "success",
        text: exam.is_published
          ? `تم إغلاق «${exam.title}».`
          : `تم نشر «${exam.title}».`,
      });
      await refresh();
    } finally {
      setPublishingId(null);
    }
  }

  async function removeExam(exam: TeacherExam, force = false) {
    if (deletingId !== null) return;
    setDeletingId(exam.id);
    setNotice(null);
    try {
      const outcome = force
        ? await forceDeleteAssessment(exam.id)
        : await deleteAssessment(exam.id);
      if (!outcome.ok) {
        setNotice({ kind: "error", text: outcome.error });
        return;
      }
      setPendingDelete(null);
      setNotice({
        kind: "success",
        text: force
          ? `تم حذف «${exam.title}» مع محاولاته ودرجاته نهائيًا.`
          : `تم حذف «${exam.title}» نهائيًا.`,
      });
      await refresh();
    } finally {
      setDeletingId(null);
    }
  }

  const columns: TableColumn<TeacherExam>[] = [
    ...examColumns(editorBasePath),
    {
      header: "إجراءات",
      cell: (exam) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            size="icon"
            variant="ghost"
            onClick={() => setExamForm({ exam })}
            aria-label={`إعدادات اختبار ${exam.title}`}
            title="إعدادات الاختبار"
          >
            <Settings2 className="h-4 w-4" aria-hidden="true" />
          </Button>
          <Button
            size="sm"
            variant={exam.is_published ? "outline" : "gold"}
            disabled={publishingId !== null}
            onClick={() => void togglePublished(exam)}
          >
            {publishingId === exam.id ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : exam.is_published ? (
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {exam.is_published ? "إغلاق" : "نشر"}
          </Button>
          <Button
            size="icon"
            variant="ghost"
            aria-label={`حذف اختبار ${exam.title}`}
            disabled={deletingId !== null}
            onClick={() => setPendingDelete(exam)}
          >
            <Trash2 className="h-4 w-4 text-az-danger" aria-hidden="true" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-az-ink">
            {ownerView ? "الاختبارات" : "اختباراتي"}
          </h2>
          <p className="mt-1 text-xs text-az-muted">
            {ownerView
              ? "أنشئ اختبارات المقررات وأدر إعداداتها وأسئلتها."
              : "أنشئ اختبارات البكالوريوس، اضبط مواعيدها ومحاولاتها، وحرّر أسئلتها."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
          <Button
            variant="gold"
            onClick={() => setExamForm({ exam: null })}
            disabled={bachelorCourses.length === 0}
            title={
              bachelorCourses.length === 0
                ? "لا توجد مقررات بكالوريوس متاحة."
                : undefined
            }
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            إنشاء اختبار
          </Button>
          <Button
            variant="outline"
            onClick={() => setFormOpen(true)}
            disabled={courses.length === 0}
            title={
              courses.length === 0 ? "لا توجد مقررات متاحة." : undefined
            }
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            إنشاء واجب نصي
          </Button>
        </div>
      </div>

      {status === "error" ? (
        <EmptyState
          icon={WifiOff}
          title="تعذّر تحميل الاختبارات والواجبات"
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
          <section aria-label="ملخص الاختبارات والواجبات">
            {loading ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {Array.from({ length: 4 }).map((_, index) => (
                  <SkeletonStatCard key={index} />
                ))}
              </div>
            ) : (
              <StatGrid>
                <StatCard
                  label="الواجبات"
                  value={formatCount(assignments.length)}
                  icon={ClipboardList}
                  tone="navy"
                />
                <StatCard
                  label="الاختبارات"
                  value={formatCount(bachelorExams.length)}
                  icon={FileText}
                  tone="gold"
                />
                <StatCard
                  label="اختبارات منشورة"
                  value={formatCount(published)}
                  icon={CheckCircle2}
                  tone="success"
                />
                <StatCard
                  label="بانتظار التصحيح"
                  value={formatCount(pendingTotal)}
                  icon={FileText}
                  tone="warning"
                />
              </StatGrid>
            )}
          </section>

          {notice ? (
            <div
              role={notice.kind === "error" ? "alert" : "status"}
              className={
                notice.kind === "error"
                  ? "rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs leading-5 text-az-danger"
                  : "rounded-az-sm border border-az-ok/20 bg-az-ok-bg px-3 py-2 text-xs leading-5 text-az-ok"
              }
            >
              {notice.text}
            </div>
          ) : null}

          <Card>
            <CardHeader>
              <div>
                <CardTitle>الواجبات</CardTitle>
                <p className="mt-1 text-[11px] text-az-muted">
                  الواجبات المسندة لمقرراتك وتسليماتها.
                </p>
              </div>
              {!loading ? (
                <Pill tone="neutral" size="sm">
                  {formatCount(visibleAssignments.length)}
                </Pill>
              ) : null}
            </CardHeader>
            <CardContent>
              <div className="mb-3 grid gap-2 sm:grid-cols-2">
                <SearchInput
                  label="بحث في الواجبات"
                  value={assignmentQuery}
                  onChange={(event) => setAssignmentQuery(event.target.value)}
                  placeholder="عنوان الواجب أو المقرر…"
                />
                <Select
                  aria-label="تصفية الواجبات حسب المقرر"
                  value={assignmentCourse}
                  onChange={(event) => setAssignmentCourse(event.target.value)}
                >
                  <option value="all">كل المقررات</option>
                  {courses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.code} — {course.title}
                    </option>
                  ))}
                </Select>
              </div>
              {loading ? (
                <SkeletonTable rows={4} />
              ) : (
                <ResponsiveTable
                  columns={ASSIGNMENT_COLUMNS}
                  rows={visibleAssignments}
                  getRowKey={(assignment) => String(assignment.id)}
                  caption="واجبات المقررات"
                  emptyState="لا توجد واجبات مطابقة."
                />
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>الاختبارات</CardTitle>
                <p className="mt-1 text-[11px] text-az-muted">
                  اختبارات البكالوريوس فقط. تظهر الاختبارات المنشورة للطلاب.
                </p>
              </div>
              <Pill tone="gold" size="sm">
                {formatCount(bachelorExams.length)}
              </Pill>
            </CardHeader>
            <CardContent>
              <div className="mb-3 grid gap-2 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)]">
                <SearchInput
                  label="بحث في الاختبارات"
                  value={examQuery}
                  onChange={(event) => setExamQuery(event.target.value)}
                  placeholder="عنوان الاختبار أو المقرر…"
                />
                <Select
                  aria-label="تصفية حسب المقرر"
                  value={examCourse}
                  onChange={(event) => setExamCourse(event.target.value)}
                >
                  <option value="all">كل المقررات</option>
                  {bachelorCourses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.code} — {course.title}
                    </option>
                  ))}
                </Select>
                <Select
                  aria-label="تصفية حسب حالة الاختبار"
                  value={examStatus}
                  onChange={(event) => setExamStatus(event.target.value)}
                >
                  <option value="all">كل الحالات</option>
                  <option value="published">المنشورة</option>
                  <option value="draft">المسودات</option>
                </Select>
              </div>
              {loading ? (
                <SkeletonTable rows={4} />
              ) : (
                <ResponsiveTable
                  columns={columns}
                  rows={visibleExams}
                  getRowKey={(exam) => String(exam.id)}
                  caption="اختبارات المقررات"
                  emptyState="لا توجد اختبارات مطابقة."
                />
              )}
            </CardContent>
          </Card>
        </>
      )}

      {formOpen ? (
        <AssignmentFormModal
          courses={courses}
          onClose={() => setFormOpen(false)}
          onSaved={handleSaved}
        />
      ) : null}

      {examForm ? (
        <ExamFormModal
          exam={examForm.exam}
          courses={courses}
          editorBasePath={editorBasePath}
          onClose={() => setExamForm(null)}
          onSaved={handleExamSaved}
        />
      ) : null}

      <Modal
        open={pendingDelete !== null}
        onClose={() => {
          if (deletingId === null) setPendingDelete(null);
        }}
        title="حذف الاختبار نهائيًا"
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
                pendingDelete ? void removeExam(pendingDelete) : undefined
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
                  ? void removeExam(pendingDelete, true)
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
          لا يمكن حذف اختبار له محاولات بالحذف العادي. استخدم «حذف مع المحاولات
          والدرجات» لإزالة الاختبار وكل محاولاته ونقاطه نهائيًا.
        </p>
      </Modal>
    </div>
  );
}
