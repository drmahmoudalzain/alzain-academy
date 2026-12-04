import { getSupabaseClient } from "@/lib/supabase";

export type OwnerSetting = {
  key: string | null;
  value: string | null;
};

export async function fetchOwnerSettings(): Promise<OwnerSetting[]> {
  const { data, error } = await getSupabaseClient()
    .from("settings_public")
    .select("key, value")
    .order("key");

  if (error) {
    throw new Error("تعذّر تحميل الإعدادات.");
  }

  return data ?? [];
}
