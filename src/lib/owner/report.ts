import { getSupabaseClient } from "@/lib/supabase";

export type OwnerReportStats = {
  students: number | null;
  teachers: number | null;
  assistants: number | null;
  courses: number | null;
  lectures: number | null;
  exams: number | null;
  assignments: number | null;
  submissions: number | null;
};

export type ReportCourse = {
  id: number;
  code: string;
  title: string;
  teacher_name: string | null;
  enrolled_active: number | null;
  enrolled_total: number | null;
  archived: boolean;
};

export type OwnerReportData = {
  stats: OwnerReportStats;
  courses: ReportCourse[];
};

type CountLike = PromiseLike<{
  count: number | null;
  error: { message?: string } | null;
}>;

async function countRows(query: CountLike): Promise<number | null> {
  try {
    const { count, error } = await query;
    if (error) return null;
    return typeof count === "number" ? count : 0;
  } catch {
    return null;
  }
}

export async function fetchOwnerReport(): Promise<OwnerReportData> {
  const supabase = getSupabaseClient();

  const [
    students,
    teachers,
    assistants,
    courses,
    lectures,
    exams,
    assignments,
    submissions,
    coursesResult,
    teachersResult,
    enrollmentsResult,
  ] = await Promise.all([
    countRows(
      supabase
        .from("users")
        .select("id", { count: "exact", head: true })
        .eq("role", "student"),
    ),
    countRows(
      supabase
        .from("users")
        .select("id", { count: "exact", head: true })
        .eq("role", "teacher"),
    ),
    countRows(
      supabase
        .from("users")
        .select("id", { count: "exact", head: true })
        .eq("role", "assistant"),
    ),
    countRows(
      supabase
        .from("courses")
        .select("id", { count: "exact", head: true })
        .eq("archived", false),
    ),
    countRows(
      supabase.from("lectures").select("id", { count: "exact", head: true }),
    ),
    countRows(
      supabase.from("exams").select("id", { count: "exact", head: true }),
    ),
    countRows(
      supabase
        .from("assignments")
        .select("id", { count: "exact", head: true }),
    ),
    countRows(
      supabase
        .from("submissions")
        .select("id", { count: "exact", head: true }),
    ),
    supabase
      .from("courses")
      .select("id, title, code, teacher_id, archived")
      .order("code"),
    supabase.from("users").select("id, name").eq("role", "teacher"),
    supabase.from("enrollments").select("course_id, status"),
  ]);

  if (coursesResult.error) {
    throw new Error("تعذّر تحميل تقرير المقررات.");
  }

  const teacherNames = new Map(
    (teachersResult.data ?? []).map((teacher) => [teacher.id, teacher.name]),
  );

  const enrollmentMap = new Map<
    number,
    { active: number; total: number }
  >();
  if (!enrollmentsResult.error) {
    for (const enrollment of enrollmentsResult.data ?? []) {
      const current = enrollmentMap.get(enrollment.course_id) ?? {
        active: 0,
        total: 0,
      };
      current.total += 1;
      if (enrollment.status === "active") current.active += 1;
      enrollmentMap.set(enrollment.course_id, current);
    }
  }

  const coursesList = (coursesResult.data ?? []).map((course) => {
    const counts = enrollmentMap.get(course.id) ?? {
      active: 0,
      total: 0,
    };

    return {
      id: course.id,
      code: course.code,
      title: course.title,
      teacher_name: teacherNames.get(course.teacher_id) ?? null,
      enrolled_active: enrollmentsResult.error ? null : counts.active,
      enrolled_total: enrollmentsResult.error ? null : counts.total,
      archived: course.archived,
    };
  });

  return {
    stats: {
      students,
      teachers,
      assistants,
      courses,
      lectures,
      exams,
      assignments,
      submissions,
    },
    courses: coursesList,
  };
}
