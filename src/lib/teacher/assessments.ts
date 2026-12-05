import { getSupabaseClient } from "@/lib/supabase";

export type TeacherAssessmentCourse = {
  id: number;
  code: string;
  title: string;
  archived: boolean;
};

export type TeacherAssignment = {
  id: number;
  course_id: number;
  title: string;
  description: string | null;
  due_at: string | null;
  max_points: number;
  created_at: string;
  course_code: string | null;
  course_title: string | null;
  submissions_total: number | null;
  pending: number | null;
};

export type TeacherExam = {
  id: number;
  course_id: number;
  title: string;
  description: string | null;
  exam_kind: string;
  audience: "bachelor" | "other";
  starts_at: string | null;
  ends_at: string | null;
  duration_min: number | null;
  is_published: boolean;
  course_code: string | null;
  course_title: string | null;
};

export type TeacherAssessmentsData = {
  courses: TeacherAssessmentCourse[];
  assignments: TeacherAssignment[];
  exams: TeacherExam[];
};

function numberValue(value: unknown): number {
  const number = Number(value ?? 0);
  return Number.isFinite(number) ? number : 0;
}

export async function fetchTeacherAssessments(): Promise<TeacherAssessmentsData> {
  const supabase = getSupabaseClient();

  const { data: courses, error: coursesError } = await supabase
    .from("courses")
    .select("id, code, title, archived")
    .order("code");

  if (coursesError) {
    throw new Error("تعذّر تحميل مقرراتك.");
  }

  const courseList = courses ?? [];
  const courseIds = courseList.map((course) => course.id);
  const courseMap = new Map(
    courseList.map((course) => [course.id, course]),
  );

  if (courseIds.length === 0) {
    return { courses: courseList, assignments: [], exams: [] };
  }

  const [examsResult, assignmentsResult] = await Promise.all([
    supabase
      .from("exams")
      .select(
        "id, course_id, title, description, exam_kind, audience, starts_at, ends_at, duration_min, is_published",
      )
      .in("course_id", courseIds)
      .order("starts_at", { ascending: false, nullsFirst: false }),
    supabase
      .from("assignments")
      .select(
        "id, course_id, title, description, due_at, max_points, created_at",
      )
      .in("course_id", courseIds)
      .order("due_at", { ascending: false, nullsFirst: false }),
  ]);

  if (examsResult.error || assignmentsResult.error) {
    throw new Error("تعذّر تحميل الاختبارات والواجبات.");
  }

  const assignments = assignmentsResult.data ?? [];
  const assignmentIds = assignments.map((assignment) => assignment.id);

  let submissionCounts: Map<
    number,
    { total: number; pending: number }
  > | null = null;

  if (assignmentIds.length > 0) {
    const { data: submissions, error: submissionsError } = await supabase
      .from("submissions")
      .select("assignment_id, points")
      .in("assignment_id", assignmentIds);

    if (!submissionsError) {
      submissionCounts = new Map();
      for (const submission of submissions ?? []) {
        const current = submissionCounts.get(submission.assignment_id) ?? {
          total: 0,
          pending: 0,
        };
        current.total += 1;
        if (submission.points === null) current.pending += 1;
        submissionCounts.set(submission.assignment_id, current);
      }
    }
  } else {
    submissionCounts = new Map();
  }

  const exams = (examsResult.data ?? []).map((exam): TeacherExam => {
    const course = courseMap.get(exam.course_id);
    return {
      id: exam.id,
      course_id: exam.course_id,
      title: exam.title,
      description: exam.description,
      exam_kind: exam.exam_kind,
      audience: exam.audience === "other" ? "other" : "bachelor",
      starts_at: exam.starts_at,
      ends_at: exam.ends_at,
      duration_min: exam.duration_min,
      is_published: exam.is_published,
      course_code: course?.code ?? null,
      course_title: course?.title ?? null,
    };
  });

  return {
    courses: courseList,
    assignments: assignments.map((assignment) => {
      const course = courseMap.get(assignment.course_id);
      const counts = submissionCounts?.get(assignment.id);
      return {
        id: assignment.id,
        course_id: assignment.course_id,
        title: assignment.title,
        description: assignment.description,
        due_at: assignment.due_at,
        max_points: numberValue(assignment.max_points),
        created_at: assignment.created_at,
        course_code: course?.code ?? null,
        course_title: course?.title ?? null,
        submissions_total: submissionCounts ? (counts?.total ?? 0) : null,
        pending: submissionCounts ? (counts?.pending ?? 0) : null,
      };
    }),
    exams,
  };
}

export async function createAssignment(input: {
  courseId: number;
  title: string;
  description?: string;
  dueAt?: string;
  maxPoints: number;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const { data, error } = await getSupabaseClient().rpc(
    "teacher_create_assignment",
    {
      p_course_id: input.courseId,
      p_title: input.title,
      p_description: input.description,
      p_due_at: input.dueAt,
      p_max_points: input.maxPoints,
    },
  );

  if (error) {
    return { ok: false, error: "تعذّر إنشاء الواجب. حاول مرة أخرى." };
  }

  const raw = data as { ok?: boolean; error?: string } | null;
  if (raw?.ok === false) {
    return {
      ok: false,
      error: String(raw.error || "تعذّر إنشاء الواجب."),
    };
  }

  return { ok: true };
}
