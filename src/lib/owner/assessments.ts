import { getSupabaseClient } from "@/lib/supabase";
import {
  academicPoliciesFromRows,
  fetchAcademicPolicies,
} from "@/lib/owner/settings";

export type OwnerAssessmentStats = {
  courses: number;
  exams_total: number;
  exams_published: number;
  assignments_total: number;
  assignments_published: number;
  compliant_courses: number;
  attempts: number;
  pending_essays: number;
  pending_attempts: number;
  last_submission_at: string | null;
};

export type OwnerAssessmentItem = {
  id: number;
  title: string;
  audience: "bachelor" | "other";
  exam_kind: string;
  is_published: boolean;
  target_points: number | null;
  question_count: number;
  total_points: number;
  attempts_count: number;
  pending_essays: number;
  last_submission_at: string | null;
};

export type OwnerAssessmentCourse = {
  id: number;
  title: string;
  code: string;
  track: string;
  level: number | null;
  archived: boolean;
  teacher_name: string | null;
  exams_total: number;
  exams_published: number;
  assignments_total: number;
  assignments_published: number;
  assignment_points: number;
  attempts_total: number;
  pending_essays: number;
  pending_attempts: number;
  last_submission_at: string | null;
  compliant: boolean | null;
  assessments: OwnerAssessmentItem[];
};

export type OwnerAssessmentsData = {
  stats: OwnerAssessmentStats;
  courses: OwnerAssessmentCourse[];
  policies: {
    target_points: number;
    pass_points: number;
    assignment_count: number;
  };
};

function numberValue(value: unknown): number {
  const number = Number(value ?? 0);
  return Number.isFinite(number) ? number : 0;
}

function numberOrNull(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function textOrNull(value: unknown): string | null {
  return value === null || value === undefined || value === ""
    ? null
    : String(value);
}

export async function fetchOwnerAssessments(
  track: string,
  level: string,
): Promise<OwnerAssessmentsData> {
  const [result, policyRows] = await Promise.all([
    getSupabaseClient().rpc("owner_assessment_overview", {
      p_track: track === "all" ? null : track,
      p_level: level === "all" ? null : Number(level),
    }),
    fetchAcademicPolicies(),
  ]);

  const { data, error } = result;

  if (error) throw new Error("تعذّر تحميل تقرير التقييمات.");

  const raw = data as {
    ok?: boolean;
    error?: string;
    data?: Record<string, unknown>;
  } | null;

  if (raw?.ok === false) {
    throw new Error(
      raw.error === "not_allowed"
        ? "هذه الصفحة للمالك فقط."
        : "تعذّر تحميل تقرير التقييمات.",
    );
  }

  const policyValues = academicPoliciesFromRows(policyRows);
  const payload = (raw?.data ?? {}) as Record<string, unknown>;
  const stats = (payload.stats ?? {}) as Record<string, unknown>;
  const courses = Array.isArray(payload.courses)
    ? (payload.courses as Array<Record<string, unknown>>)
    : [];

  return {
    policies: {
      target_points: policyValues.course_target_points,
      pass_points: policyValues.course_pass_points,
      assignment_count: policyValues.assignment_count_cap,
    },
    stats: {
      courses: numberValue(stats.courses),
      exams_total: numberValue(stats.exams_total),
      exams_published: numberValue(stats.exams_published),
      assignments_total: numberValue(stats.assignments_total),
      assignments_published: numberValue(stats.assignments_published),
      compliant_courses: numberValue(stats.compliant_courses),
      attempts: numberValue(stats.attempts),
      pending_essays: numberValue(stats.pending_essays),
      pending_attempts: numberValue(stats.pending_attempts),
      last_submission_at: textOrNull(stats.last_submission_at),
    },
    courses: courses.map((course) => ({
      id: numberValue(course.id),
      title: String(course.title ?? ""),
      code: String(course.code ?? ""),
      track: String(course.track ?? ""),
      level: numberOrNull(course.level),
      archived: course.archived === true,
      teacher_name: textOrNull(course.teacher_name),
      exams_total: numberValue(course.exams_total),
      exams_published: numberValue(course.exams_published),
      assignments_total: numberValue(course.assignments_total),
      assignments_published: numberValue(course.assignments_published),
      assignment_points: numberValue(course.assignment_points),
      attempts_total: numberValue(course.attempts_total),
      pending_essays: numberValue(course.pending_essays),
      pending_attempts: numberValue(course.pending_attempts),
      last_submission_at: textOrNull(course.last_submission_at),
      compliant:
        course.compliant === null || course.compliant === undefined
          ? null
          : course.compliant === true,
      assessments: Array.isArray(course.assessments)
        ? (course.assessments as Array<Record<string, unknown>>).map(
            (assessment) => ({
              id: numberValue(assessment.id),
              title: String(assessment.title ?? ""),
              audience:
                assessment.audience === "other" ? "other" : "bachelor",
              exam_kind: String(assessment.exam_kind ?? "exam"),
              is_published: assessment.is_published === true,
              target_points: numberOrNull(assessment.target_points),
              question_count: numberValue(assessment.question_count),
              total_points: numberValue(assessment.total_points),
              attempts_count: numberValue(assessment.attempts_count),
              pending_essays: numberValue(assessment.pending_essays),
              last_submission_at: textOrNull(assessment.last_submission_at),
            }),
          )
        : [],
    })),
  };
}
