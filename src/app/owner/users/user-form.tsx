"use client";

import { Loader2 } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { getSupabaseClient } from "@/lib/supabase";
import {
  allocatePlatformId,
  generateTemporaryPassword,
  invokeOwnerAdmin,
  ownerAdminResponseError,
} from "@/lib/owner/admin";
import type { OwnerUser } from "@/lib/owner/users";

export type UserFormSaveResult =
  | { kind: "created"; name: string; platformId: string; password: string }
  | { kind: "updated"; name: string; warning?: string };

type UserFormModalProps = {
  user: OwnerUser | null;
  onClose: () => void;
  onSaved: (result: UserFormSaveResult) => void;
};

const TRACKS = [
  { value: "bachelor_m", label: "بكالوريوس · ذكور" },
  { value: "bachelor_f", label: "بكالوريوس · إناث" },
  { value: "equiv", label: "معادل" },
  { value: "external", label: "خارجي" },
  { value: "grad", label: "دراسات عليا" },
];

const LEVELS = [
  { value: "1", label: "الأول" },
  { value: "2", label: "الثاني" },
  { value: "3", label: "الثالث" },
  { value: "4", label: "الرابع" },
];

export function UserFormModal({ user, onClose, onSaved }: UserFormModalProps) {
  const formId = useId();
  const isEdit = Boolean(user);

  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [role, setRole] = useState(user?.role ?? "student");
  const [track, setTrack] = useState(user?.track ?? "");
  const [level, setLevel] = useState(user?.level ? String(user.level) : "");
  const [universityId, setUniversityId] = useState(user?.university_id ?? "");
  const [gender, setGender] = useState(user?.gender ?? "");
  const [position, setPosition] = useState(user?.position ?? "");
  const [platformId, setPlatformId] = useState(user?.platform_id ?? "");
  const [mustChange, setMustChange] = useState(
    user ? user.must_change_password : true,
  );
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const isStudent = role === "student";
  const isBachelor = track === "bachelor_m" || track === "bachelor_f";

  function fail(message: string) {
    setFormError(message);
    setBusy(false);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    setFormError(null);

    if (!trimmedName) {
      fail("الاسم مطلوب.");
      return;
    }

    if (
      trimmedEmail &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)
    ) {
      fail("صيغة البريد الإلكتروني غير صحيحة.");
      return;
    }

    if (isStudent && !track) {
      fail("اختر مسار الطالب.");
      return;
    }

    setBusy(true);

    try {
      if (!user) {
        const allocation = await allocatePlatformId(
          role,
          isStudent ? track : undefined,
        );

        if (!allocation.ok) {
          fail("تعذّر حجز رمز المنصة لهذا الدور والمسار. حاول مرة أخرى.");
          return;
        }

        const password = generateTemporaryPassword();
        const result = await invokeOwnerAdmin({
          op: "create",
          platform_id: allocation.platformId,
          password,
          name: trimmedName,
          email: trimmedEmail || null,
          phone: phone.trim() || null,
          role,
          track: isStudent ? track : null,
          level: isBachelor && level ? Number(level) : null,
          university_id: isStudent ? universityId.trim() || null : null,
          gender: isStudent ? gender || null : null,
          position: isStudent ? null : position.trim() || null,
        });

        if (result.ok !== true) {
          fail(ownerAdminResponseError(result));
          return;
        }

        onSaved({
          kind: "created",
          name: trimmedName,
          platformId: allocation.platformId,
          password,
        });
        return;
      }

      const platform = platformId.trim().toUpperCase();
      if (!platform) {
        fail("رمز المنصة مطلوب.");
        return;
      }

      const supabase = getSupabaseClient();
      const { data, error } = await supabase.rpc("management_update_user", {
        p_user_id: user.id,
        p_name: trimmedName,
        p_email: trimmedEmail,
        p_phone: phone.trim(),
        p_university_id: isStudent ? universityId.trim() : undefined,
        p_platform_id: platform,
        p_role: role,
        p_track: isStudent ? track : undefined,
        p_level: isBachelor && level ? Number(level) : undefined,
        p_gender: isStudent ? gender || undefined : undefined,
        p_position: isStudent ? undefined : position.trim(),
      });

      if (error) {
        fail("تعذّر حفظ التعديلات. حاول مرة أخرى.");
        return;
      }

      const saved = data as { ok?: boolean; error?: string } | null;
      if (saved?.ok !== true) {
        fail(String(saved?.error || "تعذّر حفظ التعديلات."));
        return;
      }

      let warning: string | undefined;
      const identityChanged =
        user.role !== role ||
        String(user.platform_id ?? "").toUpperCase() !== platform;

      if (identityChanged) {
        const synced = await invokeOwnerAdmin({
          op: "sync_auth_identity",
          user_id: user.id,
          role,
          platform_id: platform,
        });

        if (synced.ok !== true) {
          warning =
            "حُفظت التعديلات، لكن تعذّرت مزامنة هوية الدخول. راجع كلمة المرور أو أعد إنشاء الدخول.";
        }
      }

      const { error: flagError } = await supabase.rpc(
        "management_flag_password_change",
        { p_user_id: user.id, p_value: mustChange },
      );

      if (!warning && flagError) {
        warning =
          "حُفظت التعديلات، لكن تعذّر تحديث إلزام تغيير كلمة المرور.";
      }

      onSaved({ kind: "updated", name: trimmedName, warning });
    } catch {
      fail("تعذّر تنفيذ العملية. حاول مرة أخرى.");
    }
  }

  return (
    <Modal
      open
      onClose={() => {
        if (!busy) onClose();
      }}
      title={isEdit ? "تعديل مستخدم" : "إضافة مستخدم"}
      description={
        isEdit
          ? `تعديل بيانات «${user?.name}».`
          : "أدخل بيانات الحساب؛ سيُحدَّد رمز المنصة تلقائيًا حسب الدور والمسار."
      }
      size="lg"
      closeOnBackdrop={!busy}
      closeOnEscape={!busy}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            إلغاء
          </Button>
          <Button
            type="submit"
            form={formId}
            disabled={busy}
            aria-busy={busy}
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : null}
            {isEdit ? "حفظ التعديلات" : "إنشاء الحساب"}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError ? (
          <p
            role="alert"
            className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs leading-5 text-az-danger"
          >
            {formError}
          </p>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            id="user-form-name"
            label="الاسم"
            required
            className="sm:col-span-2"
          >
            <Input
              id="user-form-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={120}
              autoComplete="name"
              required
            />
          </Field>

          <Field
            id="user-form-email"
            label="البريد الإلكتروني (اختياري)"
            hint="اختياري للمراسلة؛ تسجيل الدخول يتم برمز المنصة."
          >
            <Input
              id="user-form-email"
              type="email"
              dir="ltr"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              aria-describedby="user-form-email-hint"
            />
          </Field>

          <Field id="user-form-phone" label="الهاتف">
            <Input
              id="user-form-phone"
              type="tel"
              dir="ltr"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              autoComplete="tel"
            />
          </Field>

          <Field id="user-form-role" label="الدور" required>
            <Select
              id="user-form-role"
              value={role}
              onChange={(event) => {
                const next = event.target.value;
                setRole(next);
                if (next !== "student") {
                  setTrack("");
                  setLevel("");
                  setUniversityId("");
                  setGender("");
                }
              }}
            >
              <option value="student">طالب</option>
              <option value="teacher">أستاذ</option>
              <option value="assistant">مساعد</option>
            </Select>
          </Field>

          {isEdit ? (
            <Field
              id="user-form-platform"
              label="رمز المنصة"
              hint="معرّف الدخول؛ يُشتق منه بريد حساب الدخول."
              required
            >
              <Input
                id="user-form-platform"
                dir="ltr"
                value={platformId}
                onChange={(event) => setPlatformId(event.target.value)}
                aria-describedby="user-form-platform-hint"
                maxLength={12}
                required
              />
            </Field>
          ) : (
            <div className="flex items-end">
              <p className="w-full rounded-az-sm border border-dashed border-az-line bg-az-subtle px-3 py-2.5 text-[11px] leading-5 text-az-muted">
                يُحدَّد رمز المنصة تلقائيًا حسب الدور والمسار.
              </p>
            </div>
          )}

          {isStudent ? (
            <>
              <Field id="user-form-track" label="المسار" required>
                <Select
                  id="user-form-track"
                  value={track}
                  onChange={(event) => {
                    const next = event.target.value;
                    setTrack(next);
                    if (next !== "bachelor_m" && next !== "bachelor_f") {
                      setLevel("");
                    }
                  }}
                >
                  <option value="">— اختر المسار —</option>
                  {TRACKS.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </Select>
              </Field>

              {isBachelor ? (
                <Field id="user-form-level" label="المستوى">
                  <Select
                    id="user-form-level"
                    value={level}
                    onChange={(event) => setLevel(event.target.value)}
                  >
                    <option value="">—</option>
                    {LEVELS.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </Select>
                </Field>
              ) : null}

              <Field id="user-form-university" label="الرقم الجامعي">
                <Input
                  id="user-form-university"
                  dir="ltr"
                  value={universityId}
                  onChange={(event) => setUniversityId(event.target.value)}
                />
              </Field>

              <Field id="user-form-gender" label="النوع">
                <Select
                  id="user-form-gender"
                  value={gender}
                  onChange={(event) => setGender(event.target.value)}
                >
                  <option value="">—</option>
                  <option value="M">ذكر</option>
                  <option value="F">أنثى</option>
                </Select>
              </Field>
            </>
          ) : (
            <Field
              id="user-form-position"
              label="الوظيفة"
              className="sm:col-span-2"
            >
              <Input
                id="user-form-position"
                value={position}
                onChange={(event) => setPosition(event.target.value)}
              />
            </Field>
          )}
        </div>

        <label className="flex items-center gap-2 text-xs font-medium text-az-ink">
          <input
            type="checkbox"
            checked={mustChange}
            onChange={(event) => setMustChange(event.target.checked)}
            className="h-4 w-4 accent-az-gold"
          />
          إجبار تغيير كلمة المرور عند الدخول
        </label>
      </form>
    </Modal>
  );
}
