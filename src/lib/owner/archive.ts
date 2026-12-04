import { getSupabaseClient } from "@/lib/supabase";

export type ArchivedCourse = {
  id: number;
  code: string;
  title: string;
  teacher_name: string | null;
};

export type ArchivedRecord = {
  id: number;
  table_name: string;
  record_id: number | null;
  label: string | null;
  archived_at: string;
  archived_by: number | null;
  archived_by_name: string | null;
  data: unknown;
};

export type OwnerArchiveData = {
  courses: ArchivedCourse[];
  records: ArchivedRecord[];
};

export async function fetchOwnerArchive(): Promise<OwnerArchiveData> {
  const supabase = getSupabaseClient();

  const [coursesResult, recordsResult] = await Promise.all([
    supabase
      .from("courses")
      .select("id, title, code, teacher_id")
      .eq("archived", true)
      .order("code"),
    supabase
      .from("archived_records")
      .select(
        "id, table_name, record_id, label, archived_at, archived_by, data",
      )
      .order("id", { ascending: false })
      .limit(50),
  ]);

  if (coursesResult.error) {
    throw new Error("تعذّر تحميل المقررات المؤرشفة.");
  }

  if (recordsResult.error) {
    throw new Error("تعذّر تحميل سجلات الأرشيف.");
  }

  const courses = coursesResult.data ?? [];
  const records = recordsResult.data ?? [];

  const userIds = [
    ...new Set([
      ...courses.map((course) => course.teacher_id),
      ...records
        .map((record) => record.archived_by)
        .filter((id): id is number => typeof id === "number"),
    ]),
  ];

  const names = new Map<number, string>();
  if (userIds.length > 0) {
    const { data: users } = await supabase
      .from("users")
      .select("id, name")
      .in("id", userIds);

    for (const user of users ?? []) {
      names.set(user.id, user.name);
    }
  }

  return {
    courses: courses.map((course) => ({
      id: course.id,
      code: course.code,
      title: course.title,
      teacher_name: names.get(course.teacher_id) ?? null,
    })),
    records: records.map((record) => ({
      id: record.id,
      table_name: record.table_name,
      record_id: record.record_id,
      label: record.label,
      archived_at: record.archived_at,
      archived_by: record.archived_by,
      archived_by_name: record.archived_by
        ? (names.get(record.archived_by) ?? null)
        : null,
      data: record.data,
    })),
  };
}
