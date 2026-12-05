"use client";

import { FileText } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { QuestionEditor } from "@/components/assessments/question-editor";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { AssignmentAuthoringPage } from "./assignment-authoring";

function AssessmentEditorContent({
  portal = "teacher",
}: {
  portal?: "teacher" | "owner";
}) {
  const params = useSearchParams();
  const raw = params.get("exam");
  const isOwner = portal === "owner";
  const editorBasePath = isOwner
    ? "/owner/assignments/editor"
    : "/teacher/assessments";
  const examsHref = isOwner ? "/owner/exams" : "/teacher/exams";
  const assignmentsHref = isOwner ? "/owner/assignments" : "/teacher/assessments";

  if (!raw) {
    return <AssignmentAuthoringPage editorBasePath={editorBasePath} />;
  }

  const examId = Number(raw);
  if (!Number.isInteger(examId) || examId <= 0) {
    return (
      <EmptyState
        icon={FileText}
        title="اختر تقييمًا"
        description="افتح محرر الأسئلة من صفحة الاختبارات أو الواجبات."
        action={
          <Link
            href={examsHref}
            className="text-sm font-semibold text-az-navy underline-offset-4 hover:underline"
          >
            العودة إلى التقييمات
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4 text-xs">
        <Link
          href={examsHref}
          className="font-semibold text-az-navy underline-offset-4 hover:underline"
        >
          ← الاختبارات
        </Link>
        <Link
          href={assignmentsHref}
          className="font-semibold text-az-navy underline-offset-4 hover:underline"
        >
          ← الواجبات
        </Link>
      </div>
      <div>
        <h2 className="text-lg font-bold text-az-ink">تحرير الأسئلة</h2>
        <p className="mt-1 text-xs text-az-muted">
          أضف الأسئلة وعدّلها ورتّبها قبل النشر.
        </p>
      </div>
      <QuestionEditor examId={examId} />
    </div>
  );
}

export function AssessmentEditorPage({
  portal = "teacher",
}: {
  portal?: "teacher" | "owner";
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-3">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-64 w-full" />
        </div>
      }
    >
      <AssessmentEditorContent portal={portal} />
    </Suspense>
  );
}
