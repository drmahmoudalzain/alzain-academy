import { getSupabaseClient } from "@/lib/supabase";

export type ReviewQueueItem = {
  id: number;
  title: string;
  status: string;
  anonymized_file: string | null;
  round: number | null;
  assigned_at: string | null;
  decision_deadline_at: string | null;
  revision_deadline_at: string | null;
  final_status: string | null;
};

export type ReviewerCandidate = {
  id: number;
  name: string;
  position: string | null;
  academic_rank: string | null;
  specialization: string | null;
};

export type ReviewerAssignment = {
  publication_id: number;
  round: number;
  decision_deadline_at: string | null;
  decided: boolean;
};

export type ReviewBlob = {
  title: string;
  abstract_ar: string | null;
  abstract_en: string | null;
  file: string | null;
  axes: string[];
};

export const SCORE_AXES = [
  "originality",
  "methodology",
  "documentation",
  "analysis",
  "writing",
] as const;

export const AXIS_LABELS: Record<string, string> = {
  originality: "الأصالة",
  methodology: "المنهجية",
  documentation: "التوثيق",
  analysis: "التحليل",
  writing: "الصياغة",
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

function unwrap(data: unknown): Record<string, unknown> {
  const raw = data as {
    ok?: boolean;
    error?: string;
    data?: Record<string, unknown>;
  } | null;

  if (raw?.ok === false) {
    throw new Error(String(raw.error || "تعذّر تنفيذ العملية."));
  }

  return (raw?.data ?? {}) as Record<string, unknown>;
}

export async function fetchReviewQueue(): Promise<ReviewQueueItem[]> {
  const { data, error } = await getSupabaseClient().rpc(
    "management_publication_review_queue",
  );

  if (error) {
    throw new Error("تعذّر تحميل قائمة التحكيم.");
  }

  const payload = unwrap(data);
  const rows = Array.isArray(payload)
    ? payload
    : Array.isArray(payload.data)
      ? payload.data
      : [];

  return (rows as Array<Record<string, unknown>>).map((row) => ({
    id: numberValue(row.id),
    title: String(row.title ?? ""),
    status: String(row.status ?? "submitted"),
    anonymized_file: textOrNull(row.anonymized_file),
    round: row.round === null ? null : numberValue(row.round),
    assigned_at: textOrNull(row.assigned_at),
    decision_deadline_at: textOrNull(row.decision_deadline_at),
    revision_deadline_at: textOrNull(row.revision_deadline_at),
    final_status: textOrNull(row.final_status),
  }));
}

export async function fetchReviewerCandidates(): Promise<
  ReviewerCandidate[]
> {
  const { data, error } = await getSupabaseClient().rpc(
    "management_publication_reviewer_candidates",
  );

  if (error) {
    throw new Error("تعذّر تحميل المحكّمين.");
  }

  const payload = unwrap(data);
  const rows = Array.isArray(payload)
    ? payload
    : Array.isArray(payload.data)
      ? payload.data
      : [];

  return (rows as Array<Record<string, unknown>>).map((row) => ({
    id: numberValue(row.id),
    name: String(row.name ?? ""),
    position: textOrNull(row.position),
    academic_rank: textOrNull(row.academic_rank),
    specialization: textOrNull(row.specialization),
  }));
}

export async function fetchReviewerAssignments(): Promise<
  ReviewerAssignment[]
> {
  const { data, error } = await getSupabaseClient().rpc(
    "reviewer_publication_assignments",
  );

  if (error) {
    throw new Error("تعذّر تحميل مهام التحكيم.");
  }

  const payload = unwrap(data);
  const rows = Array.isArray(payload)
    ? payload
    : Array.isArray(payload.data)
      ? payload.data
      : [];

  return (rows as Array<Record<string, unknown>>).map((row) => ({
    publication_id: numberValue(row.publication_id),
    round: numberValue(row.round),
    decision_deadline_at: textOrNull(row.decision_deadline_at),
    decided: row.decided === true,
  }));
}

export async function fetchReviewBlob(
  publicationId: number,
): Promise<ReviewBlob> {
  const { data, error } = await getSupabaseClient().rpc(
    "reviewer_publication_blob",
    { p_publication_id: publicationId },
  );

  if (error) {
    throw new Error("تعذّر تحميل ملف التحكيم.");
  }

  const payload = unwrap(data);

  return {
    title: String(payload.title ?? ""),
    abstract_ar: textOrNull(payload.abstract_ar),
    abstract_en: textOrNull(payload.abstract_en),
    file: textOrNull(payload.file),
    axes: Array.isArray(payload.axes)
      ? payload.axes.map((axis) => String(axis))
      : [...SCORE_AXES],
  };
}

const ASSIGN_ERRORS: Record<string, string> = {
  not_allowed: "ليست لديك صلاحية إدارة التحكيم.",
  publication_required: "البحث مطلوب.",
  reviewers_required: "اختر محكّمين اثنين.",
  distinct_reviewers_required: "يجب اختيار محكّمين مختلفين.",
  publication_not_found: "لم يُعثر على البحث.",
  reviewer_cannot_be_author: "لا يمكن إسناد البحث إلى مؤلفه.",
  anonymized_file_required: "ملف التحكيم المجهول غير معيّن لهذا البحث.",
  reviewer_credentials_required: "أحد المحكّمين بلا مؤهلات تحكيم مسجلة.",
  reviewer_not_eligible: "أحد المحكّمين غير مؤهل (أستاذ نشط).",
};

export async function assignReviewers(
  publicationId: number,
  reviewer1: number,
  reviewer2: number,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { data, error } = await getSupabaseClient().rpc(
    "management_assign_publication_reviewers",
    {
      p_publication_id: publicationId,
      p_reviewer1: reviewer1,
      p_reviewer2: reviewer2,
    },
  );

  if (error) {
    return { ok: false, error: "تعذّر إسناد المحكّمين. حاول مرة أخرى." };
  }

  const raw = data as { ok?: boolean; error?: string } | null;
  if (raw?.ok === false) {
    const key = String(raw.error ?? "");
    return {
      ok: false,
      error:
        ASSIGN_ERRORS[key] ?? "تعذّر إسناد المحكّمين. تحقّق من البيانات.",
    };
  }

  return { ok: true };
}

export async function setAnonymizedFile(
  publicationId: number,
  file: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { data, error } = await getSupabaseClient().rpc(
    "management_set_publication_anonymized_file",
    { p_publication_id: publicationId, p_file: file },
  );

  if (error) {
    return { ok: false, error: "تعذّر حفظ ملف التحكيم." };
  }

  const raw = data as { ok?: boolean; error?: string } | null;
  if (raw?.ok === false) {
    return {
      ok: false,
      error: String(raw.error || "تعذّر حفظ ملف التحكيم."),
    };
  }

  return { ok: true };
}

export async function recordReviewDecision(input: {
  publicationId: number;
  scores: Record<string, number>;
  recommendation: string;
  notes: string;
}): Promise<{ ok: true; final: boolean } | { ok: false; error: string }> {
  const { data, error } = await getSupabaseClient().rpc(
    "reviewer_record_publication_decision",
    {
      p_publication_id: input.publicationId,
      p_scores: input.scores,
      p_recommendation: input.recommendation,
      p_notes: input.notes,
    },
  );

  if (error) {
    return { ok: false, error: "تعذّر حفظ قرار التحكيم. حاول مرة أخرى." };
  }

  const raw = data as {
    ok?: boolean;
    error?: string;
    final?: boolean;
  } | null;

  if (raw?.ok === false) {
    const key = String(raw.error ?? "");
    if (key === "duplicate_decision") {
      return { ok: false, error: "سجّلت قرارك لهذا البحث مسبقًا." };
    }
    if (key === "invalid_scores") {
      return {
        ok: false,
        error: "يجب إدخال درجة من 0 إلى 10 لكل محور.",
      };
    }
    if (key === "invalid_recommendation") {
      return { ok: false, error: "التوصية غير صالحة." };
    }
    return { ok: false, error: "تعذّر حفظ قرار التحكيم." };
  }

  return { ok: true, final: raw?.final === true };
}
