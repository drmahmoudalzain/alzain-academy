"use client";

import {
  AlertTriangle,
  Bell,
  BookOpen,
  Check,
  Eye,
  EyeOff,
  Fingerprint,
  KeyRound,
  Loader2,
  MonitorSmartphone,
  RefreshCw,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
  UserRound,
  WifiOff,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Pill } from "@/components/ui/pill";
import { Skeleton } from "@/components/ui/skeleton";
import { StatCard, StatGrid } from "@/components/ui/stat-card";
import { useAuth } from "@/lib/auth/session";
import { portalKeyFor } from "@/lib/auth/login";
import { cn } from "@/lib/cn";
import {
  formatAbsoluteTime,
  formatCount,
} from "@/lib/owner/format";
import {
  PASSWORD_RULES,
  changeAccountPassword,
  contactEmailError,
  fetchAccount,
  normalizeContactEmail,
  passwordStrength,
  removeMyAvatar,
  signOutOtherSessions,
  updateAccountProfile,
  uploadMyAvatar,
  type AccountData,
} from "@/lib/shared/account";

type Notice = {
  kind: "success" | "error" | "warning";
  text: string;
} | null;

function roleLabel(role: string, platformId: string | null): string {
  const key = portalKeyFor(role, platformId);
  if (key === "owner") return "مالك الأكاديمية";
  if (key === "teacher") return "أستاذ";
  if (key === "assistant") return "مساعد إداري";
  if (key === "student") return "طالب";
  return "عضو";
}

function NoticeBanner({ notice }: { notice: Notice }) {
  if (!notice) return null;

  return (
    <div
      role={notice.kind === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2 rounded-az-sm border px-3 py-2 text-xs leading-5",
        notice.kind === "error"
          ? "border-az-danger/20 bg-az-danger-bg text-az-danger"
          : notice.kind === "warning"
            ? "border-az-warn/25 bg-az-warn-bg text-az-warn"
            : "border-az-ok/20 bg-az-ok-bg text-az-ok",
      )}
    >
      {notice.kind === "success" ? (
        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <AlertTriangle
          className="mt-0.5 h-3.5 w-3.5 shrink-0"
          aria-hidden="true"
        />
      )}
      <span>{notice.text}</span>
    </div>
  );
}

function PasswordInput({
  id,
  label,
  value,
  onChange,
  visible,
  onToggle,
  autoComplete,
  hint,
  disabled,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  visible: boolean;
  onToggle: () => void;
  autoComplete: string;
  hint?: string;
  disabled?: boolean;
}) {
  return (
    <Field id={id} label={label} hint={hint} required>
      <div className="relative">
        <Input
          id={id}
          type={visible ? "text" : "password"}
          dir="ltr"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          autoComplete={autoComplete}
          className="pe-10"
          disabled={disabled}
        />
        <button
          type="button"
          onClick={onToggle}
          aria-label={visible ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
          aria-pressed={visible}
          className="absolute end-1.5 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-az-sm text-az-muted transition-colors hover:bg-az-subtle hover:text-az-ink"
        >
          {visible ? (
            <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>
      </div>
    </Field>
  );
}

function ReadOnlyField({
  label,
  value,
  icon,
  mono,
}: {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
  mono?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <p className="flex items-center gap-1.5 text-xs font-semibold text-az-ink">
        {icon}
        {label}
      </p>
      <p
        className={cn(
          "flex min-h-10 items-center rounded-az-sm border border-az-line bg-az-subtle px-3 text-sm text-az-muted",
          mono && "font-mono text-xs",
        )}
        dir={mono ? "ltr" : undefined}
      >
        {value || "—"}
      </p>
    </div>
  );
}

export function AccountPage() {
  const { user, refreshProfile } = useAuth();

  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [account, setAccount] = useState<AccountData | null>(null);

  const [form, setForm] = useState({ name: "", email: "", phone: "" });
  const [profileBusy, setProfileBusy] = useState(false);
  const [profileNotice, setProfileNotice] = useState<Notice>(null);

  const [avatarBusy, setAvatarBusy] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const [passwords, setPasswords] = useState({
    current: "",
    next: "",
    confirm: "",
  });
  const [visible, setVisible] = useState({
    current: false,
    next: false,
    confirm: false,
  });
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordNotice, setPasswordNotice] = useState<Notice>(null);

  const [revokeBusy, setRevokeBusy] = useState(false);
  const [sessionNotice, setSessionNotice] = useState<Notice>(null);

  useEffect(() => {
    let active = true;

    void fetchAccount()
      .then((data) => {
        if (!active) return;
        setAccount(data);
        setForm({
          name: data.profile.name,
          email: data.profile.email ?? "",
          phone: data.profile.phone ?? "",
        });
        setStatus("ready");
      })
      .catch(() => {
        if (!active) return;
        setStatus("error");
      });

    return () => {
      active = false;
    };
  }, []);

  async function reloadAccount() {
    setStatus("loading");
    try {
      const data = await fetchAccount();
      setAccount(data);
      setForm({
        name: data.profile.name,
        email: data.profile.email ?? "",
        phone: data.profile.phone ?? "",
      });
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }

  async function saveProfile(event: FormEvent) {
    event.preventDefault();
    if (profileBusy) return;

    const name = form.name.trim();
    const email = normalizeContactEmail(form.email);
    const phone = form.phone.trim();

    if (name.length < 2 || name.length > 120) {
      setProfileNotice({
        kind: "error",
        text: "الاسم يجب أن يكون بين حرفين و120 حرفًا.",
      });
      return;
    }
    const emailIssue = contactEmailError(email);
    if (emailIssue) {
      setProfileNotice({
        kind: "error",
        text: emailIssue,
      });
      return;
    }
    if (phone.length > 40) {
      setProfileNotice({
        kind: "error",
        text: "رقم الهاتف أطول من الحد المسموح.",
      });
      return;
    }

    setProfileBusy(true);
    setProfileNotice(null);
    try {
      const result = await updateAccountProfile({ name, email, phone });
      if (!result.ok) {
        setProfileNotice({ kind: "error", text: result.error });
        return;
      }

      const data = await fetchAccount();
      setAccount(data);
      setForm({
        name: data.profile.name,
        email: data.profile.email ?? "",
        phone: data.profile.phone ?? "",
      });
      await refreshProfile();
      setProfileNotice({
        kind: "success",
        text: "تم حفظ بيانات الحساب بنجاح.",
      });
    } finally {
      setProfileBusy(false);
    }
  }

  function resetProfile() {
    if (!account) return;
    setForm({
      name: account.profile.name,
      email: account.profile.email ?? "",
      phone: account.profile.phone ?? "",
    });
    setProfileNotice(null);
  }

  async function handleAvatarChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file || avatarBusy) return;

    setAvatarBusy(true);
    setProfileNotice(null);
    try {
      const result = await uploadMyAvatar(file);
      if (!result.ok) {
        setProfileNotice({ kind: "error", text: result.error });
        return;
      }

      setAccount((current) =>
        current
          ? {
              ...current,
              profile: {
                ...current.profile,
                avatar_path: result.avatar_path ?? null,
              },
            }
          : current,
      );
      await refreshProfile();
      setProfileNotice({
        kind: "success",
        text: "تم تحديث الصورة الشخصية.",
      });
    } finally {
      setAvatarBusy(false);
    }
  }

  async function handleAvatarRemove() {
    if (avatarBusy) return;
    setAvatarBusy(true);
    setProfileNotice(null);
    try {
      const result = await removeMyAvatar();
      if (!result.ok) {
        setProfileNotice({ kind: "error", text: result.error });
        return;
      }

      setAccount((current) =>
        current
          ? {
              ...current,
              profile: { ...current.profile, avatar_path: null },
            }
          : current,
      );
      await refreshProfile();
      setProfileNotice({
        kind: "success",
        text: "تمت إزالة الصورة الشخصية.",
      });
    } finally {
      setAvatarBusy(false);
    }
  }

  async function savePassword(event: FormEvent) {
    event.preventDefault();
    if (passwordBusy) return;

    if (!passwords.current) {
      setPasswordNotice({
        kind: "error",
        text: "أدخل كلمة المرور الحالية أولًا.",
      });
      return;
    }
    if (!PASSWORD_RULES.every((rule) => rule.test(passwords.next))) {
      setPasswordNotice({
        kind: "error",
        text: "كلمة المرور الجديدة لا تستوفي جميع المتطلبات.",
      });
      return;
    }
    if (passwords.next !== passwords.confirm) {
      setPasswordNotice({
        kind: "error",
        text: "كلمة المرور الجديدة وتأكيدها غير متطابقين.",
      });
      return;
    }
    if (passwords.next === passwords.current) {
      setPasswordNotice({
        kind: "error",
        text: "اختر كلمة مرور مختلفة عن الحالية.",
      });
      return;
    }

    setPasswordBusy(true);
    setPasswordNotice(null);
    try {
      const result = await changeAccountPassword({
        current: passwords.current,
        next: passwords.next,
      });

      if (!result.ok) {
        setPasswordNotice({ kind: "error", text: result.error });
        return;
      }

      setPasswords({ current: "", next: "", confirm: "" });
      setVisible({ current: false, next: false, confirm: false });
      setAccount((current) =>
        current
          ? {
              ...current,
              profile: { ...current.profile, must_change_password: false },
            }
          : current,
      );
      setPasswordNotice({
        kind: result.warning ? "warning" : "success",
        text: result.warning ?? "تم تحديث كلمة المرور بنجاح.",
      });
    } finally {
      setPasswordBusy(false);
    }
  }

  async function revokeOthers() {
    if (revokeBusy) return;
    setRevokeBusy(true);
    setSessionNotice(null);
    try {
      const result = await signOutOtherSessions();
      setSessionNotice(
        result.ok
          ? {
              kind: "success",
              text: "تم إنهاء الجلسات الأخرى، وبقيت جلستك الحالية نشطة.",
            }
          : { kind: "error", text: result.error },
      );
    } finally {
      setRevokeBusy(false);
    }
  }

  if (status === "loading" || !account) {
    if (status === "error") {
      return (
        <EmptyState
          icon={WifiOff}
          title="تعذّر تحميل بيانات الحساب"
          description="أعد المحاولة."
          action={
            <Button variant="outline" onClick={() => void reloadAccount()}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              إعادة المحاولة
            </Button>
          }
        />
      );
    }

    return (
      <div className="space-y-4">
        <Skeleton className="h-32 w-full" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-80 w-full" />
          <Skeleton className="h-80 w-full" />
        </div>
      </div>
    );
  }

  const { profile, stats } = account;
  const strength = passwordStrength(passwords.next);
  const role = roleLabel(profile.role, profile.platform_id);
  const lastSignIn = user?.last_sign_in_at;

  return (
    <div className="space-y-4">
      {profile.must_change_password ? (
        <div
          role="status"
          className="flex items-start gap-2 rounded-az-sm border border-az-warn/25 bg-az-warn-bg px-3 py-2 text-xs leading-5 text-az-warn"
        >
          <AlertTriangle
            className="mt-0.5 h-3.5 w-3.5 shrink-0"
            aria-hidden="true"
          />
          <span>
            يُطلب منك تغيير كلمة المرور. حدّثها من قسم «كلمة المرور» أدناه.
          </span>
        </div>
      ) : null}

      <Card>
        <CardContent className="flex flex-wrap items-center gap-4">
          <Avatar name={profile.name} path={profile.avatar_path} size="lg" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-lg font-bold text-az-ink">
                {profile.name}
              </h2>
              <Pill tone="gold" size="sm">
                {role}
              </Pill>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-az-muted">
              <span className="inline-flex items-center gap-1.5">
                <Fingerprint className="h-3.5 w-3.5" aria-hidden="true" />
                <span dir="ltr" className="font-mono">
                  {profile.platform_id || "—"}
                </span>
              </span>
              {profile.email ? (
                <span dir="ltr" className="inline-flex items-center gap-1.5">
                  <span className="truncate">{profile.email}</span>
                </span>
              ) : (
                <span className="text-az-warn">
                  لا يوجد بريد تواصل — اختياري
                </span>
              )}
            </div>
          </div>
          <Pill tone="success" size="sm" dot>
            حساب نشط
          </Pill>
        </CardContent>
      </Card>

      <StatGrid className="sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label="المقررات"
          value={formatCount(stats.courses_count)}
          icon={BookOpen}
          tone="navy"
          hint={profile.is_staff ? "المقررات التي تُدرّسها" : "مقرراتك النشطة"}
        />
        <StatCard
          label="الإشعارات غير المقروءة"
          value={formatCount(stats.unread_count)}
          icon={Bell}
          tone="gold"
        />
        <StatCard
          label="آخر تسجيل دخول"
          value={lastSignIn ? formatAbsoluteTime(lastSignIn) : "—"}
          icon={ShieldCheck}
          tone="info"
        />
      </StatGrid>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserRound className="h-4 w-4 text-az-gold" aria-hidden="true" />
              البيانات الشخصية
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={saveProfile} className="space-y-4">
              <NoticeBanner notice={profileNotice} />

              <div className="flex flex-wrap items-center gap-3 rounded-az-md border border-az-line bg-az-subtle px-3 py-3">
                <Avatar
                  name={profile.name}
                  path={profile.avatar_path}
                  size="lg"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-az-ink">الصورة الشخصية</p>
                  <p className="mt-0.5 text-[11px] leading-5 text-az-muted">
                    اختيارية — PNG أو JPG أو WebP بحجم أقصى 2 م.ب.
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <input
                      ref={avatarInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(event) => void handleAvatarChange(event)}
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => avatarInputRef.current?.click()}
                      disabled={avatarBusy}
                      aria-busy={avatarBusy}
                    >
                      {avatarBusy ? (
                        <Loader2
                          className="h-3.5 w-3.5 animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {avatarBusy ? "جارٍ الرفع…" : "اختيار صورة"}
                    </Button>
                    {profile.avatar_path ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="text-az-danger"
                        onClick={() => void handleAvatarRemove()}
                        disabled={avatarBusy}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        إزالة
                      </Button>
                    ) : null}
                  </div>
                </div>
              </div>

              <Field id="account-name" label="الاسم الكامل" required>
                <Input
                  id="account-name"
                  value={form.name}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      name: event.target.value,
                    }))
                  }
                  disabled={profileBusy}
                  autoComplete="name"
                />
              </Field>

              <div className="grid gap-3 sm:grid-cols-2">
                <Field
                  id="account-email"
                  label="بريد التواصل"
                  hint="اختياري — للتواصل فقط، ولا يُستخدم لتسجيل الدخول"
                >
                  <Input
                    id="account-email"
                    type="email"
                    dir="ltr"
                    value={form.email}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        email: event.target.value,
                      }))
                    }
                    disabled={profileBusy}
                    autoComplete="email"
                    inputMode="email"
                    autoCapitalize="none"
                    placeholder="name@example.com"
                  />
                </Field>
                <Field id="account-phone" label="الهاتف">
                  <Input
                    id="account-phone"
                    type="tel"
                    dir="ltr"
                    value={form.phone}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        phone: event.target.value,
                      }))
                    }
                    disabled={profileBusy}
                    autoComplete="tel"
                  />
                </Field>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <ReadOnlyField
                  label="رمز المنصة"
                  value={profile.platform_id}
                  mono
                />
                <ReadOnlyField label="الدور" value={role} />
                <ReadOnlyField
                  label="المستوى / الوظيفة"
                  value={
                    profile.job_position ||
                    (profile.level ? `المستوى ${profile.level}` : null)
                  }
                />
                <ReadOnlyField
                  label="الرقم الجامعي"
                  value={profile.university_id}
                  mono
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-az-line pt-3">
                <Button type="submit" disabled={profileBusy} aria-busy={profileBusy}>
                  {profileBusy ? (
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <Save className="h-4 w-4" aria-hidden="true" />
                  )}
                  حفظ التغييرات
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={resetProfile}
                  disabled={profileBusy}
                >
                  استعادة
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-az-gold" aria-hidden="true" />
                كلمة المرور
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={savePassword} className="space-y-4">
                <NoticeBanner notice={passwordNotice} />

                <PasswordInput
                  id="account-current-password"
                  label="كلمة المرور الحالية"
                  value={passwords.current}
                  onChange={(value) =>
                    setPasswords((current) => ({ ...current, current: value }))
                  }
                  visible={visible.current}
                  onToggle={() =>
                    setVisible((current) => ({
                      ...current,
                      current: !current.current,
                    }))
                  }
                  autoComplete="current-password"
                  disabled={passwordBusy}
                />

                <PasswordInput
                  id="account-new-password"
                  label="كلمة المرور الجديدة"
                  value={passwords.next}
                  onChange={(value) =>
                    setPasswords((current) => ({ ...current, next: value }))
                  }
                  visible={visible.next}
                  onToggle={() =>
                    setVisible((current) => ({
                      ...current,
                      next: !current.next,
                    }))
                  }
                  autoComplete="new-password"
                  disabled={passwordBusy}
                />

                {passwords.next ? (
                  <div className="space-y-2">
                    <div className="flex items-center gap-1" aria-hidden="true">
                      {PASSWORD_RULES.map((rule, index) => (
                        <span
                          key={rule.key}
                          className={cn(
                            "h-1.5 flex-1 rounded-full",
                            index >= strength.met
                              ? "bg-az-subtle"
                              : strength.level === "weak"
                                ? "bg-az-danger"
                                : strength.level === "fair"
                                  ? "bg-az-warn"
                                  : strength.level === "good"
                                    ? "bg-az-info"
                                    : "bg-az-ok",
                          )}
                        />
                      ))}
                    </div>
                    <p
                      role="status"
                      className="text-[11px] font-semibold text-az-muted"
                    >
                      قوة كلمة المرور: {strength.label}
                    </p>
                    <ul className="grid gap-1 sm:grid-cols-2">
                      {PASSWORD_RULES.map((rule) => {
                        const met = rule.test(passwords.next);
                        return (
                          <li
                            key={rule.key}
                            className={cn(
                              "flex items-center gap-1.5 text-[11px]",
                              met ? "text-az-ok" : "text-az-muted",
                            )}
                          >
                            {met ? (
                              <Check
                                className="h-3 w-3 shrink-0"
                                aria-hidden="true"
                              />
                            ) : (
                              <X
                                className="h-3 w-3 shrink-0"
                                aria-hidden="true"
                              />
                            )}
                            {rule.label}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ) : null}

                <PasswordInput
                  id="account-confirm-password"
                  label="تأكيد كلمة المرور الجديدة"
                  value={passwords.confirm}
                  onChange={(value) =>
                    setPasswords((current) => ({ ...current, confirm: value }))
                  }
                  visible={visible.confirm}
                  onToggle={() =>
                    setVisible((current) => ({
                      ...current,
                      confirm: !current.confirm,
                    }))
                  }
                  autoComplete="new-password"
                  disabled={passwordBusy}
                />

                <div className="border-t border-az-line pt-3">
                  <Button
                    type="submit"
                    disabled={passwordBusy}
                    aria-busy={passwordBusy}
                  >
                    {passwordBusy ? (
                      <Loader2
                        className="h-4 w-4 animate-spin"
                        aria-hidden="true"
                      />
                    ) : (
                      <KeyRound className="h-4 w-4" aria-hidden="true" />
                    )}
                    تحديث كلمة المرور
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck
                  className="h-4 w-4 text-az-gold"
                  aria-hidden="true"
                />
                الجلسة والأمان
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <NoticeBanner notice={sessionNotice} />

              <div className="flex items-start gap-2.5 rounded-az-sm border border-az-line bg-az-subtle p-3">
                <MonitorSmartphone
                  className="mt-0.5 h-4 w-4 shrink-0 text-az-muted"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-az-ink">
                    الجلسة الحالية
                  </p>
                  <p className="mt-0.5 text-[11px] leading-5 text-az-muted">
                    آخر تسجيل دخول:{" "}
                    {lastSignIn ? formatAbsoluteTime(lastSignIn) : "غير متاح"}
                  </p>
                </div>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() => void revokeOthers()}
                disabled={revokeBusy}
                aria-busy={revokeBusy}
              >
                {revokeBusy ? (
                  <Loader2
                    className="h-3.5 w-3.5 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <ShieldCheck
                    className="h-3.5 w-3.5"
                    aria-hidden="true"
                  />
                )}
                إنهاء جميع الجلسات الأخرى
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
