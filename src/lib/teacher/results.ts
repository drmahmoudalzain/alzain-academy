import { getSupabaseClient } from "@/lib/supabase";

export type TeacherResult = {
  id: number;
  student_name: string | null;
  platform_id: string | null;
  course_code: string | null;
  course_title: string | null;
  term_no: number | null;
  points: number;
  status: string;
  teacher_recommendation: string | null;
  owner_decision: string | null;
  can_recommend: boolean;
};

function numberValue(value: unknown): number {
  const number = Number(value ?? 0);
  return Number.isFinite(number) ? number : 0;
}

function textOrNull(value: unknown): string | null {
  return value === null || value === undefined || value === ""
    ? null
    : String(value);
}

export async function fetchTeacherResults(): Promise<TeacherResult[]> {
  const { data, error } = await getSupabaseClient().rpc(
    "teacher_list_my_course_results",
    { p_year_id: undefined, p_semester_id: undefined },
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
      id: numberValue(row.id),
      student_name: textOrNull(row.student_name),
      platform_id: textOrNull(row.platform_id),
      course_code: textOrNull(row.course_code),
      course_title: textOrNull(row.course_title),
      term_no: row.term_no === null ? null : numberValue(row.term_no),
      points: numberValue(row.points),
      status: String(row.status ?? "needs_decision"),
      teacher_recommendation: textOrNull(row.teacher_recommendation),
      owner_decision: textOrNull(row.owner_decision),
      can_recommend: row.can_recommend === true,
    };
  });
}

export async function recordRecommendation(
  resultId: number,
  recommendation: "pass" | "fail",
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { data, error } = await getSupabaseClient().rpc(
    "teacher_record_result_recommendation",
    {
      p_result_id: resultId,
      p_recommendation: recommendation,
    },
  );

  if (error) {
    return { ok: false, error: "تعذّر حفظ التوصية. حاول مرة أخرى." };
  }

  const raw = data as { ok?: boolean; error?: string } | null;
  if (raw?.ok === false) {
    return {
      ok: false,
      error: String(raw.error || "تعذّر حفظ التوصية."),
    };
  }

  return { ok: true };
}
