"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Scale,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import {
  ACADEMY_LOGIN_PATH,
  loginErrorMessage,
  loginIdentifierError,
  portalHome,
  safeNextPath,
} from "@/lib/auth/login";
import { useAuth } from "@/lib/auth/session";
import { getSupabaseClient } from "@/lib/supabase";
import { supabaseEnv } from "@/lib/supabase/env";

type MessageKind = "error" | "info" | "success";

type LoginResponse = {
  ok?: boolean;
  error?: string;
  access_token?: string;
  refresh_token?: string;
};

export function LoginForm() {
  const router = useRouter();
  const { status, profile } = useAuth();
  const submittedRef = useRef(false);
  const identifierId = useId();
  const passwordId = useId();
  const identifierHelpId = useId();
  const messageId = useId();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [identifierInvalid, setIdentifierInvalid] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{
    kind: MessageKind;
    text: string;
  } | null>(null);

  const showMessage = (kind: MessageKind, text: string) =>
    setMessage({ kind, text });

  // جلسة قائمة أصلًا: لا داعي لعرض النموذج مرة أخرى.
  useEffect(() => {
    if (submittedRef.current || status !== "authenticated" || !profile) {
      return;
    }
    const next = safeNextPath(
      new URLSearchParams(window.location.search).get("next"),
    );
    router.replace(next ?? portalHome(profile.role, profile.platform_id));
  }, [status, profile, router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (busy) {
      return;
    }

    const value = identifier.trim();
    const identifierError = loginIdentifierError(value);

    setIdentifierInvalid(Boolean(identifierError));

    if (identifierError || !password) {
      showMessage("error", identifierError ?? "أدخل الرمز وكلمة المرور.");
      return;
    }

    setBusy(true);
    submittedRef.current = true;
    showMessage("info", "جارٍ الدخول…");

    try {
      const response = await fetch(
        `${supabaseEnv.url}${ACADEMY_LOGIN_PATH}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            apikey: supabaseEnv.anonKey,
          },
          body: JSON.stringify({
            platformId: value.toLowerCase(),
            password,
          }),
        },
      );

      const body = (await response.json().catch(() => ({}))) as LoginResponse;

      if (!response.ok || body.ok !== true) {
        showMessage("error", loginErrorMessage(body.error));
        setBusy(false);
        return;
      }

      if (!body.access_token || !body.refresh_token) {
        showMessage("error", "تعذّر إنشاء الجلسة. حاول مرة أخرى.");
        setBusy(false);
        return;
      }

      const supabase = getSupabaseClient();
      const { error: sessionError } = await supabase.auth.setSession({
        access_token: body.access_token,
        refresh_token: body.refresh_token,
      });

      if (sessionError) {
        showMessage("error", "تعذّر إنشاء الجلسة. حاول مرة أخرى.");
        setBusy(false);
        return;
      }

      const { data: profileRows } = await supabase.rpc("my_profile");
      const profile = profileRows?.[0] ?? null;

      const { data: userData } = await supabase.auth.getUser();
      const authRole = userData.user?.app_metadata?.role;
      const authPlatformId = userData.user?.user_metadata?.platform_id;

      showMessage("success", "تم الدخول. جارٍ التحويل…");
      const destination =
        safeNextPath(new URLSearchParams(window.location.search).get("next")) ??
        portalHome(
          profile?.role ?? (typeof authRole === "string" ? authRole : null),
          profile?.platform_id ??
            (typeof authPlatformId === "string" ? authPlatformId : null),
        );
      router.replace(destination);
    } catch {
      showMessage("error", "تعذّر الاتصال بالخادم. حاول مرة أخرى.");
      setBusy(false);
    }
  }

  return (
    <section
      aria-labelledby="login-heading"
      className="rounded-az-xl border border-white/12 bg-white/[0.07] p-6 shadow-2xl backdrop-blur-sm sm:p-8"
    >
      <div className="mb-6 flex items-center gap-3 lg:hidden">
        <span className="grid h-11 w-11 place-items-center rounded-az-md border border-az-gold/40 bg-az-gold/15 text-az-gold-light">
          <Scale className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <p className="text-sm font-bold text-white">أكاديمية آل الزين</p>
          <p className="text-xs text-white/50">للعلوم القانونية والعدلية</p>
        </div>
      </div>

      <h1 id="login-heading" className="text-2xl font-bold text-white">
        تسجيل الدخول
      </h1>
      <p className="mt-2 text-sm leading-6 text-white/55">
        أدخل رمز المنصة وكلمة المرور للوصول إلى بوابتك.
      </p>

      <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
        <div>
          <label
            htmlFor={identifierId}
            className="text-xs font-semibold text-white/70"
          >
            رمز المنصة
          </label>
          <input
            id={identifierId}
            name="identifier"
            type="text"
            dir="ltr"
            inputMode="text"
            autoComplete="username"
            autoCapitalize="characters"
            spellCheck={false}
            autoFocus
            required
            value={identifier}
            onChange={(event) => {
              setIdentifier(event.target.value);
              setIdentifierInvalid(false);
            }}
            aria-describedby={identifierHelpId}
            aria-invalid={identifierInvalid || undefined}
            placeholder="BF0001"
            className="mt-1.5 h-11 w-full rounded-az-sm border border-white/15 bg-az-navy-deep/40 px-3 text-sm tracking-widest text-white transition-colors placeholder:tracking-normal placeholder:text-white/25 hover:border-white/25 focus:border-az-gold/60 focus:outline-none disabled:opacity-60"
            disabled={busy}
          />
          <p id={identifierHelpId} className="mt-1.5 text-[11px] text-white/40">
            حرفان ثم 3–4 أرقام، مثل BF0001 أو AD0001.
          </p>
        </div>

        <div>
          <label
            htmlFor={passwordId}
            className="text-xs font-semibold text-white/70"
          >
            كلمة المرور
          </label>
          <div className="relative mt-1.5">
            <input
              id={passwordId}
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="h-11 w-full rounded-az-sm border border-white/15 bg-az-navy-deep/40 px-3 pe-11 text-sm text-white transition-colors placeholder:text-white/25 hover:border-white/25 focus:border-az-gold/60 focus:outline-none disabled:opacity-60"
              placeholder="••••••••"
              disabled={busy}
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={
                showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"
              }
              aria-pressed={showPassword}
              className="absolute inset-y-0 end-1 my-auto grid h-9 w-9 place-items-center rounded-az-sm text-white/45 transition-colors hover:bg-white/10 hover:text-white"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {message ? (
          <div
            id={messageId}
            role={message.kind === "error" ? "alert" : "status"}
            aria-live={message.kind === "error" ? "assertive" : "polite"}
            className={cn(
              "flex items-start gap-2 rounded-az-sm border px-3 py-2 text-xs leading-5",
              message.kind === "error" &&
                "border-red-400/30 bg-red-500/10 text-red-200",
              message.kind === "success" &&
                "border-emerald-400/30 bg-emerald-500/10 text-emerald-200",
              message.kind === "info" &&
                "border-white/15 bg-white/5 text-white/70",
            )}
          >
            {message.kind === "error" ? (
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
            ) : message.kind === "success" ? (
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
            ) : (
              <Loader2
                className="mt-0.5 h-4 w-4 shrink-0 animate-spin"
                aria-hidden="true"
              />
            )}
            <span>{message.text}</span>
          </div>
        ) : null}

        <Button
          type="submit"
          variant="gold"
          size="lg"
          fullWidth
          disabled={busy}
          aria-busy={busy}
        >
          {busy ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : null}
          {busy ? "جارٍ الدخول…" : "تسجيل الدخول"}
        </Button>
      </form>

      <div className="mt-6 flex items-center justify-between gap-3 border-t border-white/10 pt-4 text-xs">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-white/55 transition-colors hover:text-white"
        >
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          العودة للرئيسية
        </Link>
        <span className="text-white/35">الدخول عبر Supabase</span>
      </div>
    </section>
  );
}
