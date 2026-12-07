"use client";

import { CalendarDays, Loader2, UserPlus } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/input";
import { Pill } from "@/components/ui/pill";
import { cn } from "@/lib/cn";
import type { AcademicSemester, AcademicYear } from "@/lib/owner/academic";
import {
  courseMatchesStudent,
  enrollInSemester,
  fetchEnrollmentWorkspace,
  type EnrollmentCourse,
  type EnrollmentStudent,
} from "@/lib/owner/enrollments";
import { formatCount } from "@/lib/owner/format";

const TRACK_LABELS: Record<string, string> = {
  bachelor_m: "بكالوريوس · ذكور",
  bachelor_f: "بكالوريوس · إناث",
};

const LEVEL_LABELS: Record<number, string> = {
  1: "الأول",
  2: "الثاني",
  3: "الثالث",
  4: "الرابع",
};

export function SemesterEnrollment({
  semesters,
  years,
  onChanged,
}: {
  semesters: AcademicSemester[];
  years: AcademicYear[];
  onChanged: () => void;
}) {
  const [courses, setCourses] = useState<EnrollmentCourse[]>([]);
  const [students, setStudents] = useState<EnrollmentStudent[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [studentId, setStudentId] = useState("");
  const [semesterId, setSemesterId] = useState("");
  const [mode, setMode] = useState<"course" | "track">("course");
  const [courseId, setCourseId] = useState("");
  const [track, setTrack] = useState("bachelor_m");
  const [level, setLevel] = useState("");
  const [enforceScope, setEnforceScope] = useState(true);
  const [includeFamily, setIncludeFamily] = useState(true);
  const [notify, setNotify] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  const openSemesters = useMemo(
    () =>
      semesters.filter(
        (semester) =>
          semester.status === "open" &&
          years.some(
            (year) => year.id === semester.year_id && year.status === "open",
          ),
      ),
    [semesters, years],
  );

  const bachelorStudents = useMemo(
    () =>
      students.filter(
        (student) =>
          student.track === "bachelor_m" || student.track === "bachelor_f",
      ),
    [students],
  );

  const selectedStudent = bachelorStudents.find(
    (student) => String(student.id) === studentId,
  );

  const effectiveSemesterId =
    semesterId || (openSemesters[0] ? String(openSemesters[0].id) : "");

  const activeCourses = useMemo(
    () => courses.filter((course) => !course.archived),
    [courses],
  );

  const courseOptions = useMemo(() => {
    if (!selectedStudent || !enforceScope) return activeCourses;
    return activeCourses.filter((course) =>
      courseMatchesStudent(course, selectedStudent),
    );
  }, [activeCourses, selectedStudent, enforceScope]);

  useEffect(() => {
    let active = true;

    void fetchEnrollmentWorkspace()
      .then((result) => {
        if (!active) return;
        setCourses(result.courses);
        setStudents(result.students);
        setStatus("ready");
      })
      .catch(() => {
        if (!active) return;
        setStatus("error");
      });

    return () => {
      active = false;
    };
  }, []);

  function selectStudent(value: string) {
    setStudentId(value);
    const student = bachelorStudents.find(
      (item) => String(item.id) === value,
    );
    if (student) {
      setTrack(student.track ?? "bachelor_m");
      setLevel(student.level ? String(student.level) : "");
    }
  }

  async function submit() {
    if (busy || !studentId || !effectiveSemesterId) return;
    if (mode === "course" && !courseId) {
      setNotice({ kind: "error", text: "اختر المقرر أولًا." });
      return;
    }

    setBusy(true);
    setNotice(null);
    try {
      const outcome = await enrollInSemester({
        semesterId: Number(effectiveSemesterId),
        studentId: Number(studentId),
        courseId: mode === "course" ? Number(courseId) : null,
        track: mode === "track" ? track : null,
        level: mode === "track" && level ? Number(level) : null,
        enforceScope,
        includeFamily,
        notify,
      });

      if (!outcome.ok) {
        setNotice({ kind: "error", text: outcome.error });
        return;
      }

      setNotice({
        kind: "success",
        text: `تم التسجيل في ${formatCount(outcome.added)} مقررًا.`,
      });
      onChanged();
    } finally {
      setBusy(false);
    }
  }

  if (openSemesters.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>تسجيل الفصل الدراسي</CardTitle>
        </CardHeader>
        <CardContent>
          <EmptyState
            icon={CalendarDays}
            title="لا يوجد فصل مفتوح"
            description="افتح عامًا دراسيًا وفصلًا أولًا لتسجيل طلاب البكالوريوس."
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>تسجيل الفصل الدراسي</CardTitle>
          <p className="mt-1 text-[11px] text-az-muted">
            لطلاب البكالوريوس فقط. اختر مقررًا محددًا أو كل مقررات المسار
            والمستوى، مع خيارات اختيارية.
          </p>
        </div>
        <Pill tone="success" size="sm" dot>
          {formatCount(openSemesters.length)} فصل مفتوح
        </Pill>
      </CardHeader>
      <CardContent>
        {status === "loading" ? (
          <p className="text-xs text-az-muted">جارٍ تحميل البيانات…</p>
        ) : status === "error" ? (
          <EmptyState
            icon={CalendarDays}
            title="تعذّر تحميل بيانات التسجيل"
            description="أعد تحميل الصفحة للمحاولة."
          />
        ) : (
          <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field id="semester-student" label="الطالب" required>
                  <Select
                    id="semester-student"
                    value={studentId}
                    onChange={(event) => selectStudent(event.target.value)}
                    disabled={busy}
                  >
                    <option value="">— اختر الطالب —</option>
                    {bachelorStudents.map((student) => (
                      <option key={student.id} value={student.id}>
                        {student.name} — {student.platform_id ?? "—"} —{" "}
                        {TRACK_LABELS[student.track ?? ""] ?? student.track}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field id="semester-open" label="الفصل" required>
                  <Select
                    id="semester-open"
                    value={effectiveSemesterId}
                    onChange={(event) => setSemesterId(event.target.value)}
                    disabled={busy}
                  >
                    {openSemesters.map((semester) => (
                      <option key={semester.id} value={semester.id}>
                        الفصل {semester.term_no} —{" "}
                        {years.find((year) => year.id === semester.year_id)
                          ?.label ?? `عام ${semester.year_id}`}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setMode("course")}
                  aria-pressed={mode === "course"}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-xs font-semibold",
                    mode === "course"
                      ? "border-az-gold bg-az-gold/10 text-az-ink"
                      : "border-az-line bg-az-surface text-az-muted",
                  )}
                >
                  مقرر محدد
                </button>
                <button
                  type="button"
                  onClick={() => setMode("track")}
                  aria-pressed={mode === "track"}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-xs font-semibold",
                    mode === "track"
                      ? "border-az-gold bg-az-gold/10 text-az-ink"
                      : "border-az-line bg-az-surface text-az-muted",
                  )}
                >
                  كل مقررات المسار
                </button>
              </div>

              {mode === "course" ? (
                <Field id="semester-course" label="المقرر" required>
                  <Select
                    id="semester-course"
                    value={courseId}
                    onChange={(event) => setCourseId(event.target.value)}
                    disabled={busy}
                  >
                    <option value="">— اختر المقرر —</option>
                    {courseOptions.map((course) => (
                      <option key={course.id} value={course.id}>
                        {course.code} — {course.title}
                      </option>
                    ))}
                  </Select>
                </Field>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field id="semester-track" label="المسار" required>
                    <Select
                      id="semester-track"
                      value={track}
                      onChange={(event) => setTrack(event.target.value)}
                      disabled={busy}
                    >
                      {Object.entries(TRACK_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field id="semester-level" label="المستوى">
                    <Select
                      id="semester-level"
                      value={level}
                      onChange={(event) => setLevel(event.target.value)}
                      disabled={busy}
                    >
                      <option value="">— المستوى —</option>
                      {Object.entries(LEVEL_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </Select>
                  </Field>
                </div>
              )}

              <p className="rounded-az-sm border border-dashed border-az-line bg-az-subtle px-3 py-2 text-[10px] leading-5 text-az-muted">
                التسجيل بالمسار يستخدم مستوى الطالب الحالي إن لم تحدد مستوى.
                المقررات الأصلية تُسجّل معها فروع الجنس عند تفعيل الخيار.
              </p>
            </div>

            <div className="space-y-3">
              <Option
                label="تطبيق قيود المستوى والمسار"
                checked={enforceScope}
                onChange={setEnforceScope}
                disabled={mode === "track"}
              />
              <Option
                label="تسجيل الأصل والفرع المناسب"
                checked={includeFamily}
                onChange={setIncludeFamily}
                disabled={mode === "track"}
              />
              <Option
                label="إرسال إشعار للطالب"
                checked={notify}
                onChange={setNotify}
              />

              {notice ? (
                <div
                  role={notice.kind === "error" ? "alert" : "status"}
                  className={cn(
                    "rounded-az-sm border px-3 py-2 text-[11px] leading-5",
                    notice.kind === "error"
                      ? "border-az-danger/20 bg-az-danger-bg text-az-danger"
                      : "border-az-ok/20 bg-az-ok-bg text-az-ok",
                  )}
                >
                  {notice.text}
                </div>
              ) : null}

              <Button
                fullWidth
                onClick={() => void submit()}
                disabled={busy || !studentId || !effectiveSemesterId}
                aria-busy={busy}
              >
                {busy ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                )}
                تسجيل في الفصل
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function Option({
  label,
  checked,
  onChange,
  disabled = false,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label className="flex items-center gap-2 text-xs text-az-ink">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        disabled={disabled}
        className="h-3.5 w-3.5 accent-az-gold disabled:opacity-50"
      />
      {label}
    </label>
  );
}
