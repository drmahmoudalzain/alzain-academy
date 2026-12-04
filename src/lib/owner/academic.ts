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
