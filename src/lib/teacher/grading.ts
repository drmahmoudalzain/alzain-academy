import { getSupabaseClient } from "@/lib/supabase";

export type GradingQueueItem = {
  attempt_id: number;
  exam_id: number;
  exam_title: string;
  exam_kind: string;
  audience: "bachelor" | "other";
  course_id: number;
  course_title: string;
  course_code: string;
  student_id: number;
  student_name: string;
  platform_id: string | null;
  submitted_at: string | null;
  attempt_number: number;
  status: string;
  score: number | null;
  total_points: number;
  essay_count: number;
  pending_essays: number;
};

export type GradingEssay = {
  answer_id: number | null;
  question_id: number;
  question_text: string;
  max_points: number;
  points: number | null;
  feedback: string | null;
  answer_text: string | null;
  position: number;
};

export type GradingDetail = {
  attempt: {
    id: number;
    attempt_number: number;
    status: string;
    score: number | null;
    started_at: string;
    submitted_at: string | null;
    graded_at: string | null;
  };
  exam: {
    id: number;
    title: string;
    exam_kind: string;
    audience: "bachelor" | "other";
    course_id: number;
    course_title: string;
    course_code: string;
    total_points: number;
    passing_score: number | null;
    show_score: boolean;
  };
  student: {
    id: number;
    name: string;
    platform_id: string | null;
  };
  essays: GradingEssay[];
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

const GRADING_ERRORS: Record<string, string> = {
  not_authenticated: "انتهت الجلسة. سجّل الدخول من جديد.",
  not_allowed: "ليست لديك صلاحية تصحيح هذا التقييم.",
  not_found: "لم يُعثر على المحاولة.",
  attempt_not_submitted: "لا يمكن تصحيح محاولة لم تُسلّم بعد.",
  question_not_found: "السؤال المقالي غير موجود في هذه المحاولة.",
  invalid_points: "الدرجة يجب أن تكون بين صفر والدرجة القصوى للسؤال.",
};

function gradingError(key: string | undefined): string {
  return GRADING_ERRORS[key ?? ""] ?? "تعذّر تنفيذ العملية. حاول مرة أخرى.";
}

export async function fetchGradingQueue(): Promise<GradingQueueItem[]> {
  const { data, error } = await getSupabaseClient().rpc(
    "teacher_list_grading_queue",
    {},
  );

  if (error) throw new Error("تعذّر تحميل قائمة التصحيح.");

  const raw = data as {
    ok?: boolean;
    error?: string;
    attempts?: Array<Record<string, unknown>>;
  } | null;

  if (raw?.ok === false) {
    throw new Error(gradingError(raw.error));
  }

  return (raw?.attempts ?? []).map((row) => ({
    attempt_id: numberValue(row.attempt_id),
    exam_id: numberValue(row.exam_id),
    exam_title: String(row.exam_title ?? ""),
    exam_kind: String(row.exam_kind ?? "exam"),
    audience: row.audience === "other" ? "other" : "bachelor",
    course_id: numberValue(row.course_id),
    course_title: String(row.course_title ?? ""),
    course_code: String(row.course_code ?? ""),
    student_id: numberValue(row.student_id),
    student_name: String(row.student_name ?? ""),
    platform_id: textOrNull(row.platform_id),
    submitted_at: textOrNull(row.submitted_at),
    attempt_number: numberValue(row.attempt_number) || 1,
    status: String(row.status ?? "submitted"),
    score: numberOrNull(row.score),
    total_points: numberValue(row.total_points),
    essay_count: numberValue(row.essay_count),
    pending_essays: numberValue(row.pending_essays),
  }));
}

export async function fetchGradingDetail(
  attemptId: number,
): Promise<GradingDetail> {
  const { data, error } = await getSupabaseClient().rpc(
    "teacher_grading_detail",
    { p_attempt_id: attemptId },
  );

  if (error) throw new Error("تعذّر تحميل المحاولة.");

  const raw = data as {
    ok?: boolean;
    error?: string;
    data?: Record<string, unknown>;
  } | null;

  if (raw?.ok === false) {
    throw new Error(gradingError(raw.error));
  }

  const payload = (raw?.data ?? {}) as Record<string, unknown>;
  const attempt = (payload.attempt ?? {}) as Record<string, unknown>;
  const exam = (payload.exam ?? {}) as Record<string, unknown>;
  const student = (payload.student ?? {}) as Record<string, unknown>;
  const essays = Array.isArray(payload.essays)
    ? (payload.essays as Array<Record<string, unknown>>)
    : [];

  return {
    attempt: {
      id: numberValue(attempt.id),
      attempt_number: numberValue(attempt.attempt_number) || 1,
      status: String(attempt.status ?? "submitted"),
      score: numberOrNull(attempt.score),
      started_at: String(attempt.started_at ?? ""),
      submitted_at: textOrNull(attempt.submitted_at),
      graded_at: textOrNull(attempt.graded_at),
    },
    exam: {
      id: numberValue(exam.id),
      title: String(exam.title ?? ""),
      exam_kind: String(exam.exam_kind ?? "exam"),
      audience: exam.audience === "other" ? "other" : "bachelor",
      course_id: numberValue(exam.course_id),
      course_title: String(exam.course_title ?? ""),
      course_code: String(exam.course_code ?? ""),
      total_points: numberValue(exam.total_points),
      passing_score: numberOrNull(exam.passing_score),
      show_score: exam.show_score !== false,
    },
    student: {
      id: numberValue(student.id),
      name: String(student.name ?? ""),
      platform_id: textOrNull(student.platform_id),
    },
    essays: essays.map((essay) => ({
      answer_id: numberOrNull(essay.answer_id),
      question_id: numberValue(essay.question_id),
      question_text: String(essay.question_text ?? ""),
      max_points: numberValue(essay.max_points),
      points: numberOrNull(essay.points),
      feedback: textOrNull(essay.feedback),
      answer_text: textOrNull(essay.answer_text),
      position: numberValue(essay.position),
    })),
  };
}

export async function gradeEssay(input: {
  attemptId: number;
  questionId: number;
  points: number;
  feedback?: string;
}): Promise<
  | { ok: true; score: number; status: string; pendingEssays: number }
  | { ok: false; error: string }
> {
  const { data, error } = await getSupabaseClient().rpc("teacher_grade_essay", {
    p_attempt_id: input.attemptId,
    p_question_id: input.questionId,
    p_points: input.points,
    p_feedback: input.feedback?.trim() || null,
  });

  if (error) return { ok: false, error: "تعذّر حفظ التصحيح." };

  const raw = data as {
    ok?: boolean;
    error?: string;
    data?: Record<string, unknown>;
  } | null;

  if (raw?.ok === false) {
    return { ok: false, error: gradingError(raw.error) };
  }

  return {
    ok: true,
    score: numberValue((raw?.data ?? {}).score),
    status: String((raw?.data ?? {}).status ?? "submitted"),
    pendingEssays: numberValue((raw?.data ?? {}).pending_essays),
  };
}
