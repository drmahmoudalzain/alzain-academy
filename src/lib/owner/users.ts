import { getSupabaseClient } from "@/lib/supabase";

export type OwnerUser = {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  role: string;
  is_active: boolean;
  auth_id: string | null;
  university_id: string | null;
  platform_id: string | null;
  track: string | null;
  level: number | null;
  gender: string | null;
  position: string | null;
  must_change_password: boolean;
  created_at: string;
};

const USER_FIELDS =
  "id, name, email, phone, role, is_active, auth_id, university_id, platform_id, track, level, gender, position, must_change_password, created_at";

export async function fetchOwnerUsers(): Promise<OwnerUser[]> {
  const { data, error } = await getSupabaseClient()
    .from("users")
    .select(USER_FIELDS)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error("تعذّر تحميل المستخدمين.");
  }

  return data ?? [];
}
