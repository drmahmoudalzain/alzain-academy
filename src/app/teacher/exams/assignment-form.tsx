"use client";

import { Loader2 } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import {
  createAssignment,
  type TeacherAssessmentCourse,
} from "@/lib/teacher/assessments";

type AssignmentFormModalProps = {
  courses: TeacherAssessmentCourse[];
  onClose: () => void;
  onSaved: (message: string) => void;
};

export function AssignmentFormModal({
  courses,
  onClose,
  onSaved,
}: AssignmentFormModalProps) {
  const formId = useId();
  const available = courses.filter((course) => !course.archived);
  const options = available.length > 0 ? available : courses;

  const [courseId, setCourseId] = useState(
    options[0] ? String(options[0].id) : "",
  );
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [maxPoints, setMaxPoints] = useState("10");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  function fail(message: string) {
    setFormError(message);
    setBusy(false);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    const trimmedTitle = title.trim();
    const points = Number(maxPoints);

    setFormError(null);

    if (!courseId) {
      fail("اختر المقرر.");
      return;
    }

    if (!trimmedTitle) {
      fail("عنوان الواجب مطلوب.");
      return;
    }

    if (!Number.isFinite(points) || points <= 0) {
      fail("الدرجة القصوى يجب أن تكون رقمًا أكبر من صفر.");
      return;
    }

    let dueIso: string | undefined;
    if (dueAt) {
      const date = new Date(dueAt);
      if (Number.isNaN(date.getTime())) {
        fail("تاريخ التسليم غير صالح.");
        return;
      }
      dueIso = date.toISOString();
    }

    setBusy(true);

    try {
      const outcome = await createAssignment({
        courseId: Number(courseId),
        title: trimmedTitle,
        description: description.trim() || undefined,
        dueAt: dueIso,
        maxPoints: points,
      });

      if (!outcome.ok) {
        fail(outcome.error);
        return;
      }

      const course = options.find((item) => String(item.id) === courseId);
      onSaved(
        course
          ? `تم إنشاء واجب «${trimmedTitle}» في «${course.title}».`
          : `تم إنشاء واجب «${trimmedTitle}».`,
      );
    } catch {
      fail("تعذّر إنشاء الواجب. حاول مرة أخرى.");
    }
  }

  return (
    <Modal
      open
      onClose={() => {
        if (!busy) onClose();
      }}
      title="إنشاء واجب"
      description="أضف واجبًا لمقرر من مقرراتك؛ الاختبارات تُنشأ من بوابة الإدارة."
      size="lg"
      closeOnBackdrop={!busy}
      closeOnEscape={!busy}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            إلغاء
          </Button>
          <Button
            type="submit"
            form={formId}
            disabled={busy}
            aria-busy={busy}
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : null}
            إنشاء الواجب
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError ? (
          <p
            role="alert"
            className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs leading-5 text-az-danger"
          >
            {formError}
          </p>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="assignment-course" label="المقرر" required>
            <Select
              id="assignment-course"
              value={courseId}
              onChange={(event) => setCourseId(event.target.value)}
              disabled={options.length === 0}
            >
              {options.length === 0 ? (
                <option value="">لا توجد مقررات</option>
              ) : null}
              {options.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.code} — {course.title}
                </option>
              ))}
            </Select>
          </Field>

          <Field id="assignment-points" label="الدرجة القصوى" required>
            <Input
              id="assignment-points"
              type="number"
              min={1}
              max={100}
              value={maxPoints}
              onChange={(event) => setMaxPoints(event.target.value)}
              required
            />
          </Field>

          <Field
            id="assignment-title"
            label="العنوان"
            required
            className="sm:col-span-2"
          >
            <Input
              id="assignment-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={160}
              required
            />
          </Field>

          <Field
            id="assignment-description"
            label="الوصف"
            className="sm:col-span-2"
          >
            <Textarea
              id="assignment-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={3}
            />
          </Field>

          <Field
            id="assignment-due"
            label="تاريخ التسليم"
            className="sm:col-span-2"
          >
            <Input
              id="assignment-due"
              type="datetime-local"
              value={dueAt}
              onChange={(event) => setDueAt(event.target.value)}
            />
          </Field>
        </div>
      </form>
    </Modal>
  );
}
