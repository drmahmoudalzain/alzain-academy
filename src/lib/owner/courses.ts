import { getSupabaseClient } from "@/lib/supabase";

export type OwnerCourse = {
  id: number;
  code: string;
  title: string;
  description: string | null;
  track: string;
  level: number | null;
  color: string | null;
  archived: boolean;
  teacher_id: number;
  parent_course_id: number | null;
  attendance_weight: number;
  exams_weight: number;
  assignments_weight: number;
  created_at: string;
  teacher_name: string | null;
  parent_code: string | null;
};

export type CourseTeacher = {
  id: number;
  name: string;
};

export async function fetchCourseTeachers(): Promise<CourseTeacher[]> {
  const { data, error } = await getSupabaseClient()
    .from("users")
    .select("id, name")
    .eq("role", "teacher")
    .eq("is_active", true)
    .order("name");

  if (error) {
    throw new Error("تعذّر تحميل الأساتذة.");
  }

  return data ?? [];
}

export async function fetchOwnerCourses(): Promise<OwnerCourse[]> {
  const supabase = getSupabaseClient();

  const [coursesResult, teachersResult] = await Promise.all([
    supabase
      .from("courses")
      .select(
        "id, code, title, description, track, level, color, archived, teacher_id, parent_course_id, attendance_weight, exams_weight, assignments_weight, created_at",
      )
      .order("code"),
    supabase
      .from("users")
      .select("id, name")
      .eq("role", "teacher")
      .order("name"),
  ]);

  if (coursesResult.error) {
    throw new Error("تعذّر تحميل المقررات.");
  }

  const courses = coursesResult.data ?? [];
  const teacherNames = new Map(
    (teachersResult.data ?? []).map((teacher) => [teacher.id, teacher.name]),
  );
  const courseCodes = new Map(courses.map((course) => [course.id, course.code]));

  return courses.map((course) => ({
    ...course,
    teacher_name: teacherNames.get(course.teacher_id) ?? null,
    parent_code: course.parent_course_id
      ? (courseCodes.get(course.parent_course_id) ?? null)
      : null,
  }));
}

export async function setCourseArchived(
  course: OwnerCourse,
  archived: boolean,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { data, error } = await getSupabaseClient().rpc(
    "management_update_course",
    {
      p_course_id: course.id,
      p_title: course.title,
      p_archived: archived,
    },
  );

  if (error) {
    return {
      ok: false,
      error: "تعذّر تحديث حالة المقرر. حاول مرة أخرى.",
    };
  }

  const result = data as { ok?: boolean; error?: string } | null;
  if (result?.ok !== true) {
    return {
      ok: false,
      error: String(result?.error || "تعذّر تحديث حالة المقرر."),
    };
  }

  return { ok: true };
}
