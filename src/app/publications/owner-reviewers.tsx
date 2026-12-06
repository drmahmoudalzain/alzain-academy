"use client";

import { Loader2, RefreshCw, ShieldCheck, Trash2, UserCog } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Pill } from "@/components/ui/pill";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import { formatAbsoluteTime, formatCount } from "@/lib/owner/format";
import {
  clearReviewerCredentials,
  fetchReviewerCredentials,
  saveReviewerCredentials,
  type ReviewerCredential,
} from "@/lib/shared/publications";

type Notice = { kind: "success" | "error"; text: string };

export function OwnerReviewers() {
  const [rows, setRows] = useState<ReviewerCredential[] | null>(null);
  const [error, setError] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [search, setSearch] = useState("");
  const [target, setTarget] = useState<ReviewerCredential | null>(null);
  const [rank, setRank] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await fetchReviewerCredentials();
      setRows(data);
      setError(false);
    } catch {
      setRows([]);
      setError(true);
    }
  }, []);

  useEffect(() => {
    let active = true;

    fetchReviewerCredentials()
      .then((data) => {
        if (!active) return;
        setRows(data);
        setError(false);
      })
      .catch(() => {
        if (!active) return;
        setRows([]);
        setError(true);
      });

    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    if (!rows) return [];
    const term = search.trim().toLowerCase();
    if (!term) return rows;
    return rows.filter((row) =>
      [row.name, row.position, row.academic_rank, row.specialization]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term)),
    );
  }, [rows, search]);

  const registered = rows?.filter((row) => row.academic_rank).length ?? 0;

  function openEditor(row: ReviewerCredential) {
    setTarget(row);
    setRank(row.academic_rank ?? "");
    setSpecialization(row.specialization ?? "");
    setFormError(null);
  }

  async function save() {
    if (!target || busy) return;
    if (!rank.trim() || !specialization.trim()) {
      setFormError("الرتبة العلمية والتخصص مطلوبان.");
      return;
    }

    setBusy(true);
    setFormError(null);
    try {
      const outcome = await saveReviewerCredentials({
        reviewerId: target.id,
        academicRank: rank.trim(),
        specialization: specialization.trim(),
      });
      if (!outcome.ok) {
        setFormError(outcome.error);
        return;
      }
      setTarget(null);
      setNotice({ kind: "success", text: "تم حفظ مؤهلات المحكّم." });
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function remove(row: ReviewerCredential) {
    setNotice(null);
    const outcome = await clearReviewerCredentials(row.id);
    if (!outcome.ok) {
      setNotice({ kind: "error", text: outcome.error });
      return;
    }
    setNotice({ kind: "success", text: `أُزيلت مؤهلات ${row.name}.` });
    await load();
  }

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>المحكّمون والمؤهلات</CardTitle>
          <p className="mt-1 text-[11px] text-az-muted">
            تسجيل الرتبة العلمية والتخصص شرط أساسي لإسناد التحكيم.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Pill tone="neutral" size="sm">
            {formatCount(registered)} / {formatCount(rows?.length ?? 0)}
          </Pill>
          <Button size="sm" variant="outline" onClick={() => void load()}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            تحديث
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {notice ? (
          <div
            role={notice.kind === "error" ? "alert" : "status"}
            className={cn(
              "mb-3 rounded-az-sm border px-3 py-2 text-xs",
              notice.kind === "error"
                ? "border-az-danger/20 bg-az-danger-bg text-az-danger"
                : "border-az-ok/20 bg-az-ok-bg text-az-ok",
            )}
          >
            {notice.text}
          </div>
        ) : null}

        <div className="mb-3">
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="ابحث بالاسم أو التخصص…"
            aria-label="بحث في المحكّمين"
          />
        </div>

        {rows === null ? (
          <div className="space-y-2">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : error ? (
          <EmptyState
            icon={ShieldCheck}
            title="تعذّر تحميل المحكّمين"
            description="أعد المحاولة."
            action={
              <Button size="sm" variant="outline" onClick={() => void load()}>
                إعادة المحاولة
              </Button>
            }
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={UserCog}
            title="لا توجد نتائج"
            description="لم يُعثر على أستاذ مطابق."
          />
        ) : (
          <ul className="divide-y divide-az-line rounded-az-sm border border-az-line">
            {filtered.map((row) => (
              <li
                key={row.id}
                className="flex flex-wrap items-start gap-3 px-3 py-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-az-ink">{row.name}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-az-muted">
                    {row.position ? <span>{row.position}</span> : null}
                    {row.academic_rank ? (
                      <Pill tone="success" size="sm">
                        مؤهل
                      </Pill>
                    ) : (
                      <Pill tone="warning" size="sm">
                        غير مسجل
                      </Pill>
                    )}
                    {!row.active ? (
                      <Pill tone="danger" size="sm">
                        غير نشط
                      </Pill>
                    ) : null}
                  </div>
                  {row.academic_rank ? (
                    <p className="mt-1.5 text-[11px] leading-5 text-az-muted">
                      {row.academic_rank} — {row.specialization}
                      {row.verified_at
                        ? ` · ${formatAbsoluteTime(row.verified_at)}`
                        : ""}
                    </p>
                  ) : null}
                </div>
                <div className="flex shrink-0 flex-wrap gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openEditor(row)}
                  >
                    <UserCog className="h-3.5 w-3.5" aria-hidden="true" />
                    {row.academic_rank ? "تعديل" : "تسجيل"}
                  </Button>
                  {row.academic_rank ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => void remove(row)}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      إزالة
                    </Button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>

      <Modal
        open={target !== null}
        onClose={() => {
          if (!busy) setTarget(null);
        }}
        title="مؤهلات المحكّم"
        description={target?.name}
        closeOnBackdrop={!busy}
        closeOnEscape={!busy}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setTarget(null)}
              disabled={busy}
            >
              إلغاء
            </Button>
            <Button onClick={() => void save()} disabled={busy} aria-busy={busy}>
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              )}
              حفظ المؤهلات
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {formError ? (
            <p
              role="alert"
              className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs text-az-danger"
            >
              {formError}
            </p>
          ) : null}

          <Field id="credential-rank" label="الرتبة العلمية" required>
            <Input
              id="credential-rank"
              value={rank}
              onChange={(event) => setRank(event.target.value)}
              disabled={busy}
              placeholder="أستاذ مشارك"
            />
          </Field>

          <Field id="credential-specialization" label="التخصص" required>
            <Input
              id="credential-specialization"
              value={specialization}
              onChange={(event) => setSpecialization(event.target.value)}
              disabled={busy}
              placeholder="القانون الخاص"
            />
          </Field>

          <p className="rounded-az-sm border border-dashed border-az-line bg-az-subtle px-3 py-2 text-[11px] leading-5 text-az-muted">
            تُسجَّل المؤهلات باسم المالك وتظهر في سجل التدقيق. لا يمكن إزالة
            المؤهلات أثناء وجود مهام تحكيم مفتوحة.
          </p>
        </div>
      </Modal>
    </Card>
  );
}
