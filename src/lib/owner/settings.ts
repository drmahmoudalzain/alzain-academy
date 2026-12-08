import { getSupabaseClient } from "@/lib/supabase";

export type OwnerSetting = {
  key: string | null;
  value: string | null;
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
