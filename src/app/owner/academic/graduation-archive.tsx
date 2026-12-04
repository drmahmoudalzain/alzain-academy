"use client";

import {
  GraduationCap,
  Loader2,
  ShieldCheck,
  WifiOff,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Pill, type PillTone } from "@/components/ui/pill";
import {
  ResponsiveTable,
  type TableColumn,
} from "@/components/ui/responsive-table";
import { SkeletonTable } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import {
  decideGraduation,
  fetchAcademicStudents,
  fetchGraduationCandidates,
  setAcademicStatus,
  type AcademicStudent,
  type GraduationCandidate,
} from "@/lib/owner/academic";
import { formatCount } from "@/lib/owner/format";

const TRACK_LABELS: Record<string, string> = {
  bachelor_m: "بكالوريوس · ذكور",
  bachelor_f: "بكالوريوس · إناث",
};

const ACADEMIC_STATUS: Record<string, { label: string; tone: PillTone }> = {
  active: { label: "نشط", tone: "success" },
  graduated: { label: "متخرج", tone: "info" },
  archived: { label: "مؤرشف", tone: "neutral" },
};

type Notice = { kind: "success" | "error"; text: string };

function academicStatusMeta(status: string): { label: string; tone: PillTone } {
  return ACADEMIC_STATUS[status] ?? { label: status || "—", tone: "neutral" };
}

function decisionMeta(decision: string | null): {
  label: string;
  tone: PillTone;
} {
  if (decision === "approve") return { label: "موافقة", tone: "success" };
  if (decision === "reject") return { label: "رفض", tone: "danger" };
  return { label: "—", tone: "neutral" };
}

type GraduationArchiveProps = {
  openYearId: number | null;
  onChanged: () => void;
};

export function GraduationArchive({
  openYearId,
  onChanged,
}: GraduationArchiveProps) {
  const [candidates, setCandidates] = useState<GraduationCandidate[] | null>(
    null,
  );
  const [candidatesError, setCandidatesError] = useState(false);
  const [candidatesKey, setCandidatesKey] = useState(0);
  const [candidateNotice, setCandidateNotice] = useState<Notice | null>(null);

  const [target, setTarget] = useState<GraduationCandidate | null>(null);
  const [decision, setDecision] = useState<"approve" | "reject">("approve");
  const [reason, setReason] = useState("");
  const [decisionError, setDecisionError] = useState<string | null>(null);
  const [decisionBusy, setDecisionBusy] = useState(false);

  const [students, setStudents] = useState<AcademicStudent[] | null>(null);
  const [studentsError, setStudentsError] = useState(false);
  const [studentsKey, setStudentsKey] = useState(0);
  const [statusStudentId, setStatusStudentId] = useState("");
  const [statusValue, setStatusValue] = useState("active");
  const [statusReason, setStatusReason] = useState("");
  const [statusBusy, setStatusBusy] = useState(false);
  const [statusNotice, setStatusNotice] = useState<Notice | null>(null);

  useEffect(() => {
    if (!openYearId) return;

    let active = true;

    void fetchGraduationCandidates(openYearId)
      .then((data) => {
        if (!active) return;
        setCandidates(data);
        setCandidatesError(false);
      })
      .catch(() => {
        if (!active) return;
        setCandidates([]);
        setCandidatesError(true);
      });

    return () => {
      active = false;
    };
  }, [openYearId, candidatesKey]);

  useEffect(() => {
    let active = true;

    void fetchAcademicStudents()
      .then((data) => {
        if (!active) return;
        setStudents(data);
        setStudentsError(false);
      })
      .catch(() => {
        if (!active) return;
        setStudents([]);
        setStudentsError(true);
      });

    return () => {
      active = false;
    };
  }, [studentsKey]);

  const selectedStudent = students?.find(
    (student) => String(student.id) === statusStudentId,
  );

  function openDecision(candidate: GraduationCandidate) {
    setTarget(candidate);
    setDecision(candidate.decision === "reject" ? "reject" : "approve");
    setReason(candidate.reason ?? "");
    setDecisionError(null);
  }

  async function submitGraduation() {
    if (!target || !openYearId || decisionBusy) return;
    if (!reason.trim()) {
      setDecisionError("سبب القرار مطلوب.");
      return;
    }

    setDecisionBusy(true);
    setDecisionError(null);

    try {
      const outcome = await decideGraduation(
        target.student_id,
        openYearId,
        decision,
        reason.trim(),
      );

      if (!outcome.ok) {
        setDecisionError(outcome.error);
        return;
      }

      setCandidateNotice({
        kind: "success",
        text: `تم تسجيل قرار ${
          decision === "approve" ? "الموافقة" : "الرفض"
        } لـ${target.name}.`,
      });
      setTarget(null);
      setCandidatesKey((key) => key + 1);
      onChanged();
    } finally {
      setDecisionBusy(false);
    }
  }

  async function applyAcademicStatus() {
    if (statusBusy) return;

    if (!statusStudentId) {
      setStatusNotice({ kind: "error", text: "اختر الطالب." });
      return;
    }

    if (!statusReason.trim()) {
      setStatusNotice({ kind: "error", text: "سبب تغيير الحالة مطلوب." });
      return;
    }

    setStatusBusy(true);
    setStatusNotice(null);

    try {
      const outcome = await setAcademicStatus(
        Number(statusStudentId),
        statusValue,
        statusReason.trim(),
      );

      if (!outcome.ok) {
        setStatusNotice({ kind: "error", text: outcome.error });
        return;
      }

      setStatusNotice({
        kind: "success",
        text: `تم تحديث الحالة الأكاديمية إلى «${
          academicStatusMeta(statusValue).label
        }».`,
      });
      setStatusReason("");
      setStudentsKey((key) => key + 1);
      onChanged();
    } finally {
      setStatusBusy(false);
    }
  }

  const columns: TableColumn<GraduationCandidate>[] = [
    {
      header: "الطالب",
      primary: true,
      cell: (candidate) => (
        <span className="block">
          <span className="block font-semibold">{candidate.name || "—"}</span>
          <span
            lang="en"
            dir="ltr"
            className="mt-0.5 block text-[11px] font-medium text-az-muted"
          >
            {candidate.platform_id || "—"}
          </span>
        </span>
      ),
    },
    {
      header: "المسار",
      cell: (candidate) =>
        candidate.track
          ? (TRACK_LABELS[candidate.track] ?? candidate.track)
          : "—",
    },
    {
      header: "المقررات",
      cell: (candidate) => formatCount(candidate.results_count),
    },
    {
      header: "النتائج",
      cell: (candidate) => (
        <Pill
          tone={candidate.all_pass ? "success" : "warning"}
          size="sm"
          dot
        >
          {candidate.all_pass ? "جميعها ناجحة" : "غير مكتملة"}
        </Pill>
      ),
    },
    {
      header: "القرار",
      cell: (candidate) => {
        const meta = decisionMeta(candidate.decision);
        return candidate.decision ? (
          <Pill tone={meta.tone} size="sm">
            {meta.label}
          </Pill>
        ) : (
          "—"
        );
      },
    },
    {
      header: "إجراء",
      cell: (candidate) => (
        <Button
          size="sm"
          variant="ghost"
          onClick={() => openDecision(candidate)}
          aria-label={`قرار تخرج ${candidate.name}`}
          className="whitespace-nowrap"
        >
          <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
          قرار
        </Button>
      ),
    },
  ];

  return (
    <>
      <Card>
        <CardHeader>
          <div>
            <CardTitle>قرارات التخرج</CardTitle>
            <p className="mt-1 text-[11px] text-az-muted">
              مرشحون من المستوى الرابع في مساري البكالوريوس.
            </p>
          </div>
          {candidates ? (
            <Pill tone="neutral" size="sm">
              {formatCount(candidates.length)}
            </Pill>
          ) : null}
        </CardHeader>

        <CardContent>
          {candidateNotice ? (
            <div
              role={candidateNotice.kind === "error" ? "alert" : "status"}
              className={cn(
                "mb-3 rounded-az-sm border px-3 py-2 text-xs leading-5",
                candidateNotice.kind === "error"
                  ? "border-az-danger/20 bg-az-danger-bg text-az-danger"
                  : "border-az-ok/20 bg-az-ok-bg text-az-ok",
              )}
            >
              {candidateNotice.text}
            </div>
          ) : null}

          {!openYearId ? (
            <EmptyState
              icon={GraduationCap}
              title="لا يوجد عام مفتوح"
              description="قرارات التخرج متاحة للعام الدراسي المفتوح فقط."
            />
          ) : candidates === null ? (
            <SkeletonTable rows={4} />
          ) : candidatesError ? (
            <EmptyState
              icon={WifiOff}
              title="تعذّر تحميل المرشحين"
              description="تحقّق من الاتصال وصلاحية الحساب ثم أعد المحاولة."
              action={
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setCandidatesKey((key) => key + 1)}
                >
                  إعادة المحاولة
                </Button>
              }
            />
          ) : (
            <ResponsiveTable
              columns={columns}
              rows={candidates}
              getRowKey={(candidate) => String(candidate.student_id)}
              caption="مرشحو التخرج وقرارات المالك"
              emptyState="لا يوجد مرشحون للتخرج في العام المفتوح."
            />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>الأرشفة الأكاديمية</CardTitle>
            <p className="mt-1 text-[11px] text-az-muted">
              تغيير الحالة الأكاديمية للطالب بسبب موثّق، دون حذف حسابه.
            </p>
          </div>
          <Pill tone="warning" size="sm">
            قرار موثّق
          </Pill>
        </CardHeader>

        <CardContent>
          {statusNotice ? (
            <div
              role={statusNotice.kind === "error" ? "alert" : "status"}
              className={cn(
                "mb-3 rounded-az-sm border px-3 py-2 text-xs leading-5",
                statusNotice.kind === "error"
                  ? "border-az-danger/20 bg-az-danger-bg text-az-danger"
                  : "border-az-ok/20 bg-az-ok-bg text-az-ok",
              )}
            >
              {statusNotice.text}
            </div>
          ) : null}

          {studentsError ? (
            <EmptyState
              icon={WifiOff}
              title="تعذّر تحميل الطلاب"
              description="أعد المحاولة لتحميل قائمة الطلاب."
              action={
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setStudentsKey((key) => key + 1)}
                >
                  إعادة المحاولة
                </Button>
              }
            />
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field
                  id="academic-status-student"
                  label="الطالب"
                  required
                  className="sm:col-span-2"
                >
                  <Select
                    id="academic-status-student"
                    value={statusStudentId}
                    onChange={(event) =>
                      setStatusStudentId(event.target.value)
                    }
                    disabled={students === null || statusBusy}
                  >
                    <option value="">
                      {students === null
                        ? "جارٍ تحميل الطلاب…"
                        : "— اختر الطالب —"}
                    </option>
                    {students?.map((student) => (
                      <option key={student.id} value={student.id}>
                        {student.name}
                        {student.platform_id ? ` — ${student.platform_id}` : ""}
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field id="academic-status-value" label="الحالة الأكاديمية">
                  <Select
                    id="academic-status-value"
                    value={statusValue}
                    onChange={(event) => setStatusValue(event.target.value)}
                    disabled={statusBusy}
                  >
                    <option value="active">نشط</option>
                    <option value="graduated">متخرج</option>
                    <option value="archived">مؤرشف</option>
                  </Select>
                </Field>

                <Field id="academic-status-reason" label="السبب" required>
                  <Input
                    id="academic-status-reason"
                    value={statusReason}
                    onChange={(event) => setStatusReason(event.target.value)}
                    placeholder="سبب تغيير الحالة"
                    disabled={statusBusy}
                  />
                </Field>
              </div>

              {selectedStudent ? (
                <p className="mt-2 text-[11px] text-az-muted">
                  الحالة الحالية:{" "}
                  <Pill
                    tone={academicStatusMeta(selectedStudent.academic_status).tone}
                    size="sm"
                  >
                    {academicStatusMeta(selectedStudent.academic_status).label}
                  </Pill>
                </p>
              ) : null}

              <Button
                className="mt-3"
                onClick={() => void applyAcademicStatus()}
                disabled={statusBusy || students === null}
                aria-busy={statusBusy}
              >
                {statusBusy ? (
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                )}
                تطبيق الحالة
              </Button>
            </>
          )}
        </CardContent>
      </Card>

      <Modal
        open={target !== null}
        onClose={() => {
          if (!decisionBusy) setTarget(null);
        }}
        title="قرار التخرج"
        description={
          target
            ? `${target.name} — ${
                target.track
                  ? (TRACK_LABELS[target.track] ?? target.track)
                  : "—"
              }`
            : undefined
        }
        closeOnBackdrop={!decisionBusy}
        closeOnEscape={!decisionBusy}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setTarget(null)}
              disabled={decisionBusy}
            >
              إلغاء
            </Button>
            <Button
              variant={decision === "reject" ? "danger" : "success"}
              onClick={() => void submitGraduation()}
              disabled={decisionBusy}
              aria-busy={decisionBusy}
            >
              {decisionBusy ? (
                <Loader2
                  className="h-4 w-4 animate-spin"
                  aria-hidden="true"
                />
              ) : null}
              حفظ القرار
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {decisionError ? (
            <p
              role="alert"
              className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs leading-5 text-az-danger"
            >
              {decisionError}
            </p>
          ) : null}

          <dl className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <dt className="text-az-muted">المقررات</dt>
              <dd className="mt-0.5 font-semibold text-az-ink">
                {formatCount(target?.results_count ?? null)}
              </dd>
            </div>
            <div>
              <dt className="text-az-muted">نتائج العام</dt>
              <dd className="mt-0.5 font-semibold text-az-ink">
                {target?.all_pass ? "جميعها ناجحة" : "غير مكتملة"}
              </dd>
            </div>
          </dl>

          <div>
            <label
              htmlFor="graduation-decision"
              className="text-xs font-semibold text-az-ink"
            >
              القرار
            </label>
            <Select
              id="graduation-decision"
              className="mt-1.5"
              value={decision}
              onChange={(event) =>
                setDecision(event.target.value as "approve" | "reject")
              }
              disabled={decisionBusy}
            >
              <option value="approve" disabled={!target?.all_pass}>
                موافقة على التخرج
              </option>
              <option value="reject">رفض التخرج</option>
            </Select>
            {!target?.all_pass ? (
              <p className="mt-1 text-[11px] text-amber-700">
                الموافقة تتطلب نجاح جميع مقررات العام.
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="graduation-reason"
              className="text-xs font-semibold text-az-ink"
            >
              سبب القرار
            </label>
            <Textarea
              id="graduation-reason"
              className="mt-1.5"
              rows={3}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="اكتب سبب القرار قبل الحفظ"
              disabled={decisionBusy}
              required
            />
          </div>
        </div>
      </Modal>
    </>
  );
}
