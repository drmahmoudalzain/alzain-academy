import { getSupabaseClient } from "@/lib/supabase";

export type AccountProfile = {
  id: number;
  role: string;
  name: string;
  email: string | null;
  phone: string | null;
  platform_id: string | null;
  university_id: string | null;
  level: string | null;
  job_position: string | null;
  is_staff: boolean;
  must_change_password: boolean;
};

export type AccountStats = {
  courses_count: number;
  unread_count: number;
};

export type AccountData = {
  profile: AccountProfile;
  stats: AccountStats;
};

export type ActionResult =
  | { ok: true; warning?: string }
  | { ok: false; error: string };

export const PASSWORD_RULES = [
  { key: "length", label: "8 أحرف على الأقل", test: (v: string) => v.length >= 8 },
  { key: "upper", label: "حرف كبير لاتيني", test: (v: string) => /[A-Z]/.test(v) },
  { key: "lower", label: "حرف صغير لاتيني", test: (v: string) => /[a-z]/.test(v) },
  { key: "number", label: "رقم واحد على الأقل", test: (v: string) => /[0-9]/.test(v) },
  {
    key: "special",
    label: "رمز خاص واحد على الأقل",
    test: (v: string) => /[^A-Za-z0-9]/.test(v),
  },
] as const;

export function passwordStrength(value: string): {
  met: number;
  level: "weak" | "fair" | "good" | "strong";
  label: string;
} {
  const met = PASSWORD_RULES.filter((rule) => rule.test(value)).length;
  const level = met <= 1 ? "weak" : met === 2 ? "fair" : met === 3 ? "good" : "strong";
  const labels = {
    weak: "ضعيفة",
    fair: "متوسطة",
    good: "جيدة",
    strong: "قوية",
  } as const;

  return { met, level, label: labels[level] };
}

function numberValue(value: unknown): number {
  const number = Number(value ?? 0);
  return Number.isFinite(number) ? number : 0;
}

function textOrNull(value: unknown): string | null {
  return value === null || value === undefined || value === ""
    ? null
    : String(value);
}

function profileError(error: { message?: string } | null): string {
  const message = error?.message ?? "";
  if (message.includes("not authenticated")) {
    return "انتهت جلستك، سجّل الدخول من جديد.";
  }
  if (message.includes("invalid name")) {
    return "الاسم يجب أن يكون بين حرفين و120 حرفًا.";
  }
  if (message.includes("invalid email")) {
    return "صيغة البريد الإلكتروني غير صحيحة.";
  }
  if (message.includes("invalid phone")) {
    return "رقم الهاتف أطول من الحد المسموح.";
  }
  return "تعذّر حفظ البيانات. حاول مرة أخرى.";
}

export async function fetchAccount(): Promise<AccountData> {
  const supabase = getSupabaseClient();
  const [profileResult, statsResult] = await Promise.all([
    supabase.rpc("my_profile"),
    supabase.rpc("my_account_stats"),
  ]);

  if (profileResult.error || !profileResult.data?.length) {
    throw new Error("تعذّر تحميل بيانات الحساب.");
  }

  const row = profileResult.data[0];

  return {
    profile: {
      id: numberValue(row.id),
      role: String(row.role ?? ""),
      name: String(row.name ?? ""),
      email: textOrNull(row.email),
      phone: textOrNull(row.phone),
      platform_id: textOrNull(row.platform_id),
      university_id: textOrNull(row.university_id),
      level: textOrNull(row.level),
      job_position: textOrNull(row.job_position),
      is_staff: row.is_staff === true,
      must_change_password: row.must_change_password === true,
    },
    stats: {
      courses_count: numberValue(statsResult.data?.[0]?.courses_count),
      unread_count: numberValue(statsResult.data?.[0]?.unread_count),
    },
  };
}

export async function updateAccountProfile(input: {
  name: string;
  email: string;
  phone: string;
}): Promise<ActionResult> {
  const { error } = await getSupabaseClient().rpc("update_my_profile", {
    p_name: input.name.trim(),
    p_email: input.email.trim(),
    p_phone: input.phone.trim(),
  });

  if (error) {
    return { ok: false, error: profileError(error) };
  }

  return { ok: true };
}

function passwordError(message: string): string {
  const value = message.toLowerCase();
  if (value.includes("password should be") || value.includes("weak")) {
    return "كلمة المرور الجديدة لا تستوفي متطلبات الأمان.";
  }
  if (value.includes("same password") || value.includes("different")) {
    return "اختر كلمة مرور مختلفة عن الحالية.";
  }
  if (value.includes("rate") || value.includes("too many")) {
    return "محاولات كثيرة. انتظر قليلًا ثم أعد المحاولة.";
  }
  return "تعذّر تحديث كلمة المرور. حاول مرة أخرى.";
}

export async function changeAccountPassword(input: {
  current: string;
  next: string;
}): Promise<ActionResult> {
  const supabase = getSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) {
    return { ok: false, error: "تعذّر التحقق من بيانات الجلسة." };
  }

  const check = await supabase.auth.signInWithPassword({
    email: user.email,
    password: input.current,
  });

  if (check.error) {
    return { ok: false, error: "كلمة المرور الحالية غير صحيحة." };
  }

  const updated = await supabase.auth.updateUser({ password: input.next });
  if (updated.error) {
    return { ok: false, error: passwordError(updated.error.message) };
  }

  const marked = await supabase.rpc("mark_password_changed");
  if (marked.error) {
    return {
      ok: true,
      warning: "تم تغيير كلمة المرور، لكن تعذّر تحديث حالة الحساب.",
    };
  }

  return { ok: true };
}

export async function signOutOtherSessions(): Promise<ActionResult> {
  const { error } = await getSupabaseClient().auth.signOut({
    scope: "others",
  });

  if (error) {
    return { ok: false, error: "تعذّر إنهاء الجلسات الأخرى. حاول مرة أخرى." };
  }

  return { ok: true };
}
