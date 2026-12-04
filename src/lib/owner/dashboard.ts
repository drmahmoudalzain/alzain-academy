import { getSupabaseClient } from "@/lib/supabase";

export type OwnerCounts = {
  students: number | null;
  activeStudents: number | null;
  courses: number | null;
  lectures: number | null;
  assessments: number | null;
  staff: number | null;
};

export type OwnerNotification = {
  id: number;
  title: string;
  body: string | null;
  created_at: string;
};

export type OwnerDashboardData = {
  counts: OwnerCounts;
  notifications: OwnerNotification[] | null;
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

async function recentNotifications(): Promise<OwnerNotification[] | null> {
  try {
    const { data, error } = await getSupabaseClient()
      .from("notifications")
      .select("id, title, body, created_at")
      .order("created_at", { ascending: false })
      .limit(4);

    if (error) return null;
    return data ?? [];
  } catch {
    return null;
  }
}

/**
 * بيانات لوحة المالك: كل رقم يُقرأ من Supabase تحت RLS.
 * فشل استعلام واحد يعيد null لذلك الرقم دون إسقاط بقية اللوحة.
 */
export async function fetchOwnerDashboard(): Promise<OwnerDashboardData> {
  const supabase = getSupabaseClient();

  const [
    students,
    activeStudents,
    courses,
    lectures,
    exams,
    assignments,
    teachers,
    assistants,
    notifications,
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
        .eq("role", "student")
        .eq("is_active", true),
    ),
    countRows(
      supabase
        .from("courses")
        .select("id", { count: "exact", head: true })
        .eq("archived", false),
    ),
    countRows(
      supabase
        .from("lectures")
        .select("id", { count: "exact", head: true }),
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
    recentNotifications(),
  ]);

  const assessments =
    exams !== null && assignments !== null ? exams + assignments : null;
  const staff = teachers !== null && assistants !== null
    ? teachers + assistants
    : null;

  return {
    counts: {
      students,
      activeStudents,
      courses,
      lectures,
      assessments,
      staff,
    },
    notifications,
  };
}
