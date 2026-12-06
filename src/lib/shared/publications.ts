import { getSupabaseClient } from "@/lib/supabase";

export type ReviewQueueItem = {
  id: number;
  title: string;
  status: string;
  author_name: string | null;
  manuscript_file: string | null;
  anonymized_file: string | null;
  decision_note: string | null;
  editor_note: string | null;
  published_at: string | null;
  round: number | null;
  assigned_at: string | null;
  decision_deadline_at: string | null;
  revision_deadline_at: string | null;
  final_status: string | null;
  final_total_score: number | null;
  average_recommendation: number | null;
  reviewer1_id: number | null;
  reviewer1_name: string | null;
  reviewer2_id: number | null;
  reviewer2_name: string | null;
  revision_count: number;
  last_revision_at: string | null;
  last_revision_note: string | null;
  doi: string | null;
  volume: string | null;
  issue: string | null;
  pages: string | null;
};

export type ReviewerCandidate = {
  id: number;
  name: string;
  position: string | null;
  academic_rank: string | null;
  specialization: string | null;
  verified_at: string | null;
  has_credentials: boolean;
};

export type ReviewerAssignment = {
  publication_id: number;
  round: number;
  decision_deadline_at: string | null;
  decided: boolean;
  conflict_declared: boolean;
  conflict_reason: string | null;
};

export type ReviewerConflict = {
  reviewer_id: number;
  reviewer_name: string;
  reason: string;
  created_at: string;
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
    author_name: textOrNull(row.author_name),
    manuscript_file: textOrNull(row.manuscript_file),
    anonymized_file: textOrNull(row.anonymized_file),
    decision_note: textOrNull(row.decision_note),
    editor_note: textOrNull(row.editor_note),
    published_at: textOrNull(row.published_at),
    round: row.round === null ? null : numberValue(row.round),
    assigned_at: textOrNull(row.assigned_at),
    decision_deadline_at: textOrNull(row.decision_deadline_at),
    revision_deadline_at: textOrNull(row.revision_deadline_at),
    final_status: textOrNull(row.final_status),
    final_total_score:
      row.final_total_score === null || row.final_total_score === undefined
        ? null
        : numberValue(row.final_total_score),
    average_recommendation:
      row.average_recommendation === null ||
      row.average_recommendation === undefined
        ? null
        : numberValue(row.average_recommendation),
    reviewer1_id:
      row.reviewer1_id === null || row.reviewer1_id === undefined
        ? null
        : numberValue(row.reviewer1_id),
    reviewer1_name: textOrNull(row.reviewer1_name),
    reviewer2_id:
      row.reviewer2_id === null || row.reviewer2_id === undefined
        ? null
        : numberValue(row.reviewer2_id),
    reviewer2_name: textOrNull(row.reviewer2_name),
    revision_count: numberValue(row.revision_count),
    last_revision_at: textOrNull(row.last_revision_at),
    last_revision_note: textOrNull(row.last_revision_note),
    doi: textOrNull(row.doi),
    volume: textOrNull(row.volume),
    issue: textOrNull(row.issue),
    pages: textOrNull(row.pages),
  }));
}

export async function fetchReviewerCandidates(): Promise<ReviewerCandidate[]> {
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
    verified_at: textOrNull(row.verified_at),
    has_credentials: row.has_credentials === true,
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
    conflict_declared: row.conflict_declared === true,
    conflict_reason: textOrNull(row.conflict_reason),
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

  const raw = data as { ok?: boolean; error?: string } | null;
  if (raw?.ok === false && raw.error === "conflict_declared") {
    throw new Error("أعلنت تعارض مصالح في هذا البحث، فلا يمكنك فتح ملف التحكيم.");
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
  reviewer_conflict: "أحد المحكّمين أعلن تعارض مصالح في هذا البحث.",
  invalid_deadline: "مهلة التحكيم يجب أن تكون بين 1 و180 يومًا.",
};

export async function assignReviewers(
  publicationId: number,
  reviewer1: number,
  reviewer2: number,
  deadlineDays = 30,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { data, error } = await getSupabaseClient().rpc(
    "management_assign_publication_reviewers_v2",
    {
      p_publication_id: publicationId,
      p_reviewer1: reviewer1,
      p_reviewer2: reviewer2,
      p_deadline_days: deadlineDays,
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
      error: ASSIGN_ERRORS[key] ?? "تعذّر إسناد المحكّمين. تحقّق من البيانات.",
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

export async function saveReviewerCredentials(input: {
  userId: number;
  academicRank: string;
  specialization: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const { data, error } = await getSupabaseClient().rpc(
    "management_save_publication_reviewer_credentials",
    {
      p_user_id: input.userId,
      p_academic_rank: input.academicRank,
      p_specialization: input.specialization,
    },
  );

  if (error) {
    return { ok: false, error: "تعذّر حفظ مؤهلات المحكّم." };
  }

  const raw = data as { ok?: boolean; error?: string } | null;
  if (raw?.ok !== true) {
    const key = String(raw?.error ?? "");
    if (key === "invalid_input") {
      return { ok: false, error: "الدرجة العلمية والتخصص مطلوبان." };
    }
    if (key === "user_not_found") {
      return { ok: false, error: "الأستاذ غير موجود أو غير نشط." };
    }
    if (key === "not_allowed") {
      return { ok: false, error: "هذا الإجراء متاح للمالك فقط." };
    }
    return { ok: false, error: "تعذّر حفظ مؤهلات المحكّم." };
  }

  return { ok: true };
}

export async function clearReviewerCredentials(
  userId: number,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { data, error } = await getSupabaseClient().rpc(
    "management_clear_publication_reviewer_credentials",
    { p_user_id: userId },
  );

  if (error) {
    return { ok: false, error: "تعذّر حذف مؤهلات المحكّم." };
  }

  const raw = data as { ok?: boolean; error?: string } | null;
  if (raw?.ok !== true) {
    const key = String(raw?.error ?? "");
    if (key === "not_allowed") {
      return { ok: false, error: "هذا الإجراء متاح للمالك فقط." };
    }
    if (key === "credentials_not_found") {
      return { ok: false, error: "لا توجد مؤهلات مسجلة لهذا الأستاذ." };
    }
    return { ok: false, error: "تعذّر حذف مؤهلات المحكّم." };
  }

  return { ok: true };
}

export async function fetchPublicationConflicts(
  publicationId: number,
): Promise<ReviewerConflict[]> {
  const { data, error } = await getSupabaseClient().rpc(
    "management_publication_reviewer_conflicts",
    { p_publication_id: publicationId },
  );

  if (error) {
    throw new Error("تعذّر تحميل تعارضات المصالح.");
  }

  const payload = unwrap(data);
  const rows = Array.isArray(payload)
    ? payload
    : Array.isArray(payload.data)
      ? payload.data
      : [];

  return (rows as Array<Record<string, unknown>>).map((row) => ({
    reviewer_id: numberValue(row.reviewer_id),
    reviewer_name: String(row.reviewer_name ?? ""),
    reason: String(row.reason ?? ""),
    created_at: String(row.created_at ?? ""),
  }));
}

export async function declarePublicationConflict(input: {
  publicationId: number;
  reason: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const { data, error } = await getSupabaseClient().rpc(
    "reviewer_declare_publication_conflict",
    {
      p_publication_id: input.publicationId,
      p_reason: input.reason,
    },
  );

  if (error) {
    return { ok: false, error: "تعذّر تسجيل تعارض المصالح." };
  }

  const raw = data as { ok?: boolean; error?: string } | null;
  if (raw?.ok !== true) {
    const key = String(raw?.error ?? "");
    if (key === "reason_required") {
      return { ok: false, error: "سبب تعارض المصالح مطلوب." };
    }
    if (key === "not_allowed") {
      return { ok: false, error: "لا يمكنك الإبلاغ عن تعارض في هذا البحث." };
    }
    return { ok: false, error: "تعذّر تسجيل تعارض المصالح." };
  }

  return { ok: true };
}

export type MyPublication = {
  id: number;
  title: string;
  abstract_ar: string | null;
  abstract_en: string | null;
  keywords: string | null;
  status: string;
  manuscript_file: string | null;
  editor_note: string | null;
  decision_note: string | null;
  created_at: string;
  updated_at: string;
  published_at: string | null;
  revision_count: number;
  last_revision_at: string | null;
  last_revision_note: string | null;
  doi: string | null;
  volume: string | null;
  issue: string | null;
  pages: string | null;
};

export type PublicationTimelineEvent = {
  id: number;
  action: string;
  label: string;
  status: string | null;
  note: string | null;
  actor_name: string | null;
  created_at: string;
};

export async function fetchMyPublications(): Promise<MyPublication[]> {
  const { data, error } = await getSupabaseClient().rpc(
    "publication_my_submissions",
  );

  if (error) throw new Error("تعذّر تحميل أبحاثك.");

  const raw = data as {
    ok?: boolean;
    error?: string;
    data?: Array<Record<string, unknown>>;
  } | null;

  if (raw?.ok === false) {
    throw new Error(String(raw.error || "تعذّر تحميل أبحاثك."));
  }

  return (raw?.data ?? []).map((row) => ({
    id: numberValue(row.id),
    title: String(row.title ?? ""),
    abstract_ar: textOrNull(row.abstract_ar),
    abstract_en: textOrNull(row.abstract_en),
    keywords: textOrNull(row.keywords),
    status: String(row.status ?? "submitted"),
    manuscript_file: textOrNull(row.manuscript_file),
    editor_note: textOrNull(row.editor_note),
    decision_note: textOrNull(row.decision_note),
    created_at: String(row.created_at ?? ""),
    updated_at: String(row.updated_at ?? ""),
    published_at: textOrNull(row.published_at),
    revision_count: numberValue(row.revision_count),
    last_revision_at: textOrNull(row.last_revision_at),
    last_revision_note: textOrNull(row.last_revision_note),
    doi: textOrNull(row.doi),
    volume: textOrNull(row.volume),
    issue: textOrNull(row.issue),
    pages: textOrNull(row.pages),
  }));
}

function safePublicationFileName(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[^\w.\-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(-120);
}

export async function submitPublication(input: {
  title: string;
  abstractAr?: string;
  abstractEn?: string;
  keywords?: string;
  file: File;
}): Promise<{ ok: true; id: number } | { ok: false; error: string }> {
  const supabase = getSupabaseClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  const userId = userData.user?.id;
  if (userError || !userId) {
    return { ok: false, error: "انتهت الجلسة. سجّل الدخول من جديد." };
  }
  if (input.file.size > 25 * 1024 * 1024) {
    return { ok: false, error: "حجم الملف يجب ألا يتجاوز 25 ميجابايت." };
  }

  const path = `submissions/${userId}-${Date.now()}-${
    safePublicationFileName(input.file.name) || "manuscript"
  }`;

  const { error: uploadError } = await supabase.storage
    .from("publications")
    .upload(path, input.file, {
      contentType: input.file.type || "application/octet-stream",
      upsert: false,
    });

  if (uploadError) {
    return { ok: false, error: "تعذّر رفع ملف البحث." };
  }

  const { data, error } = await supabase.rpc("publication_submit", {
    p_title: input.title,
    p_abstract_ar: input.abstractAr ?? null,
    p_abstract_en: input.abstractEn ?? null,
    p_keywords: input.keywords ?? null,
    p_manuscript_file: path,
  });

  if (error) {
    await supabase.storage.from("publications").remove([path]);
    return { ok: false, error: "تعذّر حفظ البحث. حاول مرة أخرى." };
  }

  const raw = data as {
    ok?: boolean;
    error?: string;
    data?: { id?: number };
  } | null;

  if (raw?.ok !== true) {
    await supabase.storage.from("publications").remove([path]);
    const key = String(raw?.error ?? "");
    if (key === "not_allowed") {
      return { ok: false, error: "تقديم الأبحاث متاح للأساتذة فقط." };
    }
    if (key === "title_required") {
      return { ok: false, error: "عنوان البحث مطلوب." };
    }
    if (key === "manuscript_required") {
      return { ok: false, error: "ملف البحث مطلوب." };
    }
    return { ok: false, error: "تعذّر حفظ البحث." };
  }

  return { ok: true, id: numberValue(raw.data?.id) };
}

export async function submitPublicationRevision(input: {
  publicationId: number;
  note?: string;
  file: File;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = getSupabaseClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  const userId = userData.user?.id;
  if (userError || !userId) {
    return { ok: false, error: "انتهت الجلسة. سجّل الدخول من جديد." };
  }
  if (input.file.size > 25 * 1024 * 1024) {
    return { ok: false, error: "حجم الملف يجب ألا يتجاوز 25 ميجابايت." };
  }

  const path = `submissions/${userId}-${Date.now()}-rev-${
    safePublicationFileName(input.file.name) || "manuscript"
  }`;

  const { error: uploadError } = await supabase.storage
    .from("publications")
    .upload(path, input.file, {
      contentType: input.file.type || "application/octet-stream",
      upsert: false,
    });

  if (uploadError) {
    return { ok: false, error: "تعذّر رفع النسخة المعدلة." };
  }

  const { data, error } = await supabase.rpc("publication_submit_revision", {
    p_publication_id: input.publicationId,
    p_note: input.note ?? null,
    p_manuscript_file: path,
  });

  if (error) {
    await supabase.storage.from("publications").remove([path]);
    return { ok: false, error: "تعذّر حفظ النسخة المعدلة. حاول مرة أخرى." };
  }

  const raw = data as { ok?: boolean; error?: string } | null;

  if (raw?.ok !== true) {
    await supabase.storage.from("publications").remove([path]);
    const key = String(raw?.error ?? "");
    if (key === "not_allowed") {
      return { ok: false, error: "هذا البحث ليس من أبحاثك." };
    }
    if (key === "not_found") {
      return { ok: false, error: "البحث غير موجود." };
    }
    if (key === "revision_not_requested") {
      return { ok: false, error: "لا توجد تعديلات مطلوبة على هذا البحث." };
    }
    if (key === "manuscript_required") {
      return { ok: false, error: "ملف النسخة المعدلة مطلوب." };
    }
    return { ok: false, error: "تعذّر حفظ النسخة المعدلة." };
  }

  return { ok: true };
}

export async function createPublicationFileUrl(
  path: string,
): Promise<string | null> {
  const { data, error } = await getSupabaseClient()
    .storage.from("publications")
    .createSignedUrl(path, 300);
  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}

export type PublicationDecisionStatus =
  "accepted" | "rejected" | "revisions" | "published";

export async function decidePublication(input: {
  publicationId: number;
  status: PublicationDecisionStatus;
  note: string;
}): Promise<
  | { ok: true; status: string; publishedAt: string | null }
  | { ok: false; error: string }
> {
  const { data, error } = await getSupabaseClient().rpc(
    "management_decide_publication",
    {
      p_publication_id: input.publicationId,
      p_status: input.status,
      p_note: input.note,
    },
  );

  if (error) {
    return { ok: false, error: "تعذّر حفظ القرار. حاول مرة أخرى." };
  }

  const raw = data as {
    ok?: boolean;
    error?: string;
    data?: { status?: string; published_at?: string | null };
  } | null;

  if (raw?.ok !== true) {
    const key = String(raw?.error ?? "");
    if (key === "not_found") {
      return { ok: false, error: "البحث غير موجود." };
    }
    if (key === "invalid_status") {
      return { ok: false, error: "القرار غير صالح." };
    }
    if (key === "must_accept_first") {
      return { ok: false, error: "يجب قبول البحث قبل نشره." };
    }
    if (key === "not_allowed") {
      return { ok: false, error: "هذا الإجراء متاح للمالك فقط." };
    }
    return { ok: false, error: "تعذّر حفظ القرار." };
  }

  return {
    ok: true,
    status: String(raw.data?.status ?? input.status),
    publishedAt: textOrNull(raw.data?.published_at),
  };
}

export type CatalogPublication = {
  id: number;
  title: string;
  abstract_ar: string | null;
  abstract_en: string | null;
  keywords: string | null;
  published_at: string | null;
  author_name: string;
  author_position: string | null;
  doi: string | null;
  volume: string | null;
  issue: string | null;
  pages: string | null;
  citation: string;
};

export type CatalogPage = {
  rows: CatalogPublication[];
  total: number;
  limit: number;
  offset: number;
};

export async function fetchPublicationCatalog(input?: {
  search?: string;
  limit?: number;
  offset?: number;
}): Promise<CatalogPage> {
  const { data, error } = await getSupabaseClient().rpc(
    "publication_catalog",
    {
      p_search: input?.search?.trim() || null,
      p_limit: input?.limit ?? 24,
      p_offset: input?.offset ?? 0,
    },
  );

  if (error) throw new Error("تعذّر تحميل الكتالوج العلمي.");

  const raw = data as {
    ok?: boolean;
    data?: Array<Record<string, unknown>>;
    total?: number;
    limit?: number;
    offset?: number;
  } | null;

  if (raw?.ok !== true) {
    throw new Error("تعذّر تحميل الكتالوج العلمي.");
  }

  return {
    rows: (raw.data ?? []).map((row) => ({
      id: numberValue(row.id),
      title: String(row.title ?? ""),
      abstract_ar: textOrNull(row.abstract_ar),
      abstract_en: textOrNull(row.abstract_en),
      keywords: textOrNull(row.keywords),
      published_at: textOrNull(row.published_at),
      author_name: String(row.author_name ?? "—"),
      author_position: textOrNull(row.author_position),
      doi: textOrNull(row.doi),
      volume: textOrNull(row.volume),
      issue: textOrNull(row.issue),
      pages: textOrNull(row.pages),
      citation: String(row.citation ?? ""),
    })),
    total: numberValue(raw.total),
    limit: numberValue(raw.limit ?? input?.limit ?? 24),
    offset: numberValue(raw.offset ?? input?.offset ?? 0),
  };
}

export async function setPublicationBibliographic(input: {
  publicationId: number;
  doi?: string;
  volume?: string;
  issue?: string;
  pages?: string;
}): Promise<
  | {
      ok: true;
      doi: string | null;
      volume: string | null;
      issue: string | null;
      pages: string | null;
    }
  | { ok: false; error: string }
> {
  const { data, error } = await getSupabaseClient().rpc(
    "management_set_publication_bibliographic",
    {
      p_publication_id: input.publicationId,
      p_doi: input.doi ?? null,
      p_volume: input.volume ?? null,
      p_issue: input.issue ?? null,
      p_pages: input.pages ?? null,
    },
  );

  if (error) {
    return { ok: false, error: "تعذّر حفظ البيانات الببليوغرافية." };
  }

  const raw = data as {
    ok?: boolean;
    error?: string;
    data?: Record<string, unknown>;
  } | null;

  if (raw?.ok !== true) {
    const key = String(raw?.error ?? "");
    if (key === "not_allowed") {
      return { ok: false, error: "هذا الإجراء متاح للمالك فقط." };
    }
    if (key === "not_found") {
      return { ok: false, error: "البحث غير موجود." };
    }
    if (key === "not_accepted") {
      return {
        ok: false,
        error: "لا يمكن إضافة بيانات النشر قبل قبول البحث.",
      };
    }
    if (key === "invalid_doi") {
      return {
        ok: false,
        error: "صيغة DOI غير صالحة. مثال: 10.12345/abc.2026.001",
      };
    }
    if (key === "duplicate_doi") {
      return { ok: false, error: "هذا DOI مستخدم لبحث آخر." };
    }
    return { ok: false, error: "تعذّر حفظ البيانات الببليوغرافية." };
  }

  return {
    ok: true,
    doi: textOrNull(raw.data?.doi),
    volume: textOrNull(raw.data?.volume),
    issue: textOrNull(raw.data?.issue),
    pages: textOrNull(raw.data?.pages),
  };
}

export async function fetchPublicationTimeline(
  publicationId: number,
): Promise<PublicationTimelineEvent[]> {
  const { data, error } = await getSupabaseClient().rpc("publication_timeline", {
    p_publication_id: publicationId,
  });

  if (error) {
    throw new Error("تعذّر تحميل السجل الزمني.");
  }

  const raw = data as {
    ok?: boolean;
    error?: string;
    data?: Array<Record<string, unknown>>;
  } | null;

  if (raw?.ok !== true) {
    throw new Error("تعذّر تحميل السجل الزمني.");
  }

  return (raw.data ?? []).map((row) => ({
    id: numberValue(row.id),
    action: String(row.action ?? ""),
    label: String(row.label ?? ""),
    status: textOrNull(row.status),
    note: textOrNull(row.note),
    actor_name: textOrNull(row.actor_name),
    created_at: String(row.created_at ?? ""),
  }));
}

export async function extendReviewDeadline(input: {
  publicationId: number;
  days: number;
}): Promise<
  | { ok: true; decisionDeadlineAt: string | null }
  | { ok: false; error: string }
> {
  const { data, error } = await getSupabaseClient().rpc(
    "management_extend_publication_review_deadline",
    {
      p_publication_id: input.publicationId,
      p_days: input.days,
    },
  );

  if (error) return { ok: false, error: "تعذّر تمديد المهلة." };

  const raw = data as {
    ok?: boolean;
    error?: string;
    data?: { decision_deadline_at?: string | null };
  } | null;

  if (raw?.ok !== true) {
    const key = String(raw?.error ?? "");
    if (key === "invalid_days")
      return { ok: false, error: "عدد الأيام يجب أن يكون بين 1 و90." };
    if (key === "assignment_not_found")
      return { ok: false, error: "لا يوجد إسناد تحكيم لهذا البحث." };
    if (key === "review_finalized")
      return { ok: false, error: "اكتمل التحكيم ولا يمكن تمديده." };
    return { ok: false, error: "تعذّر تمديد المهلة." };
  }

  return {
    ok: true,
    decisionDeadlineAt: textOrNull(raw.data?.decision_deadline_at),
  };
}

export async function reassignReviewer(input: {
  publicationId: number;
  slot: 1 | 2;
  reviewerId: number;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const { data, error } = await getSupabaseClient().rpc(
    "management_reassign_publication_reviewer",
    {
      p_publication_id: input.publicationId,
      p_slot: input.slot,
      p_reviewer: input.reviewerId,
    },
  );

  if (error) return { ok: false, error: "تعذّر إعادة إسناد المحكّم." };

  const raw = data as { ok?: boolean; error?: string } | null;
  if (raw?.ok === false) {
    const key = String(raw.error ?? "");
    if (key === "reviewer_already_decided")
      return { ok: false, error: "المحكّم الحالي سجّل قراره بالفعل." };
    if (key === "reviewer_conflict")
      return { ok: false, error: "المحكّم الجديد لديه تعارض مصالح." };
    if (key === "distinct_reviewers_required")
      return { ok: false, error: "اختر محكّمًا مختلفًا عن المحكّم الآخر." };
    if (key === "reviewer_credentials_required")
      return { ok: false, error: "المحكّم الجديد بلا مؤهلات مسجلة." };
    if (key === "review_finalized")
      return { ok: false, error: "اكتمل التحكيم ولا يمكن إعادة الإسناد." };
    return { ok: false, error: "تعذّر إعادة إسناد المحكّم." };
  }
  return { ok: true };
}

export async function sendReviewReminders(): Promise<
  { ok: true; sent: number } | { ok: false; error: string }
> {
  const { data, error } = await getSupabaseClient().rpc(
    "management_send_publication_review_reminders",
  );

  if (error) return { ok: false, error: "تعذّر إرسال التذكيرات." };

  const raw = data as {
    ok?: boolean;
    error?: string;
    data?: { sent?: number };
  } | null;

  if (raw?.ok !== true) {
    return { ok: false, error: "تعذّر إرسال التذكيرات." };
  }

  return { ok: true, sent: numberValue(raw.data?.sent) };
}

export type ReviewerPerformance = {
  id: number;
  name: string;
  assignments: number;
  completed: number;
  avg_score: number;
  on_time: number;
  overdue: number;
};

export type PublicationMonth = {
  month: string;
  submitted: number;
  published: number;
};

export type PublicationStats = {
  total: number;
  submitted: number;
  under_review: number;
  revisions: number;
  accepted: number;
  published: number;
  rejected: number;
  overdue: number;
  due_soon: number;
  avg_review_days: number;
  avg_publish_days: number;
  acceptance_rate: number;
  reviewers: ReviewerPerformance[];
  monthly: PublicationMonth[];
};

export async function fetchPublicationStatistics(): Promise<PublicationStats> {
  const { data, error } = await getSupabaseClient().rpc(
    "management_publication_statistics",
  );

  if (error) throw new Error("تعذّر تحميل إحصاءات النشر.");

  const payload = unwrap(data);
  const reviewers = Array.isArray(payload.reviewers)
    ? (payload.reviewers as Array<Record<string, unknown>>)
    : [];
  const monthly = Array.isArray(payload.monthly)
    ? (payload.monthly as Array<Record<string, unknown>>)
    : [];

  return {
    total: numberValue(payload.total),
    submitted: numberValue(payload.submitted),
    under_review: numberValue(payload.under_review),
    revisions: numberValue(payload.revisions),
    accepted: numberValue(payload.accepted),
    published: numberValue(payload.published),
    rejected: numberValue(payload.rejected),
    overdue: numberValue(payload.overdue),
    due_soon: numberValue(payload.due_soon),
    avg_review_days: numberValue(payload.avg_review_days),
    avg_publish_days: numberValue(payload.avg_publish_days),
    acceptance_rate: numberValue(payload.acceptance_rate),
    reviewers: reviewers.map((row) => ({
      id: numberValue(row.id),
      name: String(row.name ?? ""),
      assignments: numberValue(row.assignments),
      completed: numberValue(row.completed),
      avg_score: numberValue(row.avg_score),
      on_time: numberValue(row.on_time),
      overdue: numberValue(row.overdue),
    })),
    monthly: monthly.map((row) => ({
      month: String(row.month ?? ""),
      submitted: numberValue(row.submitted),
      published: numberValue(row.published),
    })),
  };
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
    if (key === "conflict_declared") {
      return {
        ok: false,
        error: "أعلنت تعارض مصالح في هذا البحث، فلا يمكنك تسجيل قرار تحكيم.",
      };
    }
    return { ok: false, error: "تعذّر حفظ قرار التحكيم." };
  }

  return { ok: true, final: raw?.final === true };
}
