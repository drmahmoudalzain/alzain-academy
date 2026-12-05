"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { cn } from "@/lib/cn";
import {
  createAssessment,
  updateAssessment,
} from "@/lib/shared/assessments";
import type {
  TeacherAssessmentCourse,
  TeacherExam,
} from "@/lib/teacher/assessments";

function toLocalInput(value: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (number: number) => String(number).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function toIso(value: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

type ExamFormModalProps = {
  exam: TeacherExam | null;
  courses: TeacherAssessmentCourse[];
  onClose: () => void;
  onSaved: (message: string) => void;
  editorBasePath?: string;
};

export function ExamFormModal({
  exam,
  courses,
  onClose,
  onSaved,
  editorBasePath = "/teacher/assessments",
}: ExamFormModalProps) {
  const router = useRouter();
  const formId = useId();
  const isEditing = exam !== null;
  const available = courses.filter(
    (course) =>
      !course.archived &&
      ["bachelor", "bachelor_m", "bachelor_f"].includes(course.track),
  );

  const [courseId, setCourseId] = useState(
    exam ? String(exam.course_id) : available[0] ? String(available[0].id) : "",
  );
  const [title, setTitle] = useState(exam?.title ?? "");
  const [description, setDescription] = useState(exam?.description ?? "");
  const [startsAt, setStartsAt] = useState(toLocalInput(exam?.starts_at ?? null));
  const [endsAt, setEndsAt] = useState(toLocalInput(exam?.ends_at ?? null));
  const [durationMin, setDurationMin] = useState(
    exam?.duration_min ? String(exam.duration_min) : "",
  );
  const [maxAttempts, setMaxAttempts] = useState(
    String(exam?.max_attempts ?? 1),
  );
  const [passingScore, setPassingScore] = useState(
    exam?.passing_score !== null && exam?.passing_score !== undefined
      ? String(exam.passing_score)
      : "",
  );
  const [showScore, setShowScore] = useState(exam?.show_score ?? true);
  const [showCorrectAnswers, setShowCorrectAnswers] = useState(
    exam?.show_correct_answers ?? true,
  );
  const [shuffleQuestions, setShuffleQuestions] = useState(
    exam?.shuffle_questions ?? false,
  );
  const [shuffleOptions, setShuffleOptions] = useState(
    exam?.shuffle_options ?? false,
  );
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
    const attempts = Number(maxAttempts);
    const duration = durationMin.trim() === "" ? null : Number(durationMin);
    const passing =
      passingScore.trim() === "" ? null : Number(passingScore);
    const startsIso = toIso(startsAt);
    const endsIso = toIso(endsAt);

    setFormError(null);

    if (!isEditing && !courseId) {
      fail("اختر المقرر.");
      return;
    }
    if (!trimmedTitle) {
      fail("عنوان الاختبار مطلوب.");
      return;
    }
    if (!Number.isInteger(attempts) || attempts < 1 || attempts > 20) {
      fail("عدد المحاولات يجب أن يكون بين 1 و20.");
      return;
    }
    if (duration !== null && (!Number.isFinite(duration) || duration <= 0)) {
      fail("المدة يجب أن تكون رقمًا أكبر من صفر.");
      return;
    }
    if (passing !== null && (!Number.isFinite(passing) || passing < 0)) {
      fail("درجة النجاح يجب ألا تكون سالبة.");
      return;
    }
    if (startsAt && !startsIso) {
      fail("وقت البداية غير صالح.");
      return;
    }
    if (endsAt && !endsIso) {
      fail("وقت النهاية غير صالح.");
      return;
    }
    if (startsIso && endsIso && startsIso >= endsIso) {
      fail("وقت البداية يجب أن يسبق وقت النهاية.");
      return;
    }

    setBusy(true);

    try {
      const settings = {
        startsAt: startsIso,
        endsAt: endsIso,
        durationMin: duration,
        maxAttempts: attempts,
        showScore,
        showCorrectAnswers,
        shuffleQuestions,
        shuffleOptions,
        passingScore: passing,
      };

      if (isEditing) {
        const outcome = await updateAssessment({
          examId: exam.id,
          title: trimmedTitle,
          description: description.trim(),
          ...settings,
        });
        if (!outcome.ok) {
          fail(outcome.error);
          return;
        }
        onSaved(`تم حفظ إعدادات «${trimmedTitle}».`);
        return;
      }

      const outcome = await createAssessment({
        courseId: Number(courseId),
        title: trimmedTitle,
        description: description.trim(),
        ...settings,
      });
      if (!outcome.ok) {
        fail(outcome.error);
        return;
      }

      const course = available.find((item) => String(item.id) === courseId);
      onSaved(
        course
          ? `تم إنشاء اختبار «${trimmedTitle}» في «${course.title}».`
          : `تم إنشاء اختبار «${trimmedTitle}».`,
      );
      router.push(`${editorBasePath}?exam=${outcome.id}`);
    } catch {
      fail("تعذّر حفظ الاختبار. حاول مرة أخرى.");
    }
  }

  function toggle(
    checked: boolean,
    setter: (value: boolean) => void,
    label: string,
  ) {
    return (
      <label className="flex items-center gap-2 rounded-az-sm border border-az-line bg-az-surface px-3 py-2 text-xs font-medium text-az-ink">
        <input
          type="checkbox"
          checked={checked}
          onChange={(event) => setter(event.target.checked)}
          disabled={busy}
          className="h-4 w-4 accent-az-gold"
        />
        {label}
      </label>
    );
  }

  return (
    <Modal
      open
      onClose={() => {
        if (!busy) onClose();
      }}
      title={isEditing ? "إعدادات الاختبار" : "إنشاء اختبار"}
      description={
        isEditing
          ? "عدّل المواعيد والمحاولات وإعدادات العرض."
          : "أنشئ اختبارًا ثم أضف أسئلته من المحرر."
      }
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
            {isEditing ? "حفظ الإعدادات" : "إنشاء ومتابعة الأسئلة"}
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
          <Field id="exam-course" label="المقرر" required>
            <Select
              id="exam-course"
              value={courseId}
              onChange={(event) => setCourseId(event.target.value)}
              disabled={isEditing || available.length === 0}
            >
              {available.length === 0 ? (
                <option value="">لا توجد مقررات بكالوريوس</option>
              ) : null}
              {available.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.code} — {course.title}
                </option>
              ))}
            </Select>
          </Field>

          <Field id="exam-attempts" label="عدد المحاولات" required>
            <Input
              id="exam-attempts"
              type="number"
              min={1}
              max={20}
              value={maxAttempts}
              onChange={(event) => setMaxAttempts(event.target.value)}
              disabled={busy}
              required
            />
          </Field>

          <Field
            id="exam-title"
            label="العنوان"
            required
            className="sm:col-span-2"
          >
            <Input
              id="exam-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              disabled={busy}
              maxLength={160}
              required
            />
          </Field>

          <Field
            id="exam-description"
            label="الوصف"
            className="sm:col-span-2"
          >
            <Textarea
              id="exam-description"
              rows={3}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              disabled={busy}
            />
          </Field>

          <Field id="exam-starts" label="وقت البداية">
            <Input
              id="exam-starts"
              type="datetime-local"
              value={startsAt}
              onChange={(event) => setStartsAt(event.target.value)}
              disabled={busy}
            />
          </Field>

          <Field id="exam-ends" label="وقت النهاية">
            <Input
              id="exam-ends"
              type="datetime-local"
              value={endsAt}
              onChange={(event) => setEndsAt(event.target.value)}
              disabled={busy}
            />
          </Field>

          <Field id="exam-duration" label="المدة (دقيقة)">
            <Input
              id="exam-duration"
              type="number"
              min={1}
              value={durationMin}
              onChange={(event) => setDurationMin(event.target.value)}
              disabled={busy}
              placeholder="اتركه فارغًا بلا حد"
            />
          </Field>

          <Field id="exam-passing" label="درجة النجاح">
            <Input
              id="exam-passing"
              type="number"
              min={0}
              step="0.5"
              value={passingScore}
              onChange={(event) => setPassingScore(event.target.value)}
              disabled={busy}
              placeholder="اختياري"
            />
          </Field>
        </div>

        <fieldset>
          <legend className="mb-2 text-xs font-semibold text-az-ink">
            إعدادات العرض
          </legend>
          <div
            className={cn(
              "grid gap-2 sm:grid-cols-2",
              busy && "pointer-events-none opacity-60",
            )}
          >
            {toggle(showScore, setShowScore, "إظهار الدرجة للطالب")}
            {toggle(
              showCorrectAnswers,
              setShowCorrectAnswers,
              "إظهار الإجابات الصحيحة",
            )}
            {toggle(
              shuffleQuestions,
              setShuffleQuestions,
              "خلط ترتيب الأسئلة",
            )}
            {toggle(shuffleOptions, setShuffleOptions, "خلط ترتيب الخيارات")}
          </div>
        </fieldset>
      </form>
    </Modal>
  );
}
