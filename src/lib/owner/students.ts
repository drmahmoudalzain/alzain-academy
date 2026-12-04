import { getSupabaseClient } from "@/lib/supabase";

export type OwnerStudent = {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  platform_id: string | null;
  university_id: string | null;
  track: string | null;
  level: number | null;
  gender: string | null;
  is_active: boolean;
  academic_status: string;
  created_at: string;
};

export async function fetchOwnerStudents(): Promise<OwnerStudent[]> {
  const { data, error } = await getSupabaseClient()
    .from("users")
    .select(
      "id, name, email, phone, platform_id, university_id, track, level, gender, is_active, academic_status, created_at",
    )
    .eq("role", "student")
    .order("name");

  if (error) {
    throw new Error("تعذّر تحميل الطلاب.");
  }

  return data ?? [];
}
