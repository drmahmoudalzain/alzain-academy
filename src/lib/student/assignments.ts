import { getSupabaseClient } from "@/lib/supabase";

export type StudentAssignment = {
  id: number;
  course_id: number;
  course_title: string | null;
  course_code: string | null;
  course_color: string | null;
  title: string;
  description: string | null;
  due_at: string | null;
  max_points: number;
  submission_text: string | null;
  submitted_at: string | null;
  points: number | null;
  feedback: string | null;
  status: string;
};

export type StudentAssignmentCourse = {
  id: number;
  title: string;
  code: string;
  color: string | null;
};

export type StudentAssignmentsData = {
  stats: {
    total: number;
    pending: number;
    submitted: number;
    graded: number;
  };
  courses: StudentAssignmentCourse[];
  assignments: StudentAssignment[];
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

export async function fetchStudentAssignments(): Promise<StudentAssignmentsData> {
  const { data, error } = await getSupabaseClient().rpc(
    "student_assignments",
  );

  if (error) {
    throw new Error("تعذّر تحميل الواجبات.");
  }

  const raw = data as {
    ok?: boolean;
    error?: string;
    data?: Record<string, unknown>;
  } | null;

  if (raw?.ok === false) {
    throw new Error(String(raw.error || "تعذّر تحميل الواجبات."));
  }

  const payload = (raw?.data ?? {}) as Record<string, unknown>;
  const stats = (payload.stats ?? {}) as Record<string, unknown>;
  const courses = Array.isArray(payload.courses)
    ? (payload.courses as Array<Record<string, unknown>>)
    : [];
  const assignments = Array.isArray(payload.assignments)
    ? (payload.assignments as Array<Record<string, unknown>>)
    : [];

  return {
    stats: {
      total: numberValue(stats.total),
      pending: numberValue(stats.pending),
      submitted: numberValue(stats.submitted),
      graded: numberValue(stats.graded),
    },
    courses: courses.map((course) => ({
      id: numberValue(course.id),
      title: String(course.title ?? ""),
      code: String(course.code ?? ""),
      color: textOrNull(course.color),
    })),
    assignments: assignments.map((assignment) => ({
      id: numberValue(assignment.id),
      course_id: numberValue(assignment.course_id),
      course_title: textOrNull(assignment.course_title),
      course_code: textOrNull(assignment.course_code),
      course_color: textOrNull(assignment.course_color),
      title: String(assignment.title ?? ""),
      description: textOrNull(assignment.description),
      due_at: textOrNull(assignment.due_at),
      max_points: numberValue(assignment.max_points),
      submission_text: textOrNull(assignment.submission_text),
      submitted_at: textOrNull(assignment.submitted_at),
      points:
        assignment.points === null || assignment.points === undefined
          ? null
          : numberValue(assignment.points),
      feedback: textOrNull(assignment.feedback),
      status: String(assignment.status ?? "pending"),
    })),
  };
}

export async function submitAssignment(
  assignmentId: number,
  text: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { data, error } = await getSupabaseClient().rpc(
    "student_assignment_submit",
    { p_assignment_id: assignmentId, p_text: text },
  );

  if (error) {
    return { ok: false, error: "تعذّر تسليم الواجب. حاول مرة أخرى." };
  }

  const raw = data as { ok?: boolean; error?: string } | null;
  if (raw?.ok === false) {
    const key = String(raw.error ?? "");
    if (key === "empty_submission") {
      return { ok: false, error: "اكتب ما لا يقل عن 3 أحرف في نص التسليم." };
    }
    if (key === "assignment_not_found") {
      return {
        ok: false,
        error: "لم يُعثر على الواجب أو لم تعد مسجلًا في مقرره.",
      };
    }
    return { ok: false, error: "تعذّر تسليم الواجب. حاول مرة أخرى." };
  }

  return { ok: true };
}
