import { getSupabaseClient } from "@/lib/supabase";
import type {
  ExamAnswer,
  ExamQuestion,
  ExamTakeData,
} from "@/lib/student/exams";

export type StudentAssignmentQuiz = {
  id: number;
  course_id: number;
  course_title: string | null;
  course_code: string | null;
  course_color: string | null;
  title: string;
  description: string | null;
  target_points: number | null;
  question_count: number;
  total_points: number;
  course_quiz_count: number;
  attempt_id: number | null;
  attempt_status: string | null;
  score: number | null;
  submitted_at: string | null;
};

export type StudentAssignmentsData = {
  stats: {
    total: number;
    completed: number;
    pending: number;
  };
  quizzes: StudentAssignmentQuiz[];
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

function normalizeOptions(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => {
    if (item && typeof item === "object") {
      const record = item as Record<string, unknown>;
      return String(record.text ?? record.label ?? record.value ?? "");
    }
    return item === null || item === undefined ? "" : String(item);
  });
}

function normalizeAnswer(value: unknown): ExamAnswer {
  const record =
    value && typeof value === "object"
      ? (value as Record<string, unknown>)
      : {};

  return {
    choice_index:
      record.choice_index === null || record.choice_index === undefined
        ? null
        : Number(record.choice_index),
    choice_indices: Array.isArray(record.choice_indices)
      ? record.choice_indices
          .map((item) => Number(item))
          .filter((item) => Number.isInteger(item))
      : [],
    text: record.text === null || record.text === undefined ? "" : String(record.text),
  };
}

const ASSIGNMENT_ERRORS: Record<string, string> = {
  not_authenticated: "انتهت الجلسة. سجّل الدخول من جديد.",
  not_allowed: "هذه الصفحة مخصصة لمسارات غير البكالوريوس.",
  exam_not_found: "لم يُعثر على الواجب أو لم تعد مسجلًا في مقره.",
  attempt_closed: "أُغلقت المحاولة أو تم تسليمها مسبقًا.",
  already_submitted: "تم تسليم هذا الواجب مسبقًا.",
  time_up: "انتهى وقت الواجب.",
};

export async function fetchStudentAssignments(): Promise<StudentAssignmentsData> {
  const { data, error } = await getSupabaseClient().rpc(
    "student_assignment_quizzes",
  );

  if (error) throw new Error("تعذّر تحميل الواجبات.");

  const raw = data as {
    ok?: boolean;
    error?: string;
    data?: {
      stats?: Record<string, unknown>;
      assignments?: Array<Record<string, unknown>>;
    };
  } | null;

  if (raw?.ok === false) {
    throw new Error(ASSIGNMENT_ERRORS[String(raw.error ?? "")] ?? "تعذّر تحميل الواجبات.");
  }

  const payload = raw?.data ?? {};
  const stats = payload.stats ?? {};
  const rows = Array.isArray(payload.assignments) ? payload.assignments : [];

  return {
    stats: {
      total: numberValue(stats.total),
      completed: numberValue(stats.completed),
      pending: numberValue(stats.pending),
    },
    quizzes: rows.map((row) => ({
      id: numberValue(row.id),
      course_id: numberValue(row.course_id),
      course_title: textOrNull(row.course_title),
      course_code: textOrNull(row.course_code),
      course_color: textOrNull(row.course_color),
      title: String(row.title ?? ""),
      description: textOrNull(row.description),
      target_points:
        row.target_points === null ? null : numberValue(row.target_points),
      question_count: numberValue(row.question_count),
      total_points: numberValue(row.total_points),
      course_quiz_count: numberValue(row.course_quiz_count),
      attempt_id:
        row.attempt_id === null ? null : numberValue(row.attempt_id),
      attempt_status: textOrNull(row.attempt_status),
      score: row.score === null ? null : numberValue(row.score),
      submitted_at: textOrNull(row.submitted_at),
    })),
  };
}

export async function takeAssignment(
  examId: number,
): Promise<ExamTakeData> {
  const { data, error } = await getSupabaseClient().rpc(
    "student_assignment_take",
    { p_exam_id: examId },
  );

  if (error) throw new Error("تعذّر بدء الواجب. حاول مرة أخرى.");

  const raw = data as {
    ok?: boolean;
    error?: string;
    data?: Record<string, unknown>;
  } | null;

  if (raw?.ok === false) {
    const key = String(raw.error ?? "");
    throw new Error(ASSIGNMENT_ERRORS[key] ?? "تعذّر بدء الواجب.");
  }

  const payload = raw?.data ?? {};
  const exam = (payload.exam ?? {}) as Record<string, unknown>;
  const questions = Array.isArray(payload.questions)
    ? (payload.questions as Array<Record<string, unknown>>)
    : [];

  return {
    attemptId: numberValue(payload.attempt_id),
    attemptStartedAt: textOrNull(payload.attempt_started_at),
    exam: {
      id: numberValue(exam.id),
      title: String(exam.title ?? ""),
      description: textOrNull(exam.description),
      courseTitle: textOrNull(exam.course_title),
      courseCode: textOrNull(exam.course_code),
      durationMin: null,
      questionsCount: numberValue(exam.questions_count),
      totalPoints: numberValue(exam.total_points),
      showScore: true,
      showCorrectAnswers: true,
      attemptNumber: 1,
      maxAttempts: 1,
    },
    questions: questions.map<ExamQuestion>((question) => ({
      id: numberValue(question.id),
      type: String(question.type ?? "mcq"),
      text: String(question.text ?? ""),
      options: normalizeOptions(question.options),
      points: numberValue(question.points),
      position: numberValue(question.position),
      my_answer: normalizeAnswer(question.my_answer),
    })),
  };
}

export async function saveAssignmentAnswer(
  attemptId: number,
  questionId: number,
  answer: ExamAnswer,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { data, error } = await getSupabaseClient().rpc(
    "student_assignment_save_answer",
    {
      p_attempt_id: attemptId,
      p_question_id: questionId,
      p_choice_index: answer.choice_index ?? undefined,
      p_choice_indices:
        answer.choice_indices.length > 0 ? answer.choice_indices : undefined,
      p_text: answer.text || undefined,
    },
  );

  if (error) return { ok: false, error: "تعذّر حفظ الإجابة." };

  const raw = data as { ok?: boolean; error?: string } | null;
  if (raw?.ok === false) {
    const key = String(raw.error ?? "");
    return {
      ok: false,
      error: ASSIGNMENT_ERRORS[key] ?? "تعذّر حفظ الإجابة.",
    };
  }

  return { ok: true };
}

export async function submitAssignment(
  attemptId: number,
): Promise<{ ok: true; score: number } | { ok: false; error: string }> {
  const { data, error } = await getSupabaseClient().rpc(
    "student_assignment_quiz_submit",
    { p_attempt_id: attemptId },
  );

  if (error) return { ok: false, error: "تعذّر تسليم الواجب. حاول مرة أخرى." };

  const raw = data as {
    ok?: boolean;
    error?: string;
    data?: Record<string, unknown>;
  } | null;

  if (raw?.ok === false) {
    const key = String(raw.error ?? "");
    return {
      ok: false,
      error: ASSIGNMENT_ERRORS[key] ?? "تعذّر تسليم الواجب.",
    };
  }

  return {
    ok: true,
    score: numberValue((raw?.data ?? {}).score),
  };
}
