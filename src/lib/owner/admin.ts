import { getSupabaseClient } from "@/lib/supabase";

export type OwnerAdminResponse = {
  ok?: boolean;
  error?: string;
  code?: string;
  data?: unknown;
};

const ALPHABET =
  "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";

const ERROR_MESSAGES: Record<string, string> = {
  not_allowed: "ليست لديك صلاحية تنفيذ هذا الإجراء.",
  not_authenticated: "انتهت الجلسة. سجّل الدخول من جديد.",
  server_not_configured: "خدمة الحسابات غير مهيأة على الخادم.",
  unavailable: "تعذّر الاتصال بخدمة الحسابات. حاول مرة أخرى.",
  invalid_json: "تعذّر قراءة استجابة خدمة الحسابات.",
  invalid_payload: "بيانات الطلب غير مكتملة.",
  user_not_found: "لم يُعثر على هذا المستخدم.",
  no_auth_account: "لا يوجد حساب دخول لهذا المستخدم.",
  ensure_auth_required: "لا يوجد حساب دخول لهذا المستخدم. استخدم «إنشاء دخول» أولًا.",
  auth_already_linked: "هذا المستخدم مرتبط بحساب دخول بالفعل.",
  auth_create_failed: "تعذّر إنشاء حساب الدخول.",
  auth_update_failed: "تعذّر تحديث كلمة المرور في خدمة الدخول.",
  auth_ban_failed: "تعذّر تحديث حالة حساب الدخول.",
  auth_link_failed: "تعذّر ربط حساب الدخول بالملف الشخصي.",
  activation_failed: "تعذّر تغيير حالة الحساب.",
  flag_failed: "تم تغيير كلمة المرور، لكن تعذّر إلزام تغييرها عند الدخول.",
  rpc_failed: "تعذّر تحديث حالة الحساب. حاول مرة أخرى.",
  unknown_op: "إجراء غير معروف.",
};

export function ownerAdminErrorMessage(code?: string | null): string {
  return (
    ERROR_MESSAGES[String(code ?? "").trim()] ??
    "تعذّر تنفيذ الإجراء. حاول مرة أخرى."
  );
}

/** يفضّل كود الخطأ المترجم، ويُمرّر رسالة الخادم العربية كما هي. */
export function ownerAdminResponseError(result: OwnerAdminResponse): string {
  if (result.code) {
    return ownerAdminErrorMessage(result.code);
  }

  if (result.error && /[\u0600-\u06FF]/.test(result.error)) {
    return result.error;
  }

  return ownerAdminErrorMessage(result.error);
}

export async function allocatePlatformId(
  role: string,
  track?: string,
): Promise<{ ok: true; platformId: string } | { ok: false }> {
  const { data, error } = await getSupabaseClient().rpc(
    "management_allocate_platform_id",
    { p_role: role, p_track: track },
  );

  if (error || !data) {
    return { ok: false };
  }

  return { ok: true, platformId: String(data).toUpperCase() };
}

export async function invokeOwnerAdmin(
  payload: Record<string, unknown>,
): Promise<OwnerAdminResponse> {
  try {
    const { data, error } = await getSupabaseClient().functions.invoke(
      "owner-user-admin",
      { body: payload },
    );

    if (error) {
      return { ok: false, code: "unavailable" };
    }

    if (data && typeof data === "object" && "ok" in data) {
      return data as OwnerAdminResponse;
    }

    return { ok: false, code: "invalid_json" };
  } catch {
    return { ok: false, code: "unavailable" };
  }
}

/** نفس أبجدية المنصة: بلا أحرف/أرقام متشابهة. */
export function generateTemporaryPassword(): string {
  const bytes = new Uint8Array(64);
  const password: string[] = [];
  const limit = 256 - (256 % ALPHABET.length);

  while (password.length < 12) {
    crypto.getRandomValues(bytes);
    for (const byte of bytes) {
      if (byte < limit) {
        password.push(ALPHABET[byte % ALPHABET.length]);
        if (password.length === 12) break;
      }
    }
  }

  return password.join("");
}

type ActionResult =
  | { ok: true }
  | { ok: false; code: string };

/**
 * تغيير حالة الحساب: قاعدة البيانات أولًا ثم خدمة الدخول لقطع الجلسات،
 * مع التراجع عن تغيير قاعدة البيانات إذا فشلت خدمة الدخول.
 */
export async function setUserActive(
  userId: number,
  active: boolean,
): Promise<ActionResult> {
  const supabase = getSupabaseClient();

  const { data, error } = await supabase.rpc("management_set_user_active", {
    p_user_id: userId,
    p_active: active,
  });

  if (error) {
    return { ok: false, code: "rpc_failed" };
  }

  const result = data as { ok?: boolean; error?: string } | null;
  if (result?.ok !== true) {
    return { ok: false, code: String(result?.error ?? "rpc_failed") };
  }

  const edge = await invokeOwnerAdmin({
    op: "set_active",
    user_id: userId,
    active,
  });

  if (edge.ok !== true) {
    await supabase.rpc("management_set_user_active", {
      p_user_id: userId,
      p_active: !active,
    });
    return { ok: false, code: String(edge.code ?? edge.error ?? "unavailable") };
  }

  return { ok: true };
}
