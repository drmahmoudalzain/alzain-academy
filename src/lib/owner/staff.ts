import { getSupabaseClient } from "@/lib/supabase";

export type OwnerStaffMember = {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  role: string;
  is_active: boolean;
  platform_id: string | null;
  position: string | null;
  created_at: string;
  auth_id: string | null;
  last_login: string | null;
  must_change_password: boolean;
  is_staff: boolean;
  coursesTotal: number | null;
  coursesActive: number | null;
};

export type OwnerStaffCourse = {
  id: number;
  title: string;
  code: string;
  track: string;
  level: number | null;
  archived: boolean;
  students_active: number | null;
};

export type OwnerStaffData = {
  staff: OwnerStaffMember[];
};

type CourseRow = {
  teacher_id: number;
  archived: boolean;
};

const STAFF_ROLES = ["teacher", "assistant"];

export async function fetchOwnerStaff(): Promise<OwnerStaffData> {
  const supabase = getSupabaseClient();

  const [usersResult, coursesResult] = await Promise.all([
    supabase
      .from("users")
      .select(
        "id, name, email, phone, role, is_active, platform_id, position, created_at, auth_id, last_login, must_change_password, is_staff",
      )
      .in("role", STAFF_ROLES)
      .order("role")
      .order("name"),
    supabase.from("courses").select("teacher_id, archived"),
  ]);

  if (usersResult.error) {
    throw new Error("تعذّر تحميل الموظفين.");
  }

  const courses = coursesResult.error
    ? null
    : ((coursesResult.data ?? []) as CourseRow[]);

  const courseMap = new Map<number, { total: number; active: number }>();
  if (courses) {
    for (const course of courses) {
      const current = courseMap.get(course.teacher_id) ?? {
        total: 0,
        active: 0,
      };
      current.total += 1;
      if (!course.archived) current.active += 1;
      courseMap.set(course.teacher_id, current);
    }
  }

  const staff = (usersResult.data ?? []).map((user) => {
    const counts = courseMap.get(user.id) ?? null;

    return {
      ...user,
      coursesTotal: counts ? counts.total : courses ? 0 : null,
      coursesActive: counts ? counts.active : courses ? 0 : null,
    };
  });

  return { staff };
}

export async function fetchStaffCourses(
  teacherId: number,
): Promise<OwnerStaffCourse[]> {
  const supabase = getSupabaseClient();

  const { data: courses, error } = await supabase
    .from("courses")
    .select("id, title, code, track, level, archived")
    .eq("teacher_id", teacherId)
    .order("code");

  if (error) throw new Error("تعذّر تحميل مقررات الموظف.");

  const rows = courses ?? [];
  const ids = rows.map((course) => course.id);

  let activeMap = new Map<number, number>();
  if (ids.length > 0) {
    const { data: enrollments } = await supabase
      .from("enrollments")
      .select("course_id, status")
      .in("course_id", ids);

    if (enrollments) {
      activeMap = enrollments.reduce((map, enrollment) => {
        if (enrollment.status === "active") {
          map.set(enrollment.course_id, (map.get(enrollment.course_id) ?? 0) + 1);
        }
        return map;
      }, new Map<number, number>());
    }
  }

  return rows.map((course) => ({
    id: course.id,
    title: course.title,
    code: course.code,
    track: course.track,
    level: course.level,
    archived: course.archived,
    students_active: activeMap.get(course.id) ?? 0,
  }));
}
