"use client";

import {
  AlertCircle,
  Bot,
  Building2,
  CheckCircle2,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldCheck,
  Stamp,
  WifiOff,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Pill } from "@/components/ui/pill";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import {
  EDITABLE_SETTING_KEYS,
  editableSettingsFromRows,
  updateOwnerSettings,
  type EditableSettings,
} from "@/lib/owner/settings";
import { useOwnerSettings } from "@/lib/owner/use-owner-settings";
import { academicPoliciesFromRows } from "@/lib/owner/settings";
import { AcademicPoliciesEditor } from "./academic-policies-editor";

type Notice = {
  kind: "success" | "error";
  text: string;
} | null;

function normalizeSettings(values: EditableSettings): EditableSettings {
  return {
    platform_name: values.platform_name.trim(),
    platform_tagline: values.platform_tagline.trim(),
    watermark_text: values.watermark_text.trim(),
    watermark_latin: values.watermark_latin.trim(),
    ai_provider: "gemini",
    ai_model: values.ai_model.trim(),
  };
}

function SettingsEditor({
  initial,
  aiEnabled,
}: {
  initial: EditableSettings;
  aiEnabled: boolean;
}) {
  const [saved, setSaved] = useState(() => normalizeSettings(initial));
  const [form, setForm] = useState(() => normalizeSettings(initial));
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  const dirty = useMemo(
    () => JSON.stringify(normalizeSettings(form)) !== JSON.stringify(saved),
    [form, saved],
  );

  function setField<K extends keyof EditableSettings>(
    key: K,
    value: EditableSettings[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
    setNotice(null);
  }

  function reset() {
    setForm(saved);
    setNotice(null);
  }

  async function save() {
    if (busy || !dirty) return;

    const next = normalizeSettings(form);
    if (next.platform_name.length < 2) {
      setNotice({ kind: "error", text: "اسم المنصة يجب أن يكون حرفين على الأقل." });
      return;
    }
    if (next.platform_tagline.length > 300) {
      setNotice({ kind: "error", text: "الوصف المختصر أطول من الحد المسموح." });
      return;
    }
    if (next.watermark_text.length > 200 || next.watermark_latin.length > 200) {
      setNotice({ kind: "error", text: "نص العلامة المائية أطول من الحد المسموح." });
      return;
    }
    if (next.ai_model.length < 2) {
      setNotice({ kind: "error", text: "أدخل اسم نموذج المساعد." });
      return;
    }

    const changed: Partial<EditableSettings> = {};
    for (const key of EDITABLE_SETTING_KEYS) {
      if (next[key] !== saved[key]) {
        changed[key] = next[key];
      }
    }

    setBusy(true);
    setNotice(null);
    try {
      const result = await updateOwnerSettings(changed);
      if (!result.ok) {
        setNotice({ kind: "error", text: result.error });
        return;
      }
      setSaved(next);
      setForm(next);
      setNotice({ kind: "success", text: "تم حفظ الإعدادات بنجاح." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-az-ink">الإعدادات</h2>
          <p className="mt-1 text-xs text-az-muted">
            هوية المنصة والعلامة المائية وإعدادات المساعد الذكي.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {dirty ? (
            <Pill tone="warning" size="sm" dot>
              تغييرات غير محفوظة
            </Pill>
          ) : (
            <Pill tone="success" size="sm" dot>
              محفوظ
            </Pill>
          )}
          <Button
            variant="outline"
            onClick={reset}
            disabled={!dirty || busy}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            استعادة
          </Button>
          <Button
            variant="gold"
            onClick={() => void save()}
            disabled={!dirty || busy}
            aria-busy={busy}
          >
            {busy ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {busy ? "جارٍ الحفظ…" : "حفظ التغييرات"}
          </Button>
        </div>
      </div>

      {notice ? (
        <div
          role={notice.kind === "error" ? "alert" : "status"}
          className={cn(
            "flex items-start gap-2 rounded-az-sm border px-3 py-2 text-xs leading-5",
            notice.kind === "error"
              ? "border-az-danger/20 bg-az-danger-bg text-az-danger"
              : "border-az-ok/20 bg-az-ok-bg text-az-ok",
          )}
        >
          {notice.kind === "success" ? (
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          )}
          <span>{notice.text}</span>
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-az-gold" aria-hidden="true" />
              هوية المنصة
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Field id="setting-platform-name" label="اسم المنصة" required>
              <Input
                id="setting-platform-name"
                value={form.platform_name}
                onChange={(event) => setField("platform_name", event.target.value)}
                disabled={busy}
                maxLength={120}
              />
            </Field>

            <Field
              id="setting-platform-tagline"
              label="الوصف المختصر"
              hint="يظهر تحت اسم المنصة في الواجهات العامة."
            >
              <Textarea
                id="setting-platform-tagline"
                rows={3}
                value={form.platform_tagline}
                onChange={(event) =>
                  setField("platform_tagline", event.target.value)
                }
                disabled={busy}
                maxLength={300}
              />
            </Field>

            <div className="rounded-az-md border border-az-line bg-az-navy p-4 text-white">
              <p className="text-[10px] font-semibold text-white/50">
                معاينة الهوية
              </p>
              <p className="mt-2 text-base font-bold">
                {form.platform_name || "اسم المنصة"}
              </p>
              <p className="mt-1 text-xs leading-6 text-white/65">
                {form.platform_tagline || "الوصف المختصر للمنصة"}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Stamp className="h-4 w-4 text-az-gold" aria-hidden="true" />
              العلامة المائية
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Field id="setting-watermark-text" label="النص العربي">
              <Input
                id="setting-watermark-text"
                value={form.watermark_text}
                onChange={(event) =>
                  setField("watermark_text", event.target.value)
                }
                disabled={busy}
                maxLength={200}
              />
            </Field>

            <Field id="setting-watermark-latin" label="النص اللاتيني">
              <Input
                id="setting-watermark-latin"
                dir="ltr"
                value={form.watermark_latin}
                onChange={(event) =>
                  setField("watermark_latin", event.target.value)
                }
                disabled={busy}
                maxLength={200}
              />
            </Field>

            <div className="relative overflow-hidden rounded-az-md border border-az-line bg-az-navy-deep p-4">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 grid place-items-center opacity-20"
              >
                <div className="text-center">
                  <p className="text-sm font-bold text-az-gold-light">
                    {form.watermark_text || "العلامة المائية"}
                  </p>
                  <p className="mt-1 text-[10px] text-white">
                    {form.watermark_latin || "Watermark"}
                  </p>
                </div>
              </div>
              <p className="relative text-[10px] font-semibold text-white/50">
                معاينة العلامة المائية
              </p>
              <div className="relative mt-4 h-20 rounded-az-sm border border-white/10 bg-white/5" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bot className="h-4 w-4 text-az-gold" aria-hidden="true" />
            المساعد الذكي
          </CardTitle>
          <Pill tone={aiEnabled ? "success" : "warning"} size="sm" dot>
            {aiEnabled ? "المفتاح مضاف" : "المفتاح غير مضاف"}
          </Pill>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field
            id="setting-ai-provider"
            label="المزوّد"
            hint="Gemini هو المزوّد المدعوم حاليًا."
          >
            <Select
              id="setting-ai-provider"
              value={form.ai_provider || "gemini"}
              onChange={(event) => setField("ai_provider", event.target.value)}
              disabled={busy}
            >
              <option value="gemini">Gemini</option>
            </Select>
          </Field>

          <Field
            id="setting-ai-model"
            label="النموذج"
            hint="اسم النموذج كما هو لدى المزوّد."
          >
            <Input
              id="setting-ai-model"
              dir="ltr"
              value={form.ai_model}
              onChange={(event) => setField("ai_model", event.target.value)}
              disabled={busy}
              maxLength={120}
              placeholder="gemini-2.5-flash"
            />
          </Field>

          <p className="sm:col-span-2 flex items-start gap-2 rounded-az-sm border border-az-line bg-az-subtle px-3 py-2 text-[11px] leading-5 text-az-muted">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-az-gold-dark" aria-hidden="true" />
            مفتاح API لا يُعرض في الواجهة. تتم إدارته من إعدادات Supabase
            الآمنة، وتظهر هنا حالة إضافته فقط.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-10 w-64" />
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-80 w-full" />
        <Skeleton className="h-80 w-full" />
      </div>
      <Skeleton className="h-56 w-full" />
    </div>
  );
}

export function SettingsPage() {
  const { status, settings, academicPolicies, aiEnabled, refresh } =
    useOwnerSettings();

  if (status === "loading") {
    return <LoadingState />;
  }

  if (status === "error") {
    return (
      <EmptyState
        icon={WifiOff}
        title="تعذّر تحميل الإعدادات"
        description="تحقّق من الاتصال وصلاحية الحساب ثم أعد المحاولة."
        action={
          <Button variant="outline" onClick={() => void refresh()}>
            إعادة المحاولة
          </Button>
        }
      />
    );
  }

  const initial = editableSettingsFromRows(settings);
  const academicInitial = academicPoliciesFromRows(academicPolicies);

  return (
    <div className="space-y-4">
      <SettingsEditor
        key={JSON.stringify(initial)}
        initial={initial}
        aiEnabled={aiEnabled}
      />
      <AcademicPoliciesEditor
        key={JSON.stringify(academicInitial)}
        initial={academicInitial}
      />
    </div>
  );
}
