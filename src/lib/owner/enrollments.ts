import { getSupabaseClient } from "@/lib/supabase";

export type EnrollmentCourse = {
  id: number;
  code: string;
  title: string;
  track: string;
  level: number | null;
  archived: boolean;
  parent_course_id: number | null;
  teacher_name: string | null;
};

export type EnrollmentStudent = {
  id: number;
  name: string;
  platform_id: string | null;
  university_id: string | null;
  track: string | null;
  level: number | null;
  gender: string | null;
  is_active: boolean;
};

export type CourseEnrollmentStatus = {
  course_id: number;
  student_id: number;
  status: string;
};

export type EnrollmentWorkspaceData = {
  courses: EnrollmentCourse[];
  students: EnrollmentStudent[];
};

export type BulkEnrollInput = {
  courseIds: number[];
  studentIds?: number[];
  allMatching?: boolean;
  trackFilter?: string;
  levelFilter?: number | null;
  search?: string;
  enforceScope?: boolean;
  includeFamily?: boolean;
  reactivate?: boolean;
  notify?: boolean;
  archive?: boolean;
};

export type BulkEnrollResult = {
  inserted: number;
  reactivated: number;
  skipped: number;
  student_count: number;
  course_count: number;
  target_count: number;
};

const BULK_ERRORS: Record<string, string> = {
  not_allowed: "هذه العملية متاحة للمالك فقط.",
  course_required: "اختر مقررًا واحدًا على الأقل.",
  course_archived: "أحد المقررات المحددة مؤرشف.",
  course_not_found: "أحد المقررات غير موجود.",
  students_required: "اختر طالبًا واحدًا على الأقل.",
  no_open_semester: "لا يوجد عام دراسي أو فصل مفتوح للتسجيل.",
  no_matching_students: "لا يوجد طلاب مطابقون للفلاتر أو لنطاق المقرر.",
  invalid_level: "المستوى غير صالح.",
  student_not_found: "لم يُعثر على طالب بهذا المعرّف.",
};

export async function fetchEnrollmentWorkspace(): Promise<EnrollmentWorkspaceData> {
  const supabase = getSupabaseClient();
  const [coursesResult, studentsResult, teachersResult] = await Promise.all([
    supabase
      .from("courses")
      .select(
        "id, code, title, track, level, archived, parent_course_id, teacher_id",
      )
      .order("code"),
    supabase
      .from("users")
      .select(
        "id, name, platform_id, university_id, track, level, gender, is_active",
      )
      .eq("role", "student")
      .eq("is_active", true)
      .order("name"),
    supabase.from("users").select("id, name").eq("role", "teacher"),
  ]);

  if (coursesResult.error) {
    throw new Error("تعذّر تحميل المقررات.");
  }
  if (studentsResult.error) {
    throw new Error("تعذّر تحميل الطلاب.");
  }

  const teacherNames = new Map(
    (teachersResult.data ?? []).map((teacher) => [teacher.id, teacher.name]),
  );

  return {
    courses: (coursesResult.data ?? []).map((course) => ({
      id: course.id,
      code: course.code,
      title: course.title,
      track: course.track,
      level: course.level,
      archived: course.archived,
      parent_course_id: course.parent_course_id,
      teacher_name: teacherNames.get(course.teacher_id) ?? null,
    })),
    students: studentsResult.data ?? [],
  };
}

export async function fetchCourseEnrollmentStatuses(
  courseIds: number[],
): Promise<CourseEnrollmentStatus[]> {
  if (courseIds.length === 0) return [];

  const { data, error } = await getSupabaseClient()
    .from("enrollments")
    .select("course_id, student_id, status")
    .in("course_id", courseIds);

  if (error) {
    throw new Error("تعذّر تحميل حالات التسجيل.");
  }

  return data ?? [];
}

export async function bulkEnrollStudents(
  input: BulkEnrollInput,
): Promise<{ ok: true; result: BulkEnrollResult } | { ok: false; error: string }> {
  const { data, error } = await getSupabaseClient().rpc(
    "management_bulk_enroll_students",
    {
      p_course_ids: input.courseIds,
      p_student_ids: input.studentIds ?? null,
      p_all_matching: input.allMatching ?? false,
      p_track_filter: input.trackFilter ?? null,
      p_level_filter: input.levelFilter ?? null,
      p_search: input.search ?? null,
      p_enforce_scope: input.enforceScope ?? true,
      p_include_family: input.includeFamily ?? true,
      p_reactivate: input.reactivate ?? true,
      p_notify: input.notify ?? true,
      p_archive: input.archive ?? true,
    },
  );

  if (error) {
    return { ok: false, error: "تعذّر تنفيذ التسجيل الجماعي." };
  }

  const raw = data as {
    ok?: boolean;
    error?: string;
    data?: Partial<BulkEnrollResult>;
  } | null;

  if (raw?.ok !== true) {
    const key = String(raw?.error ?? "");
    return {
      ok: false,
      error: BULK_ERRORS[key] ?? "تعذّر تنفيذ التسجيل الجماعي.",
    };
  }

  return {
    ok: true,
    result: {
      inserted: Number(raw.data?.inserted ?? 0),
      reactivated: Number(raw.data?.reactivated ?? 0),
      skipped: Number(raw.data?.skipped ?? 0),
      student_count: Number(raw.data?.student_count ?? 0),
      course_count: Number(raw.data?.course_count ?? 0),
      target_count: Number(raw.data?.target_count ?? 0),
    },
  };
}

export async function enrollStudentByIdentifier(input: {
  courseId: number;
  identifier: string;
  enforceScope?: boolean;
  includeFamily?: boolean;
  notify?: boolean;
}): Promise<{ ok: true; name: string } | { ok: false; error: string }> {
  const { data, error } = await getSupabaseClient().rpc(
    "management_enroll_student",
    {
      p_course_id: input.courseId,
      p_identifier: input.identifier,
      p_enforce_scope: input.enforceScope ?? true,
      p_include_family: input.includeFamily ?? true,
      p_notify: input.notify ?? true,
    },
  );

  if (error) {
    return { ok: false, error: "تعذّر تسجيل الطالب بالرمز." };
  }

  const raw = data as {
    ok?: boolean;
    error?: string;
    data?: { name?: string };
  } | null;

  if (raw?.ok !== true) {
    const key = String(raw?.error ?? "");
    return {
      ok: false,
      error: BULK_ERRORS[key] ?? "تعذّر تسجيل الطالب بالرمز.",
    };
  }

  return { ok: true, name: String(raw.data?.name ?? "") };
}

export async function enrollInSemester(input: {
  semesterId: number;
  studentId: number;
  courseId?: number | null;
  track?: string | null;
  level?: number | null;
  enforceScope?: boolean;
  includeFamily?: boolean;
  notify?: boolean;
}): Promise<{ ok: true; added: number } | { ok: false; error: string }> {
  const { data, error } = await getSupabaseClient().rpc(
    "academic_owner_enroll_in_semester",
    {
      p_semester_id: input.semesterId,
      p_student_id: input.studentId,
      p_course_id: input.courseId ?? null,
      p_track: input.track ?? null,
      p_level: input.level ?? null,
      p_enforce_scope: input.enforceScope ?? true,
      p_include_family: input.includeFamily ?? true,
      p_notify: input.notify ?? true,
    },
  );

  if (error) {
    return { ok: false, error: "تعذّر تسجيل الطالب في الفصل." };
  }

  const raw = data as {
    ok?: boolean;
    error?: string;
    data?: { added?: number };
  } | null;

  if (raw?.ok !== true) {
    const key = String(raw?.error ?? "");
    if (key === "course_scope_mismatch") {
      return {
        ok: false,
        error: "المقرر خارج مستوى الطالب أو مساره. عطّل قيود النطاق عند الحاجة.",
      };
    }
    return { ok: false, error: key || "تعذّر تسجيل الطالب في الفصل." };
  }

  return { ok: true, added: Number(raw.data?.added ?? 0) };
}

export async function setEnrollmentStatus(input: {
  courseId: number;
  studentId: number;
  status: "active" | "suspended";
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const { data, error } = await getSupabaseClient().rpc(
    "management_set_enrollment_status",
    {
      p_course_id: input.courseId,
      p_student_id: input.studentId,
      p_status: input.status,
    },
  );

  if (error) {
    return { ok: false, error: "تعذّر تحديث حالة التسجيل." };
  }

  const raw = data as { ok?: boolean; error?: string } | null;
  if (raw?.ok !== true) {
    return { ok: false, error: String(raw?.error ?? "تعذّر تحديث حالة التسجيل.") };
  }
  return { ok: true };
}

export async function removeEnrollment(input: {
  courseId: number;
  studentId: number;
}): Promise<
  | { ok: true; suspendedInsteadOfDelete: boolean }
  | { ok: false; error: string }
> {
  const { data, error } = await getSupabaseClient().rpc(
    "management_remove_enrollment",
    {
      p_course_id: input.courseId,
      p_student_id: input.studentId,
    },
  );

  if (error) {
    return { ok: false, error: "تعذّرت إزالة التسجيل." };
  }

  const raw = data as {
    ok?: boolean;
    error?: string;
    data?: { suspended_instead_of_delete?: boolean };
  } | null;

  if (raw?.ok !== true) {
    return { ok: false, error: String(raw?.error ?? "تعذّرت إزالة التسجيل.") };
  }

  return {
    ok: true,
    suspendedInsteadOfDelete: raw.data?.suspended_instead_of_delete === true,
  };
}

export function courseMatchesStudent(
  course: Pick<EnrollmentCourse, "track" | "level">,
  student: Pick<EnrollmentStudent, "track" | "level">,
): boolean {
  if (course.level !== null) {
    if (student.level === null || Number(student.level) !== Number(course.level)) {
      return false;
    }
  }
  const track = course.track ?? "";
  if (!track) return true;
  if (track === "bachelor") {
    return student.track === "bachelor_m" || student.track === "bachelor_f";
  }
  return student.track === track;
}
