// قواعد ورسائل الدخول: نقية وبلا استيراد، على نفس منطق منصة الزين.
// الرمز (platform_id) هو وسيلة الدخول الوحيدة؛ البريد يُرفض قبل أي طلب.

export const ACADEMY_LOGIN_PATH = "/functions/v1/academy-login";

export const EMAIL_LOGIN_ERROR =
  "البريد الإلكتروني ليس وسيلة دخول في المنصة. أدخل رمز المنصة (حرفان و4 أرقام)، مثل BF0001. ويمكنك إضافة بريد تواصل اختياري من «حسابي».";

export const GENERIC_LOGIN_ERROR = "فشل الدخول: بيانات غير صحيحة.";

export function isEmailIdentifier(identifier: string): boolean {
  return String(identifier ?? "").includes("@");
}

/** يعيد null حين يكون الرمز مقبولًا للإرسال إلى الخادم. */
export function loginIdentifierError(identifier: string): string | null {
  const value = String(identifier ?? "").trim();
  if (!value) return "أدخل الرمز وكلمة المرور.";
  if (isEmailIdentifier(value)) return EMAIL_LOGIN_ERROR;
  return null;
}

/** صيغة القفل التي تعيدها دالة الدخول: account_locked:<عدد الدقائق>. */
export function parseLockMinutes(error: string): number | null {
  const match = /^account_locked:(\d+)$/.exec(String(error ?? "").trim());
  if (!match) return null;

  const minutes = Number(match[1]);
  return Number.isSafeInteger(minutes) && minutes > 0 ? minutes : null;
}

export function loginLockedMessage(minutes: number): string {
  const value = Number(minutes);
  if (!Number.isSafeInteger(value) || value <= 0) return GENERIC_LOGIN_ERROR;
  return `تم قفل الحساب مؤقتًا بعد محاولات فاشلة. حاول مرة أخرى بعد ${value} دقيقة.`;
}

const LOGIN_ERROR_MESSAGES: Record<string, string> = {
  email_login_rejected: EMAIL_LOGIN_ERROR,
  invalid_platform_id:
    "رمز المنصة غير صالح. أدخل رمزًا من حرفين و4 أرقام، مثل BF0001.",
  invalid_credentials: GENERIC_LOGIN_ERROR,
  account_suspended: "تم إيقاف هذا الحساب. تواصل مع إدارة المنصة.",
  no_usable_credential:
    "لا توجد كلمة مرور صالحة لهذا الحساب. تواصل مع إدارة المنصة.",
  login_guard_unavailable: "تعذّر التحقق من حالة الحساب. حاول مرة أخرى.",
  login_guard_failed: "تعذّر التحقق من حالة الحساب. حاول مرة أخرى.",
  attempt_log_failed: "تعذّر تسجيل محاولة الدخول. حاول مرة أخرى.",
};

export function loginErrorMessage(error: unknown): string {
  const value = String(error ?? "").trim();
  const lockedMinutes = parseLockMinutes(value);
  if (lockedMinutes !== null) return loginLockedMessage(lockedMinutes);
  return LOGIN_ERROR_MESSAGES[value] ?? GENERIC_LOGIN_ERROR;
}

/** يقبل وجهة داخلية آمنة فقط بعد الدخول، ويرفض الروابط الخارجية. */
export function safeNextPath(value: string | null): string | null {
  const path = String(value ?? "").trim();
  if (!path.startsWith("/")) return null;
  if (path.startsWith("//") || path.includes("\\")) return null;
  if (path === "/login" || path.startsWith("/login?") || path === "/login/") {
    return null;
  }
  return path;
}

/**
 * بوابة المستخدم: المالك هو أستاذ برمز يبدأ بـAD حسب قواعد المنصة،
 * مع دعم الدور الصريح owner احتياطًا.
 */
export type AuthPortalKey = "owner" | "teacher" | "assistant" | "student";

export function portalKeyFor(
  role?: string | null,
  platformId?: string | null,
): AuthPortalKey | null {
  const normalizedRole = String(role ?? "").trim().toLowerCase();
  const normalizedId = String(platformId ?? "").trim().toUpperCase();

  if (normalizedRole === "owner") return "owner";
  if (normalizedRole === "teacher") {
    return normalizedId.startsWith("AD") ? "owner" : "teacher";
  }
  if (normalizedRole === "assistant") return "assistant";
  if (normalizedRole === "student") return "student";

  return null;
}

export function portalHome(
  role?: string | null,
  platformId?: string | null,
): string {
  const key = portalKeyFor(role, platformId);
  return key ? `/${key}` : "/dashboard";
}
