import { getSupabaseClient } from "@/lib/supabase";

export type AcademicYear = {
  id: number;
  label: string;
  code: string;
  status: string;
  starts_at: string;
  closed_at: string | null;
};

export type AcademicSemester = {
  id: number;
  year_id: number;
  term_no: number;
  status: string;
};

export type AcademicPolicy = {
  key: string;
  value: unknown;
  description: string | null;
};

export type ClosePreview = {
  blockers: string[];
  safeToClose: boolean | null;
  activeEnrollments: number | null;
  pendingDecisions: number | null;
  studentsWithoutResults: number | null;
  graduationReady: number | null;
};

export type GraduationCandidate = {
  student_id: number;
  name: string;
  platform_id: string | null;
  track: string | null;
  level: number | null;
  academic_status: string;
  results_count: number;
  all_pass: boolean;
  decision: string | null;
  reason: string | null;
};

export type AcademicStudent = {
  id: number;
  name: string;
  platform_id: string | null;
  academic_status: string;
  track: string | null;
  level: number | null;
};

function resultList(data: unknown): unknown[] {
  const raw = data as {
    ok?: boolean;
    error?: string;
    data?: unknown;
  } | null;

  if (raw?.ok === false) {
    throw new Error(String(raw.error || "تعذّر تحميل البيانات."));
  }

  if (Array.isArray(raw?.data)) return raw.data;
  if (Array.isArray(raw)) return raw;
  return [];
}

export async function rebuildCourseResults(
  yearId: number,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { data, error } = await getSupabaseClient().rpc(
    "academic_rebuild_course_results",
    { p_year_id: yearId },
  );

  if (error) {
    return { ok: false, error: "تعذّرت إعادة احتساب النتائج. حاول مرة أخرى." };
  }

  const raw = data as { ok?: boolean; error?: string } | null;
  if (raw?.ok === false) {
    return {
      ok: false,
      error: String(raw.error || "تعذّرت إعادة احتساب النتائج."),
    };
  }

  return { ok: true };
}

export async function fetchGraduationCandidates(
  yearId: number,
): Promise<GraduationCandidate[]> {
  const { data, error } = await getSupabaseClient().rpc(
    "academic_owner_list_graduation_candidates",
    { p_year_id: yearId },
  );

  if (error) {
    throw new Error("تعذّر تحميل مرشحي التخرج.");
  }

  return resultList(data).map((item) => {
    const row = item as Record<string, unknown>;
    return {
      student_id: Number(row.student_id),
      name: String(row.name ?? ""),
      platform_id: textOrNull(row.platform_id),
      track: textOrNull(row.track),
      level: row.level === null ? null : Number(row.level),
      academic_status: String(row.academic_status ?? "active"),
      results_count: Number(row.results_count ?? 0),
      all_pass: row.all_pass === true,
      decision: textOrNull(row.decision),
      reason: textOrNull(row.reason),
    };
  });
}

export async function decideGraduation(
  studentId: number,
  yearId: number,
  decision: "approve" | "reject",
  reason: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { data, error } = await getSupabaseClient().rpc(
    "academic_owner_decide_graduation",
    {
      p_student_id: studentId,
      p_year_id: yearId,
      p_decision: decision,
      p_reason: reason,
    },
  );

  if (error) {
    return { ok: false, error: "تعذّر حفظ قرار التخرج. حاول مرة أخرى." };
  }

  const raw = data as { ok?: boolean; error?: string } | null;
  if (raw?.ok === false) {
    return {
      ok: false,
      error: String(raw.error || "تعذّر حفظ قرار التخرج."),
    };
  }

  return { ok: true };
}

export async function fetchAcademicStudents(): Promise<AcademicStudent[]> {
  const { data, error } = await getSupabaseClient()
    .from("users")
    .select("id, name, platform_id, academic_status, track, level")
    .eq("role", "student")
    .order("name");

  if (error) {
    throw new Error("تعذّر تحميل الطلاب.");
  }

  return data ?? [];
}

export async function setAcademicStatus(
  studentId: number,
  status: string,
  reason: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { data, error } = await getSupabaseClient().rpc(
    "academic_owner_set_academic_status",
    {
      p_student_id: studentId,
      p_status: status,
      p_reason: reason,
    },
  );

  if (error) {
    return { ok: false, error: "تعذّر تحديث الحالة الأكاديمية. حاول مرة أخرى." };
  }

  const raw = data as { ok?: boolean; error?: string } | null;
  if (raw?.ok === false) {
    return {
      ok: false,
      error: String(raw.error || "تعذّر تحديث الحالة الأكاديمية."),
    };
  }

  return { ok: true };
}

export type CourseResult = {
  id: number;
  year_id: number;
  student_name: string | null;
  platform_id: string | null;
  course_code: string | null;
  course_title: string | null;
  term_no: number | null;
  points: number | null;
  status: string;
  teacher_recommendation: string | null;
  reason: string | null;
};

function textOrNull(value: unknown): string | null {
  return value === null || value === undefined || value === ""
    ? null
    : String(value);
}

export async function fetchCourseResults(filters: {
  yearId: number;
  semesterId?: number;
  status?: string;
}): Promise<CourseResult[]> {
  const { data, error } = await getSupabaseClient().rpc(
    "academic_owner_list_course_results",
    {
      p_year_id: filters.yearId,
      p_semester_id: filters.semesterId,
      p_status: filters.status,
    },
  );

  if (error) {
    throw new Error("تعذّر تحميل نتائج المقررات.");
  }

  const raw = data as {
    ok?: boolean;
    error?: string;
    data?: unknown;
  } | null;

  if (raw?.ok === false) {
    throw new Error(String(raw.error || "تعذّر تحميل نتائج المقررات."));
  }

  const list = Array.isArray(raw?.data)
    ? raw.data
    : Array.isArray(raw)
      ? raw
      : [];

  return list.map((item) => {
    const row = item as Record<string, unknown>;
    return {
      id: Number(row.id),
      year_id: Number(row.year_id),
      student_name: textOrNull(row.student_name),
      platform_id: textOrNull(row.platform_id),
      course_code: textOrNull(row.course_code),
      course_title: textOrNull(row.course_title),
      term_no: row.term_no === null ? null : Number(row.term_no),
      points: row.points === null ? null : Number(row.points),
      status: String(row.status ?? "needs_decision"),
      teacher_recommendation: textOrNull(row.teacher_recommendation),
      reason: textOrNull(row.reason),
    };
  });
}

export async function decideCourseResult(
  resultId: number,
  decision: "pass" | "fail",
  reason: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { data, error } = await getSupabaseClient().rpc(
    "academic_owner_decide_course_result",
    {
      p_result_id: resultId,
      p_decision: decision,
      p_reason: reason,
    },
  );

  if (error) {
    return { ok: false, error: "تعذّر حفظ قرار النتيجة. حاول مرة أخرى." };
  }

  const raw = data as { ok?: boolean; error?: string } | null;
  if (raw?.ok === false) {
    return {
      ok: false,
      error: String(raw.error || "تعذّر حفظ قرار النتيجة."),
    };
  }

  return { ok: true };
}

export type AcademicOverview = {
  years: AcademicYear[];
  semesters: AcademicSemester[];
  policies: AcademicPolicy[];
  preview: ClosePreview | null;
  previewError: string | null;
  openYearId: number | null;
};

function toCount(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

async function previewCloseYear(yearId: number): Promise<ClosePreview> {
  const { data, error } = await getSupabaseClient().rpc(
    "academic_preview_close_year",
    { p_year_id: yearId },
  );

  if (error) {
    throw new Error("تعذّر تحميل معاينة إغلاق العام.");
  }

  const raw = data as {
    ok?: boolean;
    error?: string;
    data?: Record<string, unknown>;
  } | null;

  if (raw?.ok === false) {
    throw new Error(String(raw.error || "تعذّر تحميل معاينة إغلاق العام."));
  }

  const preview = (raw?.data ?? raw ?? {}) as Record<string, unknown>;
  const blockers = Array.isArray(preview.blockers)
    ? preview.blockers.map((item) => String(item))
    : [];

  return {
    blockers,
    safeToClose:
      typeof preview.safe_to_close === "boolean"
        ? preview.safe_to_close
        : null,
    activeEnrollments: toCount(preview.active_enrollments),
    pendingDecisions: toCount(preview.pending_decisions),
    studentsWithoutResults: toCount(preview.students_without_results),
    graduationReady: toCount(preview.graduation_ready),
  };
}

export async function fetchAcademicOverview(): Promise<AcademicOverview> {
  const supabase = getSupabaseClient();

  const [yearsResult, semestersResult, policiesResult] = await Promise.all([
    supabase
      .from("academic_years")
      .select("id, label, code, status, starts_at, closed_at")
      .order("id", { ascending: false }),
    supabase
      .from("semesters")
      .select("id, year_id, term_no, status")
      .order("term_no"),
    supabase
      .from("academic_policies")
      .select("key, value, description")
      .order("key"),
  ]);

  if (yearsResult.error || semestersResult.error) {
    throw new Error("تعذّر تحميل الأعوام والفصول.");
  }

  const years = yearsResult.data ?? [];
  const semesters = semestersResult.data ?? [];
  const policies = policiesResult.error ? [] : (policiesResult.data ?? []);
  const openYear = years.find((year) => year.status === "open") ?? null;

  let preview: ClosePreview | null = null;
  let previewError: string | null = null;

  if (openYear) {
    try {
      preview = await previewCloseYear(openYear.id);
    } catch (error) {
      previewError =
        error instanceof Error
          ? error.message
          : "تعذّر تحميل معاينة إغلاق العام.";
    }
  }

  return {
    years,
    semesters,
    policies,
    preview,
    previewError,
    openYearId: openYear?.id ?? null,
  };
}
