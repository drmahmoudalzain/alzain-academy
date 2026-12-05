import { getSupabaseClient } from "@/lib/supabase";

export type TeacherAssessmentCourse = {
  id: number;
  code: string;
  title: string;
  track: string;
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
  course_track: string | null;
  question_count: number;
  total_points: number;
  max_attempts: number;
  show_score: boolean;
  show_correct_answers: boolean;
  shuffle_questions: boolean;
  shuffle_options: boolean;
  passing_score: number | null;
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

function textOrNull(value: unknown): string | null {
  return value === null || value === undefined || value === ""
    ? null
    : String(value);
}

export async function fetchTeacherAssessments(): Promise<TeacherAssessmentsData> {
  const supabase = getSupabaseClient();

  const { data: courses, error: coursesError } = await supabase
    .from("courses")
    .select("id, code, title, track, archived")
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

  const [examResults, assignmentsResult] = await Promise.all([
    Promise.all(
      courseIds.map((courseId) =>
        supabase.rpc("assessment_list", { p_course_id: courseId }),
      ),
    ),
    supabase
      .from("assignments")
      .select(
        "id, course_id, title, description, due_at, max_points, created_at",
      )
      .in("course_id", courseIds)
      .order("due_at", { ascending: false, nullsFirst: false }),
  ]);

  if (assignmentsResult.error) {
    throw new Error("تعذّر تحميل الاختبارات والواجبات.");
  }

  const examRows: Array<Record<string, unknown>> = [];
  for (const result of examResults) {
    if (result.error) {
      throw new Error("تعذّر تحميل الاختبارات والواجبات.");
    }
    const raw = result.data as {
      ok?: boolean;
      assessments?: Array<Record<string, unknown>>;
    } | null;
    if (raw?.ok === false) {
      throw new Error("تعذّر تحميل الاختبارات والواجبات.");
    }
    examRows.push(...(raw?.assessments ?? []));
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

  const exams = examRows
    .map((exam): TeacherExam => {
      const courseId = numberValue(exam.course_id);
      const course = courseMap.get(courseId);
      return {
        id: numberValue(exam.id),
        course_id: courseId,
        title: String(exam.title ?? ""),
        description: textOrNull(exam.description),
        exam_kind: String(exam.exam_kind ?? "exam"),
        audience: exam.audience === "other" ? "other" : "bachelor",
        starts_at: textOrNull(exam.starts_at),
        ends_at: textOrNull(exam.ends_at),
        duration_min:
          exam.duration_min === null || exam.duration_min === undefined
            ? null
            : numberValue(exam.duration_min),
        is_published: exam.is_published === true,
        course_code: course?.code ?? null,
        course_title: course?.title ?? null,
        course_track: course?.track ?? null,
        question_count: numberValue(exam.question_count),
        total_points: numberValue(exam.total_points),
        max_attempts: numberValue(exam.max_attempts) || 1,
        show_score: exam.show_score !== false,
        show_correct_answers: exam.show_correct_answers !== false,
        shuffle_questions: exam.shuffle_questions === true,
        shuffle_options: exam.shuffle_options === true,
        passing_score:
          exam.passing_score === null || exam.passing_score === undefined
            ? null
            : numberValue(exam.passing_score),
      };
    })
    .sort((a, b) =>
      String(b.starts_at ?? "").localeCompare(String(a.starts_at ?? "")),
    );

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
