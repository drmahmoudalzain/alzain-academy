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
  is_restorable: boolean;
  restored_at: string | null;
  restored_by_name: string | null;
};

export type OwnerArchiveData = {
  courses: ArchivedCourse[];
  records: ArchivedRecord[];
  hasMore: boolean;
};

export async function fetchOwnerArchive(
  beforeId?: number,
  limit = 50,
): Promise<OwnerArchiveData> {
  const supabase = getSupabaseClient();

  let recordsQuery = supabase
    .from("archived_records")
    .select(
      "id, table_name, record_id, label, archived_at, archived_by, is_restorable, restored_at, restored_by",
    )
    .order("id", { ascending: false })
    .limit(limit + 1);

  if (beforeId) {
    recordsQuery = recordsQuery.lt("id", beforeId);
  }

  const [coursesResult, recordsResult] = await Promise.all([
    supabase
      .from("courses")
      .select("id, title, code, teacher_id")
      .eq("archived", true)
      .order("code"),
    recordsQuery,
  ]);

  if (coursesResult.error) {
    throw new Error("تعذّر تحميل المقررات المؤرشفة.");
  }

  if (recordsResult.error) {
    throw new Error("تعذّر تحميل سجلات الأرشيف.");
  }

  const courses = coursesResult.data ?? [];
  const fetchedRecords = recordsResult.data ?? [];
  const hasMore = fetchedRecords.length > limit;
  const records = fetchedRecords.slice(0, limit);

  const userIds = [
    ...new Set([
      ...courses.map((course) => course.teacher_id),
      ...records
        .map((record) => record.archived_by)
        .filter((id): id is number => typeof id === "number"),
      ...records
        .map((record) => record.restored_by)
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
      is_restorable: record.is_restorable === true,
      restored_at: record.restored_at,
      restored_by_name: record.restored_by
        ? (names.get(record.restored_by) ?? null)
        : null,
    })),
    hasMore,
  };
}

export async function restoreArchiveRecord(
  archiveId: number,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { data, error } = await getSupabaseClient().rpc(
    "management_restore_archive",
    { p_archive_id: archiveId },
  );

  if (error) {
    return { ok: false, error: "تعذّرت استعادة السجل. حاول مرة أخرى." };
  }

  const raw = data as { ok?: boolean; error?: string } | null;
  if (raw?.ok !== true) {
    const key = String(raw?.error ?? "");
    if (key === "not_restorable") {
      return { ok: false, error: "هذا السجل غير قابل للاستعادة." };
    }
    if (key === "already_restored") {
      return { ok: false, error: "تمت استعادة هذا السجل مسبقًا." };
    }
    if (key === "archive_not_found") {
      return { ok: false, error: "سجل الأرشيف غير موجود." };
    }
    if (key === "not_allowed") {
      return { ok: false, error: "الاستعادة متاحة للمالك فقط." };
    }
    return { ok: false, error: "تعذّرت استعادة السجل." };
  }

  return { ok: true };
}
