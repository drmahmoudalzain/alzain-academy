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
  coursesTotal: number | null;
  coursesActive: number | null;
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
        "id, name, email, phone, role, is_active, platform_id, position, created_at",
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
