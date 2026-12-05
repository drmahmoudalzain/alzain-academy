import { getSupabaseClient } from "@/lib/supabase";

export type StudentGradeCourse = {
  id: number;
  title: string;
  code: string;
  color: string | null;
  exam_pct: number;
  assignment_pct: number;
  attendance_pct: number;
  final_pct: number;
  points_earned: number;
  points_total: number;
  status: "complete" | "incomplete" | null;
  letter: string;
  lectures_count: number;
  exams_count: number;
  assignments_count: number;
};

export type StudentGradesData = {
  gpa: number;
  average: number;
  coursesCount: number;
  completedCount: number;
  courses: StudentGradeCourse[];
};

function numberValue(value: unknown): number {
  const number = Number(value ?? 0);
  return Number.isFinite(number) ? number : 0;
}

function textOrNull(value: unknown): string | null {
  return value === null || value === undefined || value === ""
    ? null
    : String(value);
}

export async function fetchStudentGrades(): Promise<StudentGradesData> {
  const { data, error } = await getSupabaseClient().rpc("student_grades");

  if (error) {
    throw new Error("تعذّر تحميل مقرراتك.");
  }

  const raw = data as {
    ok?: boolean;
    error?: string;
    data?: Record<string, unknown>;
  } | null;

  if (raw?.ok === false) {
    throw new Error(String(raw.error || "تعذّر تحميل مقرراتك."));
  }

  const payload = (raw?.data ?? {}) as Record<string, unknown>;
  const courses = Array.isArray(payload.courses)
    ? (payload.courses as Array<Record<string, unknown>>)
    : [];

  return {
    gpa: numberValue(payload.gpa),
    average: numberValue(payload.average),
    coursesCount: numberValue(payload.courses_count),
    completedCount: numberValue(payload.completed_count),
    courses: courses.map((course) => ({
      id: numberValue(course.id),
      title: String(course.title ?? ""),
      code: String(course.code ?? ""),
      color: textOrNull(course.color),
      exam_pct: numberValue(course.exam_pct),
      assignment_pct: numberValue(course.assignment_pct),
      attendance_pct: numberValue(course.attendance_pct),
      final_pct: numberValue(course.final_pct),
      points_earned: numberValue(course.points_earned),
      points_total: numberValue(course.points_total),
      status:
        course.status === "complete"
          ? "complete"
          : course.status === "incomplete"
            ? "incomplete"
            : null,
      letter: String(course.letter ?? "—"),
      lectures_count: numberValue(course.lectures_count),
      exams_count: numberValue(course.exams_count),
      assignments_count: numberValue(course.assignments_count),
    })),
  };
}
