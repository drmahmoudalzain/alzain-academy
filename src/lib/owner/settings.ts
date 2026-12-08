import { getSupabaseClient, type Json } from "@/lib/supabase";

export type OwnerSetting = {
  key: string | null;
  value: string | null;
};

export type AcademicPolicy = {
  key: string;
  value: unknown;
  description: string | null;
};

export type EditableAcademicPolicies = {
  course_target_points: number;
  course_pass_points: number;
  lecture_count_cap: number;
  assignment_count_cap: number;
  point_sources: string[];
};

export const CORE_ACADEMIC_POLICY_KEYS = [
  "course_target_points",
  "course_pass_points",
  "lecture_count_cap",
  "assignment_count_cap",
  "point_sources",
] as const;

export const EMPTY_ACADEMIC_POLICIES: EditableAcademicPolicies = {
  course_target_points: 300,
  course_pass_points: 150,
  lecture_count_cap: 10,
  assignment_count_cap: 10,
  point_sources: ["attendance", "interaction", "assignment", "exam"],
};

export const POINT_SOURCE_LABELS: Record<string, string> = {
  attendance: "الحضور",
  interaction: "التفاعل",
  assignment: "الواجبات",
  exam: "الاختبارات",
};

export type EditableSettings = {
  platform_name: string;
  platform_tagline: string;
  watermark_text: string;
  watermark_latin: string;
  ai_provider: string;
  ai_model: string;
};

export const EDITABLE_SETTING_KEYS: Array<keyof EditableSettings> = [
  "platform_name",
  "platform_tagline",
  "watermark_text",
  "watermark_latin",
  "ai_provider",
  "ai_model",
];

export const EMPTY_EDITABLE_SETTINGS: EditableSettings = {
  platform_name: "",
  platform_tagline: "",
  watermark_text: "",
  watermark_latin: "",
  ai_provider: "gemini",
  ai_model: "",
};

export async function fetchOwnerSettings(): Promise<OwnerSetting[]> {
  const { data, error } = await getSupabaseClient()
    .from("settings_public")
    .select("key, value")
    .in("key", EDITABLE_SETTING_KEYS)
    .order("key");

  if (error) {
    throw new Error("تعذّر تحميل الإعدادات.");
  }

  return data ?? [];
}

export async function fetchAiStatus(): Promise<boolean> {
  const { data, error } = await getSupabaseClient().rpc("ai_public_settings");
  if (error) return false;
  const row = (data ?? [])[0] as { enabled?: boolean } | undefined;
  return row?.enabled === true;
}

function settingsError(message: string): string {
  if (message.includes("not allowed")) {
    return "لا تملك صلاحية تعديل الإعدادات.";
  }
  if (message.includes("key not allowed")) {
    return "أحد الحقول غير مسموح بتعديله.";
  }
  if (message.includes("platform name invalid")) {
    return "اسم المنصة يجب أن يكون حرفين على الأقل.";
  }
  if (message.includes("tagline too long")) {
    return "الوصف المختصر أطول من الحد المسموح.";
  }
  if (message.includes("watermark too long")) {
    return "نص العلامة المائية أطول من الحد المسموح.";
  }
  if (message.includes("provider unsupported")) {
    return "مزوّد المساعد المدعوم حاليًا هو Gemini فقط.";
  }
  if (message.includes("model invalid")) {
    return "اسم نموذج المساعد غير صالح.";
  }
  if (message.includes("value invalid") || message.includes("invalid payload")) {
    return "إحدى القيم غير صالحة.";
  }
  return "تعذّر حفظ الإعدادات. حاول مرة أخرى.";
}

export async function updateOwnerSettings(
  values: Partial<EditableSettings>,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const payload = Object.fromEntries(
    Object.entries(values).filter(([, value]) => value !== undefined),
  ) as Record<string, string>;

  const { data, error } = await getSupabaseClient().rpc(
    "management_update_settings",
    { p_settings: payload },
  );

  if (error) {
    return { ok: false, error: settingsError(error.message ?? "") };
  }

  const result = (data ?? {}) as { ok?: boolean; error?: string };
  if (result.ok !== true) {
    return { ok: false, error: settingsError(String(result.error ?? "")) };
  }

  return { ok: true };
}

export async function fetchAcademicPolicies(): Promise<AcademicPolicy[]> {
  const { data, error } = await getSupabaseClient()
    .from("academic_policies")
    .select("key, value, description")
    .in("key", CORE_ACADEMIC_POLICY_KEYS)
    .order("key");

  if (error) {
    throw new Error("تعذّر تحميل السياسات الأكاديمية.");
  }

  return (data ?? []).map((row) => ({
    key: row.key,
    value: row.value,
    description: row.description,
  }));
}

function academicPoliciesError(message: string): string {
  if (message.includes("not allowed")) {
    return "لا تملك صلاحية تعديل السياسات الأكاديمية.";
  }
  if (message.includes("target invalid")) {
    return "النقاط المستهدفة يجب أن تكون أكبر من صفر.";
  }
  if (message.includes("pass invalid")) {
    return "حد النجاح يجب أن يكون أكبر من صفر.";
  }
  if (message.includes("pass must be below target")) {
    return "حد النجاح يجب أن يكون أقل من النقاط المستهدفة.";
  }
  if (message.includes("lecture cap invalid")) {
    return "عدد المحاضرات المحتسبة يجب أن يكون عددًا صحيحًا بين 1 و50.";
  }
  if (message.includes("assignment cap invalid")) {
    return "عدد الواجبات المحتسبة يجب أن يكون عددًا صحيحًا بين 1 و50.";
  }
  if (message.includes("point sources invalid")) {
    return "اختر مصدرًا واحدًا صحيحًا على الأقل للنقاط.";
  }
  if (message.includes("key not allowed")) {
    return "أحد مفاتيح السياسة غير مسموح بتعديله.";
  }
  if (message.includes("invalid payload")) {
    return "بيانات السياسات غير صالحة.";
  }
  return "تعذّر حفظ السياسات الأكاديمية. حاول مرة أخرى.";
}

export async function updateAcademicPolicies(
  values: Partial<EditableAcademicPolicies>,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const payload = Object.fromEntries(
    Object.entries(values).filter(([, value]) => value !== undefined),
  ) as Record<string, Json>;

  const { data, error } = await getSupabaseClient().rpc(
    "management_update_academic_policies",
    { p_policies: payload },
  );

  if (error) {
    return { ok: false, error: academicPoliciesError(error.message ?? "") };
  }

  const result = (data ?? {}) as { ok?: boolean; error?: string };
  if (result.ok !== true) {
    return {
      ok: false,
      error: academicPoliciesError(String(result.error ?? "")),
    };
  }

  return { ok: true };
}

function numericPolicy(
  rows: AcademicPolicy[],
  key: keyof EditableAcademicPolicies,
  fallback: number,
): number {
  const row = rows.find((item) => item.key === key);
  const value = Number(row?.value);
  return Number.isFinite(value) ? value : fallback;
}

export function academicPoliciesFromRows(
  rows: AcademicPolicy[],
): EditableAcademicPolicies {
  const sourcesRow = rows.find((item) => item.key === "point_sources");
  const rawSources = Array.isArray(sourcesRow?.value)
    ? sourcesRow.value
        .map((source) => String(source))
        .filter((source) => source in POINT_SOURCE_LABELS)
    : [];

  return {
    course_target_points: numericPolicy(
      rows,
      "course_target_points",
      EMPTY_ACADEMIC_POLICIES.course_target_points,
    ),
    course_pass_points: numericPolicy(
      rows,
      "course_pass_points",
      EMPTY_ACADEMIC_POLICIES.course_pass_points,
    ),
    lecture_count_cap: numericPolicy(
      rows,
      "lecture_count_cap",
      EMPTY_ACADEMIC_POLICIES.lecture_count_cap,
    ),
    assignment_count_cap: numericPolicy(
      rows,
      "assignment_count_cap",
      EMPTY_ACADEMIC_POLICIES.assignment_count_cap,
    ),
    point_sources:
      rawSources.length > 0 ? rawSources : EMPTY_ACADEMIC_POLICIES.point_sources,
  };
}

export function editableSettingsFromRows(
  settings: OwnerSetting[],
): EditableSettings {
  const map = new Map(
    settings
      .filter((setting): setting is { key: string; value: string | null } =>
        Boolean(setting.key),
      )
      .map((setting) => [setting.key, setting.value]),
  );

  return {
    platform_name: map.get("platform_name") ?? EMPTY_EDITABLE_SETTINGS.platform_name,
    platform_tagline:
      map.get("platform_tagline") ?? EMPTY_EDITABLE_SETTINGS.platform_tagline,
    watermark_text:
      map.get("watermark_text") ?? EMPTY_EDITABLE_SETTINGS.watermark_text,
    watermark_latin:
      map.get("watermark_latin") ?? EMPTY_EDITABLE_SETTINGS.watermark_latin,
    ai_provider: map.get("ai_provider") ?? EMPTY_EDITABLE_SETTINGS.ai_provider,
    ai_model: map.get("ai_model") ?? EMPTY_EDITABLE_SETTINGS.ai_model,
  };
}
