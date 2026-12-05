"use client";

import { Loader2 } from "lucide-react";
import { useEffect, useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { cn } from "@/lib/cn";
import {
  fetchCourseTeachers,
  type CourseTeacher,
  type OwnerCourse,
} from "@/lib/owner/courses";
import { getSupabaseClient } from "@/lib/supabase";

type CreateMode = "new" | "branch" | "family";

type CourseFormModalProps = {
  course: OwnerCourse | null;
  courses: OwnerCourse[];
  onClose: () => void;
  onSaved: (message: string) => void;
};

const TRACKS = [
  { value: "bachelor_m", label: "بكالوريوس · ذكور" },
  { value: "bachelor_f", label: "بكالوريوس · إناث" },
  { value: "bachelor", label: "بكالوريوس · مشترك" },
  { value: "equiv", label: "معادل" },
  { value: "external", label: "خارجي" },
  { value: "grad", label: "دراسات عليا" },
];

const LEVELS = [
  { value: "1", label: "الأول" },
  { value: "2", label: "الثاني" },
  { value: "3", label: "الثالث" },
  { value: "4", label: "الرابع" },
];

const GENERATED_TRACKS = ["bachelor", "bachelor_m", "bachelor_f"];

export function CourseFormModal({
  course,
  courses,
  onClose,
  onSaved,
}: CourseFormModalProps) {
  const formId = useId();
  const isEdit = Boolean(course);

  const [mode, setMode] = useState<CreateMode>("new");
  const [title, setTitle] = useState(course?.title ?? "");
  const [code, setCode] = useState(course?.code ?? "");
  const [track, setTrack] = useState(course?.track ?? "bachelor_m");
  const [level, setLevel] = useState(course?.level ? String(course.level) : "");
  const [parentId, setParentId] = useState("");
  const [branchTrack, setBranchTrack] = useState("bachelor_m");
  const [description, setDescription] = useState(course?.description ?? "");
  const [color, setColor] = useState(course?.color ?? "#123A63");
  const [teacherId, setTeacherId] = useState(
    course?.teacher_id ? String(course.teacher_id) : "",
  );
  const [attendanceWeight, setAttendanceWeight] = useState(
    String(course?.attendance_weight ?? 10),
  );
  const [examsWeight, setExamsWeight] = useState(
    String(course?.exams_weight ?? 60),
  );
  const [assignmentsWeight, setAssignmentsWeight] = useState(
    String(course?.assignments_weight ?? 30),
  );
  const [teachers, setTeachers] = useState<CourseTeacher[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    void fetchCourseTeachers()
      .then((data) => {
        if (!active) return;
        setTeachers(data);
        setTeacherId(
          (current) => current || (data[0] ? String(data[0].id) : ""),
        );
      })
      .catch(() => {
        if (!active) return;
        setTeachers([]);
      });

    return () => {
      active = false;
    };
  }, []);

  const isBranch = !isEdit && mode === "branch";
  const isFamily = !isEdit && mode === "family";
  const showTrack = !isBranch && !isFamily;
  const showLevel = !isBranch;
  const generatedCode =
    !isEdit && !isFamily && GENERATED_TRACKS.includes(track);
  const levelRequired = isFamily || (!isEdit && generatedCode);

  const parents = courses.filter(
    (item) =>
      !item.parent_course_id && /^LAW[1-4]\d{2}$/.test(item.code ?? ""),
  );

  const weightSum =
    Number(attendanceWeight || 0) +
    Number(examsWeight || 0) +
    Number(assignmentsWeight || 0);

  function fail(message: string) {
    setFormError(message);
    setBusy(false);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    const trimmedTitle = title.trim();
    const trimmedCode = code.trim();
    setFormError(null);

    if (!trimmedTitle) {
      fail("عنوان المقرر مطلوب.");
      return;
    }

    if (isBranch && !parentId) {
      fail("اختر المقرر الأصل.");
      return;
    }

    if (!isBranch && !isFamily && !generatedCode && !trimmedCode) {
      fail("رمز المقرر مطلوب.");
      return;
    }

    if (showLevel && levelRequired && !level) {
      fail("المستوى مطلوب لهذا النوع.");
      return;
    }

    if (!teacherId) {
      fail("اختر الأستاذ المسؤول.");
      return;
    }

    if (weightSum !== 100) {
      fail("مجموع الأوزان يجب أن يساوي 100.");
      return;
    }

    setBusy(true);

    try {
      const supabase = getSupabaseClient();
      const weights = {
        p_attendance_weight: Number(attendanceWeight),
        p_exams_weight: Number(examsWeight),
        p_assignments_weight: Number(assignmentsWeight),
      };
      const common = {
        p_title: trimmedTitle,
        p_description: description.trim(),
        p_color: color,
        p_teacher_id: Number(teacherId),
        ...weights,
      };

      const response = course
        ? await supabase.rpc("management_update_course", {
            p_course_id: course.id,
            ...common,
            p_code: trimmedCode,
            p_track: track,
            p_level: level ? Number(level) : undefined,
          })
        : isFamily
          ? await supabase.rpc("management_create_course_family", {
              ...common,
              p_level: Number(level),
            })
          : isBranch
            ? await supabase.rpc("management_create_course", {
                ...common,
                p_code: "",
                p_parent_course_id: Number(parentId),
                p_branch_track: branchTrack,
              })
            : await supabase.rpc("management_create_course", {
                ...common,
                p_code: generatedCode ? "" : trimmedCode,
                p_track: track,
                p_level: level ? Number(level) : undefined,
              });

      if (response.error) {
        fail("تعذّر حفظ المقرر. حاول مرة أخرى.");
        return;
      }

      const result = response.data as {
        ok?: boolean;
        error?: string;
        data?: {
          code?: string;
          parent_code?: string;
        };
      } | null;

      if (result?.ok !== true) {
        fail(String(result?.error || "تعذّر حفظ المقرر."));
        return;
      }

      let message = "تم حفظ المقرر.";
      const savedCode = result.data?.code ? ` برمز ${result.data.code}` : "";

      if (course) {
        message = `تم حفظ تعديلات «${trimmedTitle}».`;
      } else if (isFamily) {
        message = result.data?.parent_code
          ? `تم إنشاء عائلة «${trimmedTitle}» برمز ${result.data.parent_code} وفرعيها.`
          : `تم إنشاء عائلة «${trimmedTitle}» بثلاثة مقررات.`;
      } else if (isBranch) {
        message = `تم إنشاء فرع «${trimmedTitle}»${savedCode}.`;
      } else {
        message = `تم إنشاء «${trimmedTitle}»${savedCode}.`;
      }

      onSaved(message);
    } catch {
      fail("تعذّر حفظ المقرر. حاول مرة أخرى.");
    }
  }

  return (
    <Modal
      open
      onClose={() => {
        if (!busy) onClose();
      }}
      title={isEdit ? "تعديل المقرر" : "إنشاء مقرر"}
      description={
        isEdit
          ? `تعديل بيانات «${course?.title}».`
          : "اختر نوع الإنشاء ثم أدخل بيانات المقرر."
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
            {isEdit ? "حفظ التعديلات" : "إنشاء"}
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
          {!isEdit ? (
            <Field
              id="course-form-mode"
              label="نوع الإنشاء"
              className="sm:col-span-2"
            >
              <Select
                id="course-form-mode"
                value={mode}
                onChange={(event) => setMode(event.target.value as CreateMode)}
              >
                <option value="new">مقرر جديد</option>
                <option value="branch">فرع لمقرر أصل</option>
                <option value="family">أصل وفرعاه (ذكور + إناث)</option>
              </Select>
            </Field>
          ) : null}

          {isBranch ? (
            <>
              <Field id="course-form-parent" label="المقرر الأصل" required>
                <Select
                  id="course-form-parent"
                  value={parentId}
                  onChange={(event) => setParentId(event.target.value)}
                >
                  <option value="">— اختر المقرر الأصل —</option>
                  {parents.map((parent) => (
                    <option key={parent.id} value={parent.id}>
                      {parent.code} — {parent.title}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field id="course-form-branch" label="الفرع" required>
                <Select
                  id="course-form-branch"
                  value={branchTrack}
                  onChange={(event) => setBranchTrack(event.target.value)}
                >
                  <option value="bachelor_m">ذكور (-M)</option>
                  <option value="bachelor_f">إناث (-F)</option>
                </Select>
              </Field>
            </>
          ) : null}

          <Field
            id="course-form-title"
            label="العنوان"
            required
            className="sm:col-span-2"
          >
            <Input
              id="course-form-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={160}
              required
            />
          </Field>

          {showTrack ? (
            <>
              <Field
                id="course-form-code"
                label="الرمز"
                required={!generatedCode}
                hint={
                  generatedCode
                    ? "يُولَّد تلقائيًا لأن المسار بكالوريوس."
                    : undefined
                }
              >
                <Input
                  id="course-form-code"
                  dir="ltr"
                  value={generatedCode ? "" : code}
                  onChange={(event) => setCode(event.target.value)}
                  disabled={generatedCode}
                  placeholder={generatedCode ? "تلقائي" : "LAW101"}
                  aria-describedby={
                    generatedCode ? "course-form-code-hint" : undefined
                  }
                  maxLength={12}
                  required={!generatedCode}
                />
              </Field>

              <Field id="course-form-track" label="المسار" required>
                <Select
                  id="course-form-track"
                  value={track}
                  onChange={(event) => setTrack(event.target.value)}
                >
                  {TRACKS.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </Select>
              </Field>
            </>
          ) : null}

          {showLevel ? (
            <Field
              id="course-form-level"
              label="المستوى"
              required={levelRequired}
              hint={isBranch ? "يُورَّث من المقرر الأصل." : undefined}
            >
              <Select
                id="course-form-level"
                value={level}
                onChange={(event) => setLevel(event.target.value)}
              >
                <option value="">—</option>
                {LEVELS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </Select>
            </Field>
          ) : null}

          <Field id="course-form-teacher" label="الأستاذ المسؤول" required>
            <Select
              id="course-form-teacher"
              value={teacherId}
              onChange={(event) => setTeacherId(event.target.value)}
              disabled={teachers === null || teachers.length === 0}
            >
              {teachers === null ? (
                <option value="">جارٍ تحميل الأساتذة…</option>
              ) : teachers.length === 0 ? (
                <option value="">لا يوجد أستاذ نشط</option>
              ) : null}
              {teachers?.map((teacher) => (
                <option key={teacher.id} value={teacher.id}>
                  {teacher.name}
                </option>
              ))}
            </Select>
          </Field>

          <Field id="course-form-color" label="اللون">
            <Input
              id="course-form-color"
              type="color"
              value={color}
              onChange={(event) => setColor(event.target.value)}
              className="h-10 cursor-pointer p-1"
            />
          </Field>

          <Field
            id="course-form-description"
            label="الوصف"
            className="sm:col-span-2"
          >
            <Textarea
              id="course-form-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={3}
            />
          </Field>

          <fieldset className="sm:col-span-2 rounded-az-md border border-az-line p-3">
            <legend className="px-1 text-xs font-semibold text-az-ink">
              الأوزان (المجموع 100)
            </legend>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field id="course-form-aw" label="الحضور">
                <Input
                  id="course-form-aw"
                  type="number"
                  min={0}
                  max={100}
                  value={attendanceWeight}
                  onChange={(event) =>
                    setAttendanceWeight(event.target.value)
                  }
                />
              </Field>
              <Field id="course-form-ew" label="الاختبارات">
                <Input
                  id="course-form-ew"
                  type="number"
                  min={0}
                  max={100}
                  value={examsWeight}
                  onChange={(event) => setExamsWeight(event.target.value)}
                />
              </Field>
              <Field id="course-form-asw" label="الواجبات">
                <Input
                  id="course-form-asw"
                  type="number"
                  min={0}
                  max={100}
                  value={assignmentsWeight}
                  onChange={(event) =>
                    setAssignmentsWeight(event.target.value)
                  }
                />
              </Field>
            </div>
            <p
              className={cn(
                "mt-2 text-[11px]",
                weightSum === 100 ? "text-az-muted" : "text-az-danger",
              )}
            >
              المجموع الحالي: {weightSum}
            </p>
          </fieldset>
        </div>
      </form>
    </Modal>
  );
}
