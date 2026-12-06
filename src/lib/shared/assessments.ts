import { getSupabaseClient } from "@/lib/supabase";

export type QuestionType = "mcq" | "multi" | "truefalse" | "essay";

export type AssessmentQuestion = {
  id: number;
  type: QuestionType;
  text: string;
  options: string[];
  correct_index: number | null;
  correct_indices: number[];
  points: number;
  position: number;
};

export type AssessmentDetail = {
  id: number;
  course_id: number;
  title: string;
  description: string | null;
  audience: "bachelor" | "other";
  exam_kind: string;
  target_points: number | null;
  starts_at: string | null;
  ends_at: string | null;
  duration_min: number | null;
  is_published: boolean;
  lecture_id: number | null;
  lecture_title: string | null;
  max_attempts: number;
  show_score: boolean;
  show_correct_answers: boolean;
  shuffle_questions: boolean;
  shuffle_options: boolean;
  passing_score: number | null;
  question_count: number;
  total_points: number;
  attempt_count: number;
  questions: AssessmentQuestion[];
};

export type AssessmentCourse = {
  id: number;
  code: string;
  title: string;
  track: string;
  level: number | null;
  archived: boolean;
};

export type AssessmentSummary = {
  id: number;
  course_id: number;
  title: string;
  description: string | null;
  audience: "bachelor" | "other";
  exam_kind: string;
  target_points: number | null;
  starts_at: string | null;
  ends_at: string | null;
  duration_min: number | null;
  is_published: boolean;
  lecture_id: number | null;
  lecture_title: string | null;
  max_attempts: number;
  show_score: boolean;
  show_correct_answers: boolean;
  shuffle_questions: boolean;
  shuffle_options: boolean;
  passing_score: number | null;
  created_at: string;
  question_count: number;
  total_points: number;
  attempt_count: number;
};

export type ActionResult<T = undefined> =
  | ({ ok: true } & (T extends undefined ? Record<string, never> : T))
  | { ok: false; error: string };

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

function normalizeOptions(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => {
    if (item && typeof item === "object") {
      const record = item as Record<string, unknown>;
      return String(record.text ?? record.label ?? record.value ?? "");
    }
    return String(item ?? "");
  });
}

function normalizeIndices(value: unknown): number[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => Number(item))
    .filter((item) => Number.isInteger(item) && item >= 0);
}

function normalizeQuestion(row: Record<string, unknown>): AssessmentQuestion {
  const type = String(row.type ?? "mcq") as QuestionType;
  return {
    id: numberValue(row.id),
    type: ["mcq", "multi", "truefalse", "essay"].includes(type)
      ? type
      : "mcq",
    text: String(row.text ?? ""),
    options: normalizeOptions(row.options),
    correct_index: numberOrNull(row.correct_index),
    correct_indices: normalizeIndices(row.correct_indices),
    points: numberValue(row.points),
    position: numberValue(row.position),
  };
}

function unwrapAssessment(data: unknown): Record<string, unknown> {
  const raw = data as {
    ok?: boolean;
    error?: string;
    assessment?: Record<string, unknown>;
  } | null;

  if (raw?.ok === false) {
    throw new Error(assessmentError(raw.error));
  }
  if (!raw?.assessment) {
    throw new Error("لم يُعثر على التقييم.");
  }
  return raw.assessment;
}

function assessmentError(key: string | undefined): string {
  const messages: Record<string, string> = {
    not_authenticated: "انتهت الجلسة. سجّل الدخول من جديد.",
    not_allowed: "ليست لديك صلاحية إدارة هذا المقرر.",
    not_found: "لم يُعثر على التقييم.",
    question_not_found: "لم يُعثر على السؤال.",
    title_required: "عنوان التقييم مطلوب.",
    text_required: "نص السؤال مطلوب.",
    invalid_points: "درجة السؤال يجب أن تكون أكبر من صفر.",
    points_exceeded: "مجموع نقاط الواجب سيتجاوز 30.",
    bad_type: "نوع السؤال غير صالح.",
    bad_options: "أضف خيارين صالحين على الأقل.",
    bad_correct_index: "حدد إجابة صحيحة من الخيارات.",
    bad_correct_indices: "حدد إجابة صحيحة واحدة على الأقل.",
    bad_truefalse: "سؤال صح/خطأ يحتاج إجابة صحيحة.",
    invalid_window: "وقت البداية يجب أن يسبق وقت النهاية.",
    invalid_duration: "المدة غير صالحة.",
    invalid_max_attempts: "عدد المحاولات يجب أن يكون بين 1 و20.",
    invalid_passing_score: "درجة النجاح يجب ألا تكون سالبة.",
    lecture_not_found: "المحاضرة غير موجودة.",
    lecture_course_mismatch: "المحاضرة لا تنتمي إلى هذا المقرر.",
    no_questions: "أضف سؤالًا واحدًا على الأقل قبل النشر.",
    target_points_mismatch: "يجب أن يكون مجموع نقاط الواجب 30 قبل النشر.",
    has_attempts: "لا يمكن حذف تقييم له محاولات.",
    unsupported_track: "مسار المقرر غير مدعوم.",
    audience_mismatch: "جمهور التقييم لا يطابق مسار المقرر.",
    course_not_found: "المقرر غير موجود.",
  };
  return messages[key ?? ""] ?? "تعذّر تنفيذ العملية. حاول مرة أخرى.";
}

export async function fetchAssessmentDetail(
  examId: number,
): Promise<AssessmentDetail> {
  const { data, error } = await getSupabaseClient().rpc("assessment_detail", {
    p_exam_id: examId,
  });
  if (error) throw new Error("تعذّر تحميل التقييم.");

  const raw = unwrapAssessment(data);
  const questions = Array.isArray(raw.questions)
    ? (raw.questions as Array<Record<string, unknown>>)
    : [];

  return {
    id: numberValue(raw.id),
    course_id: numberValue(raw.course_id),
    title: String(raw.title ?? ""),
    description: textOrNull(raw.description),
    audience: raw.audience === "other" ? "other" : "bachelor",
    exam_kind: String(raw.exam_kind ?? "exam"),
    target_points: numberOrNull(raw.target_points),
    starts_at: textOrNull(raw.starts_at),
    ends_at: textOrNull(raw.ends_at),
    duration_min: numberOrNull(raw.duration_min),
    is_published: raw.is_published === true,
    lecture_id: numberOrNull(raw.lecture_id),
    lecture_title: textOrNull(raw.lecture_title),
    max_attempts: numberValue(raw.max_attempts) || 1,
    show_score: raw.show_score !== false,
    show_correct_answers: raw.show_correct_answers !== false,
    shuffle_questions: raw.shuffle_questions === true,
    shuffle_options: raw.shuffle_options === true,
    passing_score: numberOrNull(raw.passing_score),
    question_count: numberValue(raw.question_count),
    total_points: numberValue(raw.total_points),
    attempt_count: numberValue(raw.attempt_count),
    questions: questions
      .map(normalizeQuestion)
      .sort((a, b) => a.position - b.position || a.id - b.id),
  };
}

export async function saveAssessmentQuestion(input: {
  examId: number;
  questionId: number | null;
  type: QuestionType;
  text: string;
  options: string[];
  correctIndex: number | null;
  correctIndices: number[];
  points: number;
  position: number | null;
}): Promise<
  { ok: true; questionId: number; totalPoints: number } | { ok: false; error: string }
> {
  const options =
    input.type === "essay"
      ? null
      : input.type === "truefalse" && input.options.length < 2
        ? ["صح", "خطأ"]
        : input.options;

  const { data, error } = await getSupabaseClient().rpc(
    "assessment_save_question",
    {
      p_exam_id: input.examId,
      p_text: input.text,
      p_question_id: input.questionId,
      p_type: input.type,
      p_options: options,
      p_correct_index: input.type === "multi" ? null : input.correctIndex,
      p_correct_indices:
        input.type === "multi" ? input.correctIndices : null,
      p_points: input.points,
      p_position: input.position,
    },
  );

  if (error) return { ok: false, error: "تعذّر حفظ السؤال." };

  const raw = data as {
    ok?: boolean;
    error?: string;
    question_id?: number;
    total_points?: number;
  } | null;

  if (raw?.ok === false) {
    return { ok: false, error: assessmentError(raw.error) };
  }

  return {
    ok: true,
    questionId: numberValue(raw?.question_id),
    totalPoints: numberValue(raw?.total_points),
  };
}

export async function deleteAssessmentQuestion(
  questionId: number,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { data, error } = await getSupabaseClient().rpc(
    "assessment_delete_question",
    { p_question_id: questionId },
  );
  if (error) return { ok: false, error: "تعذّر حذف السؤال." };

  const raw = data as { ok?: boolean; error?: string } | null;
  if (raw?.ok === false) {
    return { ok: false, error: assessmentError(raw.error) };
  }
  return { ok: true };
}

export async function reorderAssessmentQuestions(
  examId: number,
  questionIds: number[],
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { data, error } = await getSupabaseClient().rpc(
    "assessment_reorder_questions",
    { p_exam_id: examId, p_question_ids: questionIds },
  );
  if (error) return { ok: false, error: "تعذّر إعادة ترتيب الأسئلة." };

  const raw = data as { ok?: boolean; error?: string } | null;
  if (raw?.ok === false) {
    return { ok: false, error: assessmentError(raw.error) };
  }
  return { ok: true };
}

export async function fetchAssessmentCourses(): Promise<AssessmentCourse[]> {
  const { data, error } = await getSupabaseClient()
    .from("courses")
    .select("id, code, title, track, level, archived")
    .eq("archived", false)
    .order("code");

  if (error) throw new Error("تعذّر تحميل المقررات.");

  return (data ?? []).map((course) => ({
    id: numberValue(course.id),
    code: String(course.code ?? ""),
    title: String(course.title ?? ""),
    track: String(course.track ?? ""),
    level: numberOrNull(course.level),
    archived: course.archived === true,
  }));
}

export async function fetchAssessments(
  courseId: number,
): Promise<AssessmentSummary[]> {
  const { data, error } = await getSupabaseClient().rpc("assessment_list", {
    p_course_id: courseId,
  });
  if (error) throw new Error("تعذّر تحميل التقييمات.");

  const raw = data as {
    ok?: boolean;
    error?: string;
    assessments?: Array<Record<string, unknown>>;
  } | null;
  if (raw?.ok === false) {
    throw new Error(assessmentError(raw.error));
  }

  return (raw?.assessments ?? []).map((row) => ({
    id: numberValue(row.id),
    course_id: numberValue(row.course_id),
    title: String(row.title ?? ""),
    description: textOrNull(row.description),
    audience: row.audience === "other" ? "other" : "bachelor",
    exam_kind: String(row.exam_kind ?? "assignment"),
    target_points: numberOrNull(row.target_points),
    starts_at: textOrNull(row.starts_at),
    ends_at: textOrNull(row.ends_at),
    duration_min: numberOrNull(row.duration_min),
    is_published: row.is_published === true,
    lecture_id: numberOrNull(row.lecture_id),
    lecture_title: textOrNull(row.lecture_title),
    max_attempts: numberValue(row.max_attempts) || 1,
    show_score: row.show_score !== false,
    show_correct_answers: row.show_correct_answers !== false,
    shuffle_questions: row.shuffle_questions === true,
    shuffle_options: row.shuffle_options === true,
    passing_score: numberOrNull(row.passing_score),
    created_at: String(row.created_at ?? ""),
    question_count: numberValue(row.question_count),
    total_points: numberValue(row.total_points),
    attempt_count: numberValue(row.attempt_count),
  }));
}

export async function createAssessment(input: {
  courseId: number;
  title: string;
  description?: string;
  startsAt?: string | null;
  endsAt?: string | null;
  durationMin?: number | null;
  lectureId?: number | null;
  maxAttempts?: number;
  showScore?: boolean;
  showCorrectAnswers?: boolean;
  shuffleQuestions?: boolean;
  shuffleOptions?: boolean;
  passingScore?: number | null;
}): Promise<{ ok: true; id: number } | { ok: false; error: string }> {
  const { data, error } = await getSupabaseClient().rpc("assessment_create", {
    p_course_id: input.courseId,
    p_title: input.title,
    p_description: input.description ?? "",
    p_starts_at: input.startsAt ?? null,
    p_ends_at: input.endsAt ?? null,
    p_duration_min: input.durationMin ?? null,
    p_lecture_id: input.lectureId ?? null,
    p_audience: null,
    p_max_attempts: input.maxAttempts ?? 1,
    p_show_score: input.showScore ?? true,
    p_show_correct_answers: input.showCorrectAnswers ?? true,
    p_shuffle_questions: input.shuffleQuestions ?? false,
    p_shuffle_options: input.shuffleOptions ?? false,
    p_passing_score: input.passingScore ?? null,
  });
  if (error) return { ok: false, error: "تعذّر إنشاء التقييم." };

  const raw = data as {
    ok?: boolean;
    error?: string;
    data?: { id?: number };
  } | null;
  if (raw?.ok === false) {
    return { ok: false, error: assessmentError(raw.error) };
  }

  return { ok: true, id: numberValue(raw?.data?.id) };
}

export async function updateAssessment(input: {
  examId: number;
  title: string;
  description?: string;
  startsAt?: string | null;
  endsAt?: string | null;
  durationMin?: number | null;
  lectureId?: number | null;
  maxAttempts?: number;
  showScore?: boolean;
  showCorrectAnswers?: boolean;
  shuffleQuestions?: boolean;
  shuffleOptions?: boolean;
  passingScore?: number | null;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const { data, error } = await getSupabaseClient().rpc("assessment_update", {
    p_exam_id: input.examId,
    p_title: input.title,
    p_description: input.description ?? "",
    p_starts_at: input.startsAt ?? null,
    p_ends_at: input.endsAt ?? null,
    p_duration_min: input.durationMin ?? null,
    p_lecture_id: input.lectureId ?? null,
    p_max_attempts: input.maxAttempts ?? 1,
    p_show_score: input.showScore ?? true,
    p_show_correct_answers: input.showCorrectAnswers ?? true,
    p_shuffle_questions: input.shuffleQuestions ?? false,
    p_shuffle_options: input.shuffleOptions ?? false,
    p_passing_score: input.passingScore ?? null,
  });
  if (error) return { ok: false, error: "تعذّر حفظ الإعدادات." };

  const raw = data as { ok?: boolean; error?: string } | null;
  if (raw?.ok === false) {
    return { ok: false, error: assessmentError(raw.error) };
  }
  return { ok: true };
}

export async function forceDeleteAssessment(
  examId: number,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { data, error } = await getSupabaseClient().rpc(
    "assessment_force_delete",
    { p_exam_id: examId },
  );
  if (error) return { ok: false, error: "تعذّر حذف التقييم مع بياناته." };

  const raw = data as { ok?: boolean; error?: string } | null;
  if (raw?.ok === false) {
    return { ok: false, error: assessmentError(raw.error) };
  }
  return { ok: true };
}

export async function setAssessmentPublished(
  examId: number,
  published: boolean,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { data, error } = await getSupabaseClient().rpc(
    "assessment_set_published",
    { p_exam_id: examId, p_published: published },
  );
  if (error) return { ok: false, error: "تعذّر تحديث حالة النشر." };

  const raw = data as { ok?: boolean; error?: string } | null;
  if (raw?.ok === false) {
    return { ok: false, error: assessmentError(raw.error) };
  }
  return { ok: true };
}

export async function deleteAssessment(
  examId: number,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { data, error } = await getSupabaseClient().rpc("assessment_delete", {
    p_exam_id: examId,
  });
  if (error) return { ok: false, error: "تعذّر حذف التقييم." };

  const raw = data as { ok?: boolean; error?: string } | null;
  if (raw?.ok === false) {
    return { ok: false, error: assessmentError(raw.error) };
  }
  return { ok: true };
}
