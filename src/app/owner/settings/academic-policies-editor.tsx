"use client";

import {
  AlertCircle,
  Calculator,
  CheckCircle2,
  RotateCcw,
  Save,
  Sigma,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Pill } from "@/components/ui/pill";
import { cn } from "@/lib/cn";
import {
  POINT_SOURCE_LABELS,
  updateAcademicPolicies,
  type EditableAcademicPolicies,
} from "@/lib/owner/settings";

type Notice = {
  kind: "success" | "error";
  text: string;
} | null;

type PolicyForm = {
  course_target_points: string;
  course_pass_points: string;
  lecture_count_cap: string;
  assignment_count_cap: string;
  point_sources: string[];
};

function toForm(values: EditableAcademicPolicies): PolicyForm {
  return {
    course_target_points: String(values.course_target_points),
    course_pass_points: String(values.course_pass_points),
    lecture_count_cap: String(values.lecture_count_cap),
    assignment_count_cap: String(values.assignment_count_cap),
    point_sources: [...values.point_sources],
  };
}

function parseForm(form: PolicyForm): EditableAcademicPolicies {
  return {
    course_target_points: Number(form.course_target_points),
    course_pass_points: Number(form.course_pass_points),
    lecture_count_cap: Number(form.lecture_count_cap),
    assignment_count_cap: Number(form.assignment_count_cap),
    point_sources: [...form.point_sources].sort(),
  };
}

function normalized(values: EditableAcademicPolicies): EditableAcademicPolicies {
  return {
    ...values,
    point_sources: [...values.point_sources].sort(),
  };
}

export function AcademicPoliciesEditor({
  initial,
}: {
  initial: EditableAcademicPolicies;
}) {
  const [saved, setSaved] = useState(() => normalized(initial));
  const [form, setForm] = useState(() => toForm(initial));
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  const current = useMemo(() => parseForm(form), [form]);
  const dirty = JSON.stringify(normalized(current)) !== JSON.stringify(saved);

  function setField(key: keyof PolicyForm, value: string | string[]) {
    setForm((existing) => ({ ...existing, [key]: value }));
    setNotice(null);
  }

  function toggleSource(source: string) {
    const sources = form.point_sources.includes(source)
      ? form.point_sources.filter((item) => item !== source)
      : [...form.point_sources, source];
    setField("point_sources", sources);
  }

  function reset() {
    setForm(toForm(saved));
    setNotice(null);
  }

  async function save() {
    if (busy || !dirty) return;

    if (!Number.isFinite(current.course_target_points) || current.course_target_points <= 0) {
      setNotice({ kind: "error", text: "النقاط المستهدفة يجب أن تكون أكبر من صفر." });
      return;
    }
    if (!Number.isFinite(current.course_pass_points) || current.course_pass_points <= 0) {
      setNotice({ kind: "error", text: "حد النجاح يجب أن يكون أكبر من صفر." });
      return;
    }
    if (current.course_pass_points >= current.course_target_points) {
      setNotice({
        kind: "error",
        text: "حد النجاح يجب أن يكون أقل من النقاط المستهدفة.",
      });
      return;
    }
    if (
      !Number.isInteger(current.lecture_count_cap) ||
      current.lecture_count_cap < 1 ||
      current.lecture_count_cap > 50
    ) {
      setNotice({
        kind: "error",
        text: "عدد المحاضرات المحتسبة يجب أن يكون عددًا صحيحًا بين 1 و50.",
      });
      return;
    }
    if (
      !Number.isInteger(current.assignment_count_cap) ||
      current.assignment_count_cap < 1 ||
      current.assignment_count_cap > 50
    ) {
      setNotice({
        kind: "error",
        text: "عدد الواجبات المحتسبة يجب أن يكون عددًا صحيحًا بين 1 و50.",
      });
      return;
    }
    if (current.point_sources.length === 0) {
      setNotice({ kind: "error", text: "اختر مصدرًا واحدًا على الأقل للنقاط." });
      return;
    }

    const changed: Partial<EditableAcademicPolicies> = {};
    if (current.course_target_points !== saved.course_target_points) {
      changed.course_target_points = current.course_target_points;
    }
    if (current.course_pass_points !== saved.course_pass_points) {
      changed.course_pass_points = current.course_pass_points;
    }
    if (current.lecture_count_cap !== saved.lecture_count_cap) {
      changed.lecture_count_cap = current.lecture_count_cap;
    }
    if (current.assignment_count_cap !== saved.assignment_count_cap) {
      changed.assignment_count_cap = current.assignment_count_cap;
    }
    if (
      JSON.stringify(normalized(current).point_sources) !==
      JSON.stringify(saved.point_sources)
    ) {
      changed.point_sources = normalized(current).point_sources;
    }

    setBusy(true);
    setNotice(null);
    try {
      const result = await updateAcademicPolicies(changed);
      if (!result.ok) {
        setNotice({ kind: "error", text: result.error });
        return;
      }
      setSaved(normalized(current));
      setForm(toForm(current));
      setNotice({
        kind: "success",
        text: "تم حفظ السياسات. أعد احتساب النتائج لتطبيقها على البيانات الحالية.",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle className="flex items-center gap-2">
            <Sigma className="h-4 w-4 text-az-gold" aria-hidden="true" />
            السياسات الأكاديمية
          </CardTitle>
          <p className="mt-1 text-[11px] text-az-muted">
            القيم التي تستخدمها المنصة في احتساب النقاط والنتائج.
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
          <Button variant="outline" size="sm" onClick={reset} disabled={!dirty || busy}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            استعادة
          </Button>
          <Button
            variant="gold"
            size="sm"
            onClick={() => void save()}
            disabled={!dirty || busy}
            aria-busy={busy}
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            {busy ? "جارٍ الحفظ…" : "حفظ السياسات"}
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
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

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field
            id="policy-target-points"
            label="النقاط المستهدفة للمقرر"
            hint="المجموع الأقصى لكل مقرر."
          >
            <Input
              id="policy-target-points"
              type="number"
              min={1}
              value={form.course_target_points}
              onChange={(event) =>
                setField("course_target_points", event.target.value)
              }
              disabled={busy}
              dir="ltr"
            />
          </Field>

          <Field
            id="policy-pass-points"
            label="حد النجاح الإداري"
            hint="يجب أن يكون أقل من المستهدف."
          >
            <Input
              id="policy-pass-points"
              type="number"
              min={1}
              value={form.course_pass_points}
              onChange={(event) =>
                setField("course_pass_points", event.target.value)
              }
              disabled={busy}
              dir="ltr"
            />
          </Field>

          <Field
            id="policy-lecture-cap"
            label="المحاضرات المحتسبة"
            hint="عدد المحاضرات الأولى التي تُحسب."
          >
            <Input
              id="policy-lecture-cap"
              type="number"
              min={1}
              max={50}
              step={1}
              value={form.lecture_count_cap}
              onChange={(event) =>
                setField("lecture_count_cap", event.target.value)
              }
              disabled={busy}
              dir="ltr"
            />
          </Field>

          <Field
            id="policy-assignment-cap"
            label="الواجبات المحتسبة"
            hint="عدد أفضل الواجبات لكل مقرر."
          >
            <Input
              id="policy-assignment-cap"
              type="number"
              min={1}
              max={50}
              step={1}
              value={form.assignment_count_cap}
              onChange={(event) =>
                setField("assignment_count_cap", event.target.value)
              }
              disabled={busy}
              dir="ltr"
            />
          </Field>
        </div>

        <fieldset className="space-y-2">
          <legend className="text-xs font-semibold text-az-ink">
            مصادر النقاط المحتسبة
          </legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {Object.entries(POINT_SOURCE_LABELS).map(([key, label]) => (
              <label
                key={key}
                className="flex items-center gap-2 rounded-az-sm border border-az-line bg-az-surface px-3 py-2 text-xs text-az-ink"
              >
                <input
                  type="checkbox"
                  checked={form.point_sources.includes(key)}
                  onChange={() => toggleSource(key)}
                  disabled={busy}
                  className="h-4 w-4 accent-az-gold"
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-az-sm border border-az-gold/25 bg-az-gold/10 px-3 py-2 text-[11px] leading-5 text-az-muted">
          <span className="flex items-start gap-1.5">
            <Calculator className="mt-0.5 h-3.5 w-3.5 shrink-0 text-az-gold-dark" aria-hidden="true" />
            تغيير هذه القيم لا يعدّل النتائج السابقة تلقائيًا.
          </span>
          <Link
            href="/owner/academic/"
            className="inline-flex items-center gap-1 font-bold text-az-gold-dark hover:underline"
          >
            إعادة احتساب النتائج
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
