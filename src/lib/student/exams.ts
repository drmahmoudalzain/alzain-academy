import { getSupabaseClient } from "@/lib/supabase";

export type StudentExam = {
  id: number;
  course_id: number;
  course_title: string | null;
  course_code: string | null;
  course_color: string | null;
  title: string;
  description: string | null;
  starts_at: string | null;
  ends_at: string | null;
  duration_min: number | null;
  exam_kind: string;
  questions_count: number;
  total_points: number;
  status: string;
  attempt_id: number | null;
  attempt_status: string | null;
  attempt_number: number | null;
  attempts_count: number;
  attempts_left: number;
  max_attempts: number;
  score: number | null;
  submitted_at: string | null;
};

export type StudentExamCourse = {
  id: number;
  title: string;
  code: string;
  color: string | null;
};

export type StudentExamsData = {
  stats: {
    total: number;
    completed: number;
    upcoming: number;
    open: number;
    average: number;
  };
  courses: StudentExamCourse[];
  exams: StudentExam[];
};

export type ExamAnswer = {
  choice_index: number | null;
  choice_indices: number[];
  text: string;
};

export type ExamQuestion = {
  id: number;
  type: string;
  text: string;
  options: string[];
  points: number;
  position: number;
  my_answer: ExamAnswer;
};

export type ExamTakeData = {
  attemptId: number;
  attemptStartedAt: string | null;
  exam: {
    id: number;
    title: string;
    description: string | null;
    courseTitle: string | null;
    courseCode: string | null;
    durationMin: number | null;
    questionsCount: number;
    totalPoints: number;
    showScore: boolean;
    showCorrectAnswers: boolean;
    attemptNumber: number;
    maxAttempts: number;
  };
  questions: ExamQuestion[];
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
      const text =
        record.text ?? record.label ?? record.value ?? record.name ?? "";
      return String(text);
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

export async function fetchStudentExams(): Promise<StudentExamsData> {
  const { data, error } = await getSupabaseClient().rpc("student_exams");

  if (error) {
    throw new Error("تعذّر تحميل الاختبارات.");
  }

  const raw = data as {
    ok?: boolean;
    error?: string;
    data?: Record<string, unknown>;
  } | null;

  if (raw?.ok === false) {
    throw new Error(String(raw.error || "تعذّر تحميل الاختبارات."));
  }

  const payload = (raw?.data ?? {}) as Record<string, unknown>;
  const stats = (payload.stats ?? {}) as Record<string, unknown>;
  const courses = Array.isArray(payload.courses)
    ? (payload.courses as Array<Record<string, unknown>>)
    : [];
  const exams = Array.isArray(payload.exams)
    ? (payload.exams as Array<Record<string, unknown>>)
    : [];

  return {
    stats: {
      total: numberValue(stats.total),
      completed: numberValue(stats.completed),
      upcoming: numberValue(stats.upcoming),
      open: numberValue(stats.open),
      average: numberValue(stats.average),
    },
    courses: courses.map((course) => ({
      id: numberValue(course.id),
      title: String(course.title ?? ""),
      code: String(course.code ?? ""),
      color: textOrNull(course.color),
    })),
    exams: exams.map((exam) => ({
      id: numberValue(exam.id),
      course_id: numberValue(exam.course_id),
      course_title: textOrNull(exam.course_title),
      course_code: textOrNull(exam.course_code),
      course_color: textOrNull(exam.course_color),
      title: String(exam.title ?? ""),
      description: textOrNull(exam.description),
      starts_at: textOrNull(exam.starts_at),
      ends_at: textOrNull(exam.ends_at),
      duration_min:
        exam.duration_min === null ? null : numberValue(exam.duration_min),
      exam_kind: String(exam.exam_kind ?? "exam"),
      questions_count: numberValue(exam.questions_count),
      total_points: numberValue(exam.total_points),
      status: String(exam.status ?? "upcoming"),
      attempt_id:
        exam.attempt_id === null ? null : numberValue(exam.attempt_id),
      attempt_status: textOrNull(exam.attempt_status),
      attempt_number:
        exam.attempt_number === null || exam.attempt_number === undefined
          ? null
          : numberValue(exam.attempt_number),
      attempts_count: numberValue(exam.attempts_count),
      attempts_left: numberValue(exam.attempts_left),
      max_attempts: numberValue(exam.max_attempts) || 1,
      score: exam.score === null ? null : numberValue(exam.score),
      submitted_at: textOrNull(exam.submitted_at),
    })),
  };
}

const EXAM_ERRORS: Record<string, string> = {
  not_authenticated: "انتهت الجلسة. سجّل الدخول من جديد.",
  exam_not_found: "لم يُعثر على الاختبار أو لم تعد مسجلًا في مقرره.",
  exam_not_started: "لم يبدأ موعد الاختبار بعد.",
  exam_closed: "انتهى وقت الاختبار. لا يمكن بدء محاولة جديدة.",
  attempt_closed: "أُغلقت المحاولة أو تم تسليمها مسبقًا.",
  max_attempts_reached: "استنفدت جميع محاولات هذا الاختبار.",
  attempt_expired: "انتهى وقت هذه المحاولة.",
  time_up: "انتهى وقت الاختبار. لا يمكن حفظ إجابات أو تسليم بعد الآن.",
  question_not_found: "لم يُعثر على السؤال.",
  invalid_answer: "الإجابة غير صالحة.",
};

export async function takeExam(examId: number): Promise<ExamTakeData> {
  const { data, error } = await getSupabaseClient().rpc("student_exam_take", {
    p_exam_id: examId,
  });

  if (error) {
    throw new Error("تعذّر بدء الاختبار. حاول مرة أخرى.");
  }

  const raw = data as {
    ok?: boolean;
    error?: string;
    data?: Record<string, unknown>;
  } | null;

  if (raw?.ok === false) {
    const key = String(raw.error ?? "");
    throw new Error(EXAM_ERRORS[key] ?? "تعذّر بدء الاختبار.");
  }

  const payload = (raw?.data ?? {}) as Record<string, unknown>;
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
      durationMin:
        exam.duration_min === null ? null : numberValue(exam.duration_min),
      questionsCount: numberValue(exam.questions_count),
      totalPoints: numberValue(exam.total_points),
      showScore: exam.show_score !== false,
      showCorrectAnswers: exam.show_correct_answers !== false,
      attemptNumber: numberValue(payload.attempt_number) || 1,
      maxAttempts: numberValue(payload.max_attempts) || 1,
    },
    questions: questions.map((question) => ({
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

export async function saveExamAnswer(
  attemptId: number,
  questionId: number,
  answer: ExamAnswer,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { data, error } = await getSupabaseClient().rpc(
    "student_exam_save_answer",
    {
      p_attempt_id: attemptId,
      p_question_id: questionId,
      p_choice_index: answer.choice_index ?? undefined,
      p_choice_indices:
        answer.choice_indices.length > 0 ? answer.choice_indices : undefined,
      p_text: answer.text || undefined,
    },
  );

  if (error) {
    return { ok: false, error: "تعذّر حفظ الإجابة." };
  }

  const raw = data as { ok?: boolean; error?: string } | null;
  if (raw?.ok === false) {
    const key = String(raw.error ?? "");
    return {
      ok: false,
      error: EXAM_ERRORS[key] ?? "تعذّر حفظ الإجابة.",
    };
  }

  return { ok: true };
}

export async function submitExam(
  attemptId: number,
): Promise<{ ok: true; score: number } | { ok: false; error: string }> {
  const { data, error } = await getSupabaseClient().rpc(
    "student_exam_submit",
    { p_attempt_id: attemptId },
  );

  if (error) {
    return { ok: false, error: "تعذّر تسليم الاختبار. حاول مرة أخرى." };
  }

  const raw = data as {
    ok?: boolean;
    error?: string;
    data?: Record<string, unknown>;
  } | null;

  if (raw?.ok === false) {
    const key = String(raw.error ?? "");
    return {
      ok: false,
      error: EXAM_ERRORS[key] ?? "تعذّر تسليم الاختبار.",
    };
  }

  return {
    ok: true,
    score: numberValue((raw?.data ?? {}).score),
  };
}
