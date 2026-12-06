"use client";

import {
  BarChart3,
  BookOpen,
  CalendarClock,
  Eye,
  FileSearch,
  FileText,
  Gavel,
  Loader2,
  RefreshCw,
  Scale,
  Send,
  ShieldAlert,
  Upload,
  UserCog,
  Users,
  WifiOff,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Button, buttonClass } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Pill, type PillTone } from "@/components/ui/pill";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import { portalKeyFor } from "@/lib/auth/login";
import { useAuth } from "@/lib/auth/session";
import { formatAbsoluteTime, formatCount } from "@/lib/owner/format";
import {
  AXIS_LABELS,
  SCORE_AXES,
  assignReviewers,
  clearPublicationConflict,
  createPublicationFileUrl,
  decidePublication,
  extendReviewDeadline,
  fetchMyPublications,
  fetchPublicationConflicts,
  fetchReviewBlob,
  fetchReviewQueue,
  fetchReviewerAssignments,
  fetchReviewerCandidates,
  reassignReviewer,
  recordReviewDecision,
  savePublicationConflict,
  setAnonymizedFile,
  submitPublication,
  submitPublicationRevision,
  type MyPublication,
  type PublicationConflict,
  type PublicationDecisionStatus,
  type ReviewBlob,
  type ReviewQueueItem,
  type ReviewerAssignment,
  type ReviewerCandidate,
} from "@/lib/shared/publications";
import { OwnerReports } from "./owner-reports";
import { OwnerReviewers } from "./owner-reviewers";

const STATUS_META: Record<string, { label: string; tone: PillTone }> = {
  submitted: { label: "مُقدَّم", tone: "info" },
  screening: { label: "فحص أولي", tone: "warning" },
  under_review: { label: "قيد التحكيم", tone: "info" },
  revisions: { label: "تعديلات", tone: "warning" },
  accepted: { label: "مقبول", tone: "success" },
  published: { label: "منشور", tone: "success" },
  rejected: { label: "مرفوض", tone: "danger" },
};

const FINAL_LABELS: Record<string, string> = {
  accepted: "مقبول",
  rejected: "مرفوض",
  revisions: "تعديلات جوهرية",
};

const RECOMMENDATIONS = [
  { value: "accept", label: "قبول دون تعديل" },
  { value: "minor", label: "قبول بتعديلات طفيفة" },
  { value: "major", label: "قبول بتعديلات جوهرية (إعادة تحكيم)" },
  { value: "reject", label: "رفض" },
];

function statusMeta(status: string | null): { label: string; tone: PillTone } {
  return status
    ? (STATUS_META[status] ?? { label: status, tone: "neutral" })
    : { label: "—", tone: "neutral" };
}

type Tab = "owner" | "reviewer" | "author";

export function PublicationsPage() {
  const { profile } = useAuth();
  const isOwner = portalKeyFor(profile?.role, profile?.platform_id) === "owner";
  const isTeacher = profile?.role === "teacher";
  const [tab, setTab] = useState<Tab | null>(null);
  const activeTab: Tab = tab ?? (isOwner ? "owner" : "author");

  // ---------- owner ----------
  const [queue, setQueue] = useState<ReviewQueueItem[] | null>(null);
  const [queueError, setQueueError] = useState(false);
  const [candidates, setCandidates] = useState<ReviewerCandidate[]>([]);
  const [queueNotice, setQueueNotice] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  const [assignTarget, setAssignTarget] = useState<ReviewQueueItem | null>(
    null,
  );
  const [reviewer1, setReviewer1] = useState("");
  const [reviewer2, setReviewer2] = useState("");
  const [anonFile, setAnonFile] = useState("");
  const [assignBusy, setAssignBusy] = useState(false);
  const [assignError, setAssignError] = useState<string | null>(null);

  const [decisionTarget, setDecisionTarget] = useState<ReviewQueueItem | null>(
    null,
  );
  const [decisionStatus, setDecisionStatus] =
    useState<PublicationDecisionStatus>("accepted");
  const [decisionNote, setDecisionNote] = useState("");
  const [decisionBusy, setDecisionBusy] = useState(false);
  const [decisionError, setDecisionError] = useState<string | null>(null);

  const [ownerView, setOwnerView] = useState<"queue" | "reviewers" | "reports">(
    "queue",
  );
  const [deadlineDays, setDeadlineDays] = useState("30");
  const [conflicts, setConflicts] = useState<PublicationConflict[]>([]);
  const [conflictReviewer, setConflictReviewer] = useState("");
  const [conflictReason, setConflictReason] = useState("");
  const [conflictBusy, setConflictBusy] = useState(false);
  const [conflictError, setConflictError] = useState<string | null>(null);

  const [extendTarget, setExtendTarget] = useState<ReviewQueueItem | null>(null);
  const [extendDays, setExtendDays] = useState("7");
  const [extendBusy, setExtendBusy] = useState(false);
  const [extendError, setExtendError] = useState<string | null>(null);

  const [reassignTarget, setReassignTarget] = useState<ReviewQueueItem | null>(
    null,
  );
  const [reassignSlot, setReassignSlot] = useState<"1" | "2">("1");
  const [reassignReviewerId, setReassignReviewerId] = useState("");
  const [reassignBusy, setReassignBusy] = useState(false);
  const [reassignError, setReassignError] = useState<string | null>(null);

  // ---------- reviewer ----------
  const [assignments, setAssignments] = useState<ReviewerAssignment[] | null>(
    null,
  );
  const [assignmentsError, setAssignmentsError] = useState(false);
  const [titles, setTitles] = useState<Record<number, string>>({});
  const [reviewNotice, setReviewNotice] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  const [reviewTarget, setReviewTarget] = useState<ReviewerAssignment | null>(
    null,
  );
  const [blob, setBlob] = useState<ReviewBlob | null>(null);
  const [blobError, setBlobError] = useState<string | null>(null);
  const [scores, setScores] = useState<Record<string, string>>({});
  const [recommendation, setRecommendation] = useState("accept");
  const [notes, setNotes] = useState("");
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  // ---------- author ----------
  const [myPublications, setMyPublications] = useState<MyPublication[] | null>(
    null,
  );
  const [myStatus, setMyStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [myNotice, setMyNotice] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);
  const [submitOpen, setSubmitOpen] = useState(false);
  const [submitTitle, setSubmitTitle] = useState("");
  const [submitAbstractAr, setSubmitAbstractAr] = useState("");
  const [submitAbstractEn, setSubmitAbstractEn] = useState("");
  const [submitKeywords, setSubmitKeywords] = useState("");
  const [submitFile, setSubmitFile] = useState<File | null>(null);
  const [submitBusy, setSubmitBusy] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [revisionTarget, setRevisionTarget] = useState<MyPublication | null>(
    null,
  );
  const [revisionNote, setRevisionNote] = useState("");
  const [revisionFile, setRevisionFile] = useState<File | null>(null);
  const [revisionBusy, setRevisionBusy] = useState(false);
  const [revisionError, setRevisionError] = useState<string | null>(null);

  const loadAuthor = useCallback(async () => {
    setMyStatus("loading");
    try {
      const rows = await fetchMyPublications();
      setMyPublications(rows);
      setMyStatus("ready");
    } catch {
      setMyStatus("error");
    }
  }, []);

  const loadOwner = useCallback(async () => {
    try {
      const [queueData, candidateData] = await Promise.all([
        fetchReviewQueue(),
        fetchReviewerCandidates(),
      ]);
      setQueue(queueData);
      setCandidates(candidateData);
      setQueueError(false);
    } catch {
      setQueue([]);
      setQueueError(true);
    }
  }, []);

  const loadReviewer = useCallback(async () => {
    try {
      const data = await fetchReviewerAssignments();
      setAssignments(data);
      setAssignmentsError(false);

      const entries = await Promise.allSettled(
        data.map(async (assignment) => {
          const packet = await fetchReviewBlob(assignment.publication_id);
          return [assignment.publication_id, packet.title] as const;
        }),
      );

      const map: Record<number, string> = {};
      for (const entry of entries) {
        if (entry.status === "fulfilled") {
          map[entry.value[0]] = entry.value[1];
        }
      }
      setTitles(map);
    } catch {
      setAssignments([]);
      setAssignmentsError(true);
    }
  }, []);

  useEffect(() => {
    let active = true;

    if (isOwner) {
      void Promise.all([fetchReviewQueue(), fetchReviewerCandidates()])
        .then(([queueData, candidateData]) => {
          if (!active) return;
          setQueue(queueData);
          setCandidates(candidateData);
          setQueueError(false);
        })
        .catch(() => {
          if (!active) return;
          setQueue([]);
          setQueueError(true);
        });
    }

    if (isTeacher) {
      void fetchMyPublications()
        .then((rows) => {
          if (!active) return;
          setMyPublications(rows);
          setMyStatus("ready");
        })
        .catch(() => {
          if (!active) return;
          setMyStatus("error");
        });
    }

    if (isTeacher) {
      void fetchReviewerAssignments()
        .then((data) => {
          if (!active) return;
          setAssignments(data);
          setAssignmentsError(false);

          return Promise.allSettled(
            data.map(async (assignment) => {
              const packet = await fetchReviewBlob(assignment.publication_id);
              return [assignment.publication_id, packet.title] as const;
            }),
          ).then((entries) => {
            if (!active) return;
            const map: Record<number, string> = {};
            for (const entry of entries) {
              if (entry.status === "fulfilled") {
                map[entry.value[0]] = entry.value[1];
              }
            }
            setTitles(map);
          });
        })
        .catch(() => {
          if (!active) return;
          setAssignments([]);
          setAssignmentsError(true);
        });
    }

    return () => {
      active = false;
    };
  }, [isOwner, isTeacher]);

  const eligibleReviewers = candidates.filter(
    (candidate) => candidate.academic_rank && candidate.specialization,
  );

  async function openAssign(item: ReviewQueueItem) {
    setAssignTarget(item);
    setReviewer1("");
    setReviewer2("");
    setAnonFile(item.anonymized_file ?? "");
    setDeadlineDays("30");
    setAssignError(null);
    setConflicts([]);
    setConflictReviewer("");
    setConflictReason("");
    setConflictError(null);

    try {
      const rows = await fetchPublicationConflicts(item.id);
      setConflicts(rows);
    } catch {
      setConflictError("تعذّر تحميل تعارضات المصالح.");
    }
  }

  async function addConflict() {
    if (!assignTarget || conflictBusy) return;
    if (!conflictReviewer || !conflictReason.trim()) {
      setConflictError("اختر المحكّم واكتب سبب التعارض.");
      return;
    }

    setConflictBusy(true);
    setConflictError(null);
    try {
      const outcome = await savePublicationConflict({
        publicationId: assignTarget.id,
        reviewerId: Number(conflictReviewer),
        reason: conflictReason,
      });
      if (!outcome.ok) {
        setConflictError(outcome.error);
        return;
      }
      const rows = await fetchPublicationConflicts(assignTarget.id);
      setConflicts(rows);
      setConflictReviewer("");
      setConflictReason("");
      setQueueNotice({ kind: "success", text: "تم تسجيل تعارض المصالح." });
    } catch {
      setConflictError("تعذّر تسجيل تعارض المصالح.");
    } finally {
      setConflictBusy(false);
    }
  }

  async function removeConflict(reviewerId: number) {
    if (!assignTarget || conflictBusy) return;
    setConflictBusy(true);
    setConflictError(null);
    try {
      const outcome = await clearPublicationConflict({
        publicationId: assignTarget.id,
        reviewerId,
      });
      if (!outcome.ok) {
        setConflictError(outcome.error);
        return;
      }
      const rows = await fetchPublicationConflicts(assignTarget.id);
      setConflicts(rows);
    } catch {
      setConflictError("تعذّر إزالة تعارض المصالح.");
    } finally {
      setConflictBusy(false);
    }
  }

  async function saveAnonymizedFile() {
    if (!assignTarget || assignBusy) return;
    if (!anonFile.trim()) {
      setAssignError("اسم ملف التحكيم المجهول مطلوب.");
      return;
    }

    setAssignBusy(true);
    setAssignError(null);
    try {
      const outcome = await setAnonymizedFile(assignTarget.id, anonFile.trim());
      if (!outcome.ok) {
        setAssignError(outcome.error);
        return;
      }
      setAssignTarget({ ...assignTarget, anonymized_file: anonFile.trim() });
      setQueueNotice({
        kind: "success",
        text: "تم حفظ ملف التحكيم المجهول.",
      });
    } finally {
      setAssignBusy(false);
    }
  }

  async function submitAssignment() {
    if (!assignTarget || assignBusy) return;
    if (!reviewer1 || !reviewer2) {
      setAssignError("اختر محكّمين اثنين.");
      return;
    }
    if (reviewer1 === reviewer2) {
      setAssignError("يجب اختيار محكّمين مختلفين.");
      return;
    }
    const days = Number(deadlineDays);
    if (!Number.isInteger(days) || days < 1 || days > 180) {
      setAssignError("مهلة التحكيم يجب أن تكون بين 1 و180 يومًا.");
      return;
    }

    setAssignBusy(true);
    setAssignError(null);
    try {
      const outcome = await assignReviewers(
        assignTarget.id,
        Number(reviewer1),
        Number(reviewer2),
        days,
      );
      if (!outcome.ok) {
        setAssignError(outcome.error);
        return;
      }
      setQueueNotice({
        kind: "success",
        text: `تم إسناد «${assignTarget.title}» إلى محكّمين.`,
      });
      setAssignTarget(null);
      await loadOwner();
    } finally {
      setAssignBusy(false);
    }
  }

  function openExtend(item: ReviewQueueItem) {
    setExtendTarget(item);
    setExtendDays("7");
    setExtendError(null);
  }

  async function saveExtend() {
    if (!extendTarget || extendBusy) return;
    const days = Number(extendDays);
    if (!Number.isInteger(days) || days < 1 || days > 90) {
      setExtendError("عدد الأيام يجب أن يكون بين 1 و90.");
      return;
    }

    setExtendBusy(true);
    setExtendError(null);
    try {
      const outcome = await extendReviewDeadline({
        publicationId: extendTarget.id,
        days,
      });
      if (!outcome.ok) {
        setExtendError(outcome.error);
        return;
      }
      setExtendTarget(null);
      setQueueNotice({
        kind: "success",
        text: `تم تمديد مهلة «${extendTarget.title}» ${formatCount(days)} يومًا.`,
      });
      await loadOwner();
    } finally {
      setExtendBusy(false);
    }
  }

  function openReassign(item: ReviewQueueItem) {
    setReassignTarget(item);
    setReassignSlot("1");
    setReassignReviewerId("");
    setReassignError(null);
  }

  async function saveReassign() {
    if (!reassignTarget || reassignBusy) return;
    if (!reassignReviewerId) {
      setReassignError("اختر المحكّم البديل.");
      return;
    }

    setReassignBusy(true);
    setReassignError(null);
    try {
      const outcome = await reassignReviewer({
        publicationId: reassignTarget.id,
        slot: reassignSlot === "1" ? 1 : 2,
        reviewerId: Number(reassignReviewerId),
      });
      if (!outcome.ok) {
        setReassignError(outcome.error);
        return;
      }
      setReassignTarget(null);
      setQueueNotice({
        kind: "success",
        text: `تم تحديث المحكّم في «${reassignTarget.title}».`,
      });
      await loadOwner();
    } finally {
      setReassignBusy(false);
    }
  }

  function openDecision(item: ReviewQueueItem) {
    setDecisionTarget(item);
    setDecisionStatus(item.status === "accepted" ? "published" : "accepted");
    setDecisionNote(item.decision_note ?? "");
    setDecisionError(null);
  }

  async function saveDecision() {
    if (!decisionTarget || decisionBusy) return;

    setDecisionBusy(true);
    setDecisionError(null);
    try {
      const outcome = await decidePublication({
        publicationId: decisionTarget.id,
        status: decisionStatus,
        note: decisionNote,
      });
      if (!outcome.ok) {
        setDecisionError(outcome.error);
        return;
      }
      setDecisionTarget(null);
      setQueueNotice({
        kind: "success",
        text:
          outcome.status === "published"
            ? `تم نشر «${decisionTarget.title}».`
            : `تم حفظ قرار «${decisionTarget.title}».`,
      });
      await loadOwner();
    } finally {
      setDecisionBusy(false);
    }
  }

  async function viewManuscript(path: string | null) {
    if (!path) return;
    const url = await createPublicationFileUrl(path);
    if (url) window.open(url, "_blank", "noopener,noreferrer");
    else setQueueNotice({ kind: "error", text: "تعذّر تجهيز رابط الملف." });
  }

  async function openReview(assignment: ReviewerAssignment) {
    setReviewTarget(assignment);
    setBlob(null);
    setBlobError(null);
    setReviewError(null);
    setNotes("");
    setRecommendation("accept");
    setScores(
      Object.fromEntries(SCORE_AXES.map((axis) => [axis, "5"])) as Record<
        string,
        string
      >,
    );

    try {
      const packet = await fetchReviewBlob(assignment.publication_id);
      setBlob(packet);
    } catch (error) {
      setBlobError(
        error instanceof Error ? error.message : "تعذّر تحميل ملف التحكيم.",
      );
    }
  }

  async function submitReview() {
    if (!reviewTarget || !blob || reviewBusy) return;

    const parsed: Record<string, number> = {};
    for (const axis of SCORE_AXES) {
      const value = Number(scores[axis]);
      if (!Number.isFinite(value) || value < 0 || value > 10) {
        setReviewError("أدخل درجة من 0 إلى 10 لكل محور.");
        return;
      }
      parsed[axis] = value;
    }

    setReviewBusy(true);
    setReviewError(null);
    try {
      const outcome = await recordReviewDecision({
        publicationId: reviewTarget.publication_id,
        scores: parsed,
        recommendation,
        notes: notes.trim(),
      });

      if (!outcome.ok) {
        setReviewError(outcome.error);
        return;
      }

      setReviewNotice({
        kind: "success",
        text: outcome.final
          ? "اكتمل التحكيم وحُددت النتيجة النهائية."
          : "سُجّل قرارك بانتظار المحكّم الآخر.",
      });
      setReviewTarget(null);
      await loadReviewer();
    } finally {
      setReviewBusy(false);
    }
  }

  function openSubmit() {
    setSubmitTitle("");
    setSubmitAbstractAr("");
    setSubmitAbstractEn("");
    setSubmitKeywords("");
    setSubmitFile(null);
    setSubmitError(null);
    setSubmitOpen(true);
  }

  async function saveSubmission() {
    if (submitBusy) return;
    const title = submitTitle.trim();
    if (!title) {
      setSubmitError("عنوان البحث مطلوب.");
      return;
    }
    if (!submitFile) {
      setSubmitError("ملف البحث مطلوب.");
      return;
    }

    setSubmitBusy(true);
    setSubmitError(null);
    try {
      const outcome = await submitPublication({
        title,
        abstractAr: submitAbstractAr,
        abstractEn: submitAbstractEn,
        keywords: submitKeywords,
        file: submitFile,
      });
      if (!outcome.ok) {
        setSubmitError(outcome.error);
        return;
      }
      setSubmitOpen(false);
      setMyNotice({
        kind: "success",
        text: "تم تقديم البحث بنجاح. سيظهر في قائمة أبحاثك.",
      });
      await loadAuthor();
    } finally {
      setSubmitBusy(false);
    }
  }

  function openRevision(item: MyPublication) {
    setRevisionTarget(item);
    setRevisionNote("");
    setRevisionFile(null);
    setRevisionError(null);
  }

  async function saveRevision() {
    if (!revisionTarget || revisionBusy) return;
    if (!revisionFile) {
      setRevisionError("ملف النسخة المعدلة مطلوب.");
      return;
    }

    setRevisionBusy(true);
    setRevisionError(null);
    try {
      const outcome = await submitPublicationRevision({
        publicationId: revisionTarget.id,
        note: revisionNote,
        file: revisionFile,
      });
      if (!outcome.ok) {
        setRevisionError(outcome.error);
        return;
      }
      setRevisionTarget(null);
      setMyNotice({
        kind: "success",
        text: "تم إرسال النسخة المعدلة. سيعيد المحرر فحصها.",
      });
      await loadAuthor();
    } finally {
      setRevisionBusy(false);
    }
  }

  async function viewMyFile(path: string | null) {
    if (!path) return;
    const url = await createPublicationFileUrl(path);
    if (url) window.open(url, "_blank", "noopener,noreferrer");
    else setMyNotice({ kind: "error", text: "تعذّر تجهيز رابط الملف." });
  }

  if (!isOwner && !isTeacher) {
    return (
      <EmptyState
        icon={Scale}
        title="النشر العلمي"
        description="مسار النشر والتحكيم متاح للأساتذة والإدارة."
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-az-ink">النشر العلمي</h2>
          <p className="mt-1 text-xs text-az-muted">
            تقديم الأبحاث، إسناد التحكيم، وتسجيل قرارات المحكّمين.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/publications/catalog/"
            className={buttonClass({ variant: "outline" })}
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            الكتالوج العام
          </a>
          <Button
            variant="outline"
            onClick={() =>
              void (activeTab === "owner" ? loadOwner() : loadReviewer())
            }
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            تحديث
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {isOwner ? (
          <button
            type="button"
            onClick={() => setTab("owner")}
            aria-pressed={activeTab === "owner"}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs font-semibold",
              activeTab === "owner"
                ? "border-az-gold bg-az-gold/10 text-az-ink"
                : "border-az-line bg-az-surface text-az-muted",
            )}
          >
            إدارة التحكيم
          </button>
        ) : null}
        {isTeacher ? (
          <button
            type="button"
            onClick={() => setTab("author")}
            aria-pressed={activeTab === "author"}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs font-semibold",
              activeTab === "author"
                ? "border-az-gold bg-az-gold/10 text-az-ink"
                : "border-az-line bg-az-surface text-az-muted",
            )}
          >
            أبحاثي
          </button>
        ) : null}
        {isTeacher ? (
          <button
            type="button"
            onClick={() => setTab("reviewer")}
            aria-pressed={activeTab === "reviewer"}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs font-semibold",
              activeTab === "reviewer"
                ? "border-az-gold bg-az-gold/10 text-az-ink"
                : "border-az-line bg-az-surface text-az-muted",
            )}
          >
            مهام التحكيم
          </button>
        ) : null}
      </div>

      {activeTab === "owner" && isOwner ? (
        <div className="flex flex-wrap gap-2 rounded-az-sm border border-az-line bg-az-subtle p-2">
          {(
            [
              ["queue", FileSearch, "قائمة التحكيم"],
              ["reviewers", UserCog, "المحكّمون"],
              ["reports", BarChart3, "التقارير"],
            ] as const
          ).map(([view, Icon, label]) => (
            <button
              key={view}
              type="button"
              onClick={() => setOwnerView(view)}
              aria-pressed={ownerView === view}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold",
                ownerView === view
                  ? "border-az-navy bg-az-navy text-white"
                  : "border-az-line bg-az-surface text-az-muted",
              )}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
      ) : null}

      {activeTab === "owner" && isOwner && ownerView === "reviewers" ? (
        <OwnerReviewers />
      ) : null}

      {activeTab === "owner" && isOwner && ownerView === "reports" ? (
        <OwnerReports />
      ) : null}

      {activeTab === "author" && isTeacher ? (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>أبحاثي</CardTitle>
              <p className="mt-1 text-[11px] text-az-muted">
                قدّم بحثًا وتابع حالته وقرارات المحرر.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {myPublications ? (
                <Pill tone="neutral" size="sm">
                  {formatCount(myPublications.length)}
                </Pill>
              ) : null}
              <Button size="sm" onClick={openSubmit}>
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                تقديم بحث
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {myNotice ? (
              <div
                role={myNotice.kind === "error" ? "alert" : "status"}
                className={cn(
                  "mb-3 rounded-az-sm border px-3 py-2 text-xs",
                  myNotice.kind === "error"
                    ? "border-az-danger/20 bg-az-danger-bg text-az-danger"
                    : "border-az-ok/20 bg-az-ok-bg text-az-ok",
                )}
              >
                {myNotice.text}
              </div>
            ) : null}

            {myStatus === "loading" ? (
              <div className="space-y-2">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            ) : myStatus === "error" ? (
              <EmptyState
                icon={WifiOff}
                title="تعذّر تحميل أبحاثك"
                description="أعد المحاولة."
                action={
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void loadAuthor()}
                  >
                    إعادة المحاولة
                  </Button>
                }
              />
            ) : !myPublications || myPublications.length === 0 ? (
              <EmptyState
                icon={FileText}
                title="لا توجد أبحاث مقدمة"
                description="قدّم بحثك الأول من زر «تقديم بحث»."
                action={
                  <Button size="sm" onClick={openSubmit}>
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    تقديم بحث
                  </Button>
                }
              />
            ) : (
              <ul className="divide-y divide-az-line rounded-az-sm border border-az-line">
                {myPublications.map((item) => {
                  const meta = statusMeta(item.status);
                  return (
                    <li
                      key={item.id}
                      className="flex flex-wrap items-start gap-3 px-3 py-3"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-az-ink">
                          {item.title || `بحث #${item.id}`}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-az-muted">
                          <Pill tone={meta.tone} size="sm">
                            {meta.label}
                          </Pill>
                          <span>
                            مقدّم: {formatAbsoluteTime(item.created_at)}
                          </span>
                          {item.published_at ? (
                            <span>
                              نُشر: {formatAbsoluteTime(item.published_at)}
                            </span>
                          ) : null}
                          {item.revision_count > 0 ? (
                            <Pill tone="info" size="sm">
                              نسخ معدلة: {formatCount(item.revision_count)}
                            </Pill>
                          ) : null}
                          {item.last_revision_at ? (
                            <span>
                              آخر تعديل:{" "}
                              {formatAbsoluteTime(item.last_revision_at)}
                            </span>
                          ) : null}
                        </div>
                        {item.decision_note ? (
                          <p className="mt-1.5 rounded-az-sm border border-az-line bg-az-subtle px-2 py-1.5 text-[11px] leading-5 text-az-muted">
                            قرار المحرر: {item.decision_note}
                          </p>
                        ) : null}
                        {item.last_revision_note ? (
                          <p className="mt-1.5 text-[11px] leading-5 text-az-muted">
                            ملاحظتك على التعديل: {item.last_revision_note}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex shrink-0 flex-wrap gap-1.5">
                        {item.status === "revisions" ? (
                          <Button
                            size="sm"
                            onClick={() => openRevision(item)}
                          >
                            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                            تقديم نسخة معدلة
                          </Button>
                        ) : null}
                        {item.manuscript_file ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              void viewMyFile(item.manuscript_file)
                            }
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            الملف
                          </Button>
                        ) : null}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      ) : null}

      {activeTab === "owner" && isOwner && ownerView === "queue" ? (
        <Card>
          <CardHeader>
            <CardTitle>قائمة التحكيم</CardTitle>
            {queue ? (
              <Pill tone="neutral" size="sm">
                {formatCount(queue.length)}
              </Pill>
            ) : null}
          </CardHeader>
          <CardContent>
            {queueNotice ? (
              <div
                role={queueNotice.kind === "error" ? "alert" : "status"}
                className={cn(
                  "mb-3 rounded-az-sm border px-3 py-2 text-xs",
                  queueNotice.kind === "error"
                    ? "border-az-danger/20 bg-az-danger-bg text-az-danger"
                    : "border-az-ok/20 bg-az-ok-bg text-az-ok",
                )}
              >
                {queueNotice.text}
              </div>
            ) : null}

            {queue === null ? (
              <div className="space-y-2">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            ) : queueError ? (
              <EmptyState
                icon={WifiOff}
                title="تعذّر تحميل قائمة التحكيم"
                description="أعد المحاولة."
                action={
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void loadOwner()}
                  >
                    إعادة المحاولة
                  </Button>
                }
              />
            ) : queue.length === 0 ? (
              <EmptyState
                icon={FileSearch}
                title="لا توجد أبحاث"
                description="ستظهر الأبحاث المقدمة هنا."
              />
            ) : (
              <ul className="divide-y divide-az-line rounded-az-sm border border-az-line">
                {queue.map((item) => {
                  const meta = statusMeta(item.status);
                  return (
                    <li
                      key={item.id}
                      className="flex flex-wrap items-center gap-3 px-3 py-3"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-az-ink">
                          {item.title || `بحث #${item.id}`}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-az-muted">
                          <Pill tone={meta.tone} size="sm">
                            {meta.label}
                          </Pill>
                          {item.author_name ? (
                            <span>المؤلف: {item.author_name}</span>
                          ) : null}
                          {item.round ? (
                            <span>الجولة {formatCount(item.round)}</span>
                          ) : (
                            <span>بلا جولة</span>
                          )}
                          {item.final_status ? (
                            <Pill tone="info" size="sm">
                              {FINAL_LABELS[item.final_status] ??
                                item.final_status}
                            </Pill>
                          ) : null}
                          {item.reviewer1_name || item.reviewer2_name ? (
                            <span>
                              المحكّمون:{" "}
                              {[item.reviewer1_name, item.reviewer2_name]
                                .filter(Boolean)
                                .join(" · ")}
                            </span>
                          ) : null}
                          <Pill
                            tone={item.anonymized_file ? "success" : "warning"}
                            size="sm"
                          >
                            {item.anonymized_file
                              ? "ملف مجهول معيّن"
                              : "ملف مجهول ناقص"}
                          </Pill>
                          {item.decision_deadline_at ? (
                            <span>
                              مهلة القرار:{" "}
                              {formatAbsoluteTime(item.decision_deadline_at)}
                            </span>
                          ) : null}
                          {item.published_at ? (
                            <span>
                              نُشر: {formatAbsoluteTime(item.published_at)}
                            </span>
                          ) : null}
                          {item.revision_count > 0 ? (
                            <Pill tone="warning" size="sm">
                              نسخ معدلة: {formatCount(item.revision_count)}
                            </Pill>
                          ) : null}
                          {item.last_revision_at ? (
                            <span>
                              آخر تعديل:{" "}
                              {formatAbsoluteTime(item.last_revision_at)}
                            </span>
                          ) : null}
                        </div>
                        {item.decision_note ? (
                          <p className="mt-1.5 rounded-az-sm border border-az-line bg-az-subtle px-2 py-1.5 text-[11px] leading-5 text-az-muted">
                            قرار المحرر: {item.decision_note}
                          </p>
                        ) : null}
                        {item.last_revision_note ? (
                          <p className="mt-1.5 text-[11px] leading-5 text-az-muted">
                            ملاحظة المؤلف: {item.last_revision_note}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex shrink-0 flex-wrap gap-1.5">
                        {item.manuscript_file ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              void viewManuscript(item.manuscript_file)
                            }
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            الملف
                          </Button>
                        ) : null}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openDecision(item)}
                        >
                          <Gavel className="h-3.5 w-3.5" aria-hidden="true" />
                          قرار التحرير
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void openAssign(item)}
                        >
                          <Users className="h-3.5 w-3.5" aria-hidden="true" />
                          {item.round ? "جولة جديدة" : "إسناد محكّمين"}
                        </Button>
                        {item.round ? (
                          <>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => openExtend(item)}
                            >
                              <CalendarClock
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              تمديد المهلة
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => openReassign(item)}
                            >
                              <UserCog
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              إعادة إسناد
                            </Button>
                          </>
                        ) : null}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      ) : null}

      {activeTab === "reviewer" && isTeacher ? (
        <Card>
          <CardHeader>
            <CardTitle>مهام التحكيم</CardTitle>
            {assignments ? (
              <Pill tone="neutral" size="sm">
                {formatCount(assignments.length)}
              </Pill>
            ) : null}
          </CardHeader>
          <CardContent>
            {reviewNotice ? (
              <div
                role={reviewNotice.kind === "error" ? "alert" : "status"}
                className={cn(
                  "mb-3 rounded-az-sm border px-3 py-2 text-xs",
                  reviewNotice.kind === "error"
                    ? "border-az-danger/20 bg-az-danger-bg text-az-danger"
                    : "border-az-ok/20 bg-az-ok-bg text-az-ok",
                )}
              >
                {reviewNotice.text}
              </div>
            ) : null}

            {assignments === null ? (
              <div className="space-y-2">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            ) : assignmentsError ? (
              <EmptyState
                icon={WifiOff}
                title="تعذّر تحميل مهام التحكيم"
                description="أعد المحاولة."
                action={
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void loadReviewer()}
                  >
                    إعادة المحاولة
                  </Button>
                }
              />
            ) : assignments.length === 0 ? (
              <EmptyState
                icon={Scale}
                title="لا توجد مهام تحكيم"
                description="ستظهر هنا الأبحاث المسندة إليك."
              />
            ) : (
              <ul className="divide-y divide-az-line rounded-az-sm border border-az-line">
                {assignments.map((assignment) => (
                  <li
                    key={`${assignment.publication_id}-${assignment.round}`}
                    className="flex flex-wrap items-center gap-3 px-3 py-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-az-ink">
                        {titles[assignment.publication_id] ||
                          `بحث #${assignment.publication_id}`}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-az-muted">
                        <Pill tone="info" size="sm">
                          الجولة {formatCount(assignment.round)}
                        </Pill>
                        <Pill
                          tone={assignment.decided ? "success" : "warning"}
                          size="sm"
                          dot
                        >
                          {assignment.decided ? "تم القرار" : "بانتظار قرارك"}
                        </Pill>
                        {assignment.decision_deadline_at ? (
                          <span>
                            المهلة:{" "}
                            {formatAbsoluteTime(
                              assignment.decision_deadline_at,
                            )}
                          </span>
                        ) : null}
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={assignment.decided}
                      onClick={() => void openReview(assignment)}
                    >
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      {assignment.decided ? "مكتمل" : "مراجعة"}
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      ) : null}

      {/* Owner: assign reviewers */}
      <Modal
        open={assignTarget !== null}
        onClose={() => {
          if (!assignBusy) setAssignTarget(null);
        }}
        title="إسناد محكّمين"
        description={assignTarget?.title}
        closeOnBackdrop={!assignBusy}
        closeOnEscape={!assignBusy}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setAssignTarget(null)}
              disabled={assignBusy}
            >
              إلغاء
            </Button>
            <Button
              onClick={() => void submitAssignment()}
              disabled={assignBusy}
              aria-busy={assignBusy}
            >
              {assignBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Users className="h-4 w-4" aria-hidden="true" />
              )}
              إسناد
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {assignError ? (
            <p
              role="alert"
              className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs text-az-danger"
            >
              {assignError}
            </p>
          ) : null}

          {eligibleReviewers.length < 2 ? (
            <p className="rounded-az-sm border border-az-warn/25 bg-az-warn-bg px-3 py-2 text-xs text-az-warn">
              لا يوجد محكّمان مؤهلان بمؤهلات تحكيم مسجلة. سجّل مؤهلات المحكّمين
              أولًا.
            </p>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <Field id="publication-reviewer1" label="المحكّم الأول" required>
              <Select
                id="publication-reviewer1"
                value={reviewer1}
                onChange={(event) => setReviewer1(event.target.value)}
                disabled={assignBusy}
              >
                <option value="">— اختر —</option>
                {eligibleReviewers.map((candidate) => (
                  <option key={candidate.id} value={candidate.id}>
                    {candidate.name} — {candidate.academic_rank}
                  </option>
                ))}
              </Select>
            </Field>
            <Field id="publication-reviewer2" label="المحكّم الثاني" required>
              <Select
                id="publication-reviewer2"
                value={reviewer2}
                onChange={(event) => setReviewer2(event.target.value)}
                disabled={assignBusy}
              >
                <option value="">— اختر —</option>
                {eligibleReviewers.map((candidate) => (
                  <option key={candidate.id} value={candidate.id}>
                    {candidate.name} — {candidate.academic_rank}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <Field
            id="publication-deadline-days"
            label="مهلة التحكيم (أيام)"
            hint="الافتراضي 30 يومًا، والحد الأقصى 180 يومًا."
            required
          >
            <Input
              id="publication-deadline-days"
              type="number"
              min={1}
              max={180}
              value={deadlineDays}
              onChange={(event) => setDeadlineDays(event.target.value)}
              disabled={assignBusy}
            />
          </Field>

          <div className="rounded-az-sm border border-az-line bg-az-subtle p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="inline-flex items-center gap-1.5 text-xs font-bold text-az-ink">
                <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                تعارض المصالح
              </p>
              {conflicts.length > 0 ? (
                <Pill tone="warning" size="sm">
                  {formatCount(conflicts.length)}
                </Pill>
              ) : null}
            </div>

            {conflictError ? (
              <p
                role="alert"
                className="mt-2 rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-2 py-1.5 text-[11px] text-az-danger"
              >
                {conflictError}
              </p>
            ) : null}

            {conflicts.length > 0 ? (
              <ul className="mt-2 space-y-1.5">
                {conflicts.map((conflict) => (
                  <li
                    key={conflict.reviewer_id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-az-sm border border-az-line bg-az-surface px-2 py-1.5"
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold text-az-ink">
                        {conflict.reviewer_name}
                      </p>
                      <p className="text-[10px] text-az-muted">
                        {conflict.reason}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => void removeConflict(conflict.reviewer_id)}
                      disabled={conflictBusy}
                    >
                      إزالة
                    </Button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-[11px] leading-5 text-az-muted">
                لا توجد تعارضات مسجلة لهذا البحث.
              </p>
            )}

            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <Field id="conflict-reviewer" label="المحكّم">
                <Select
                  id="conflict-reviewer"
                  value={conflictReviewer}
                  onChange={(event) => setConflictReviewer(event.target.value)}
                  disabled={conflictBusy}
                >
                  <option value="">— اختر —</option>
                  {candidates.map((candidate) => (
                    <option key={candidate.id} value={candidate.id}>
                      {candidate.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field id="conflict-reason" label="سبب التعارض">
                <Input
                  id="conflict-reason"
                  value={conflictReason}
                  onChange={(event) => setConflictReason(event.target.value)}
                  disabled={conflictBusy}
                  placeholder="مشرف سابق / نفس القسم…"
                />
              </Field>
            </div>
            <Button
              size="sm"
              variant="outline"
              className="mt-2"
              onClick={() => void addConflict()}
              disabled={conflictBusy}
            >
              إضافة تعارض
            </Button>
          </div>

          <Field
            id="publication-anon-file"
            label="ملف التحكيم المجهول"
            hint="اسم الملف المخزّن مسبقًا في المنصة (مطلوب قبل الإسناد)."
          >
            <div className="flex gap-2">
              <Input
                id="publication-anon-file"
                dir="ltr"
                value={anonFile}
                onChange={(event) => setAnonFile(event.target.value)}
                placeholder="manuscript-anon.pdf"
                disabled={assignBusy}
              />
              <Button
                size="sm"
                variant="outline"
                onClick={() => void saveAnonymizedFile()}
                disabled={assignBusy}
                className="shrink-0"
              >
                حفظ الملف
              </Button>
            </div>
          </Field>

          <p className="text-[11px] leading-5 text-az-muted">
            الإسناد يتطلب ملف تحكيم مجهولًا ومؤهلات تحكيم مسجلة للمحكّمين وفق
            قواعد المنصة.
          </p>
        </div>
      </Modal>

      {/* Owner: editorial decision */}
      <Modal
        open={decisionTarget !== null}
        onClose={() => {
          if (!decisionBusy) setDecisionTarget(null);
        }}
        title="قرار التحرير"
        description={decisionTarget?.title}
        closeOnBackdrop={!decisionBusy}
        closeOnEscape={!decisionBusy}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setDecisionTarget(null)}
              disabled={decisionBusy}
            >
              إلغاء
            </Button>
            <Button
              onClick={() => void saveDecision()}
              disabled={decisionBusy}
              aria-busy={decisionBusy}
            >
              {decisionBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Gavel className="h-4 w-4" aria-hidden="true" />
              )}
              حفظ القرار
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {decisionError ? (
            <p
              role="alert"
              className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs text-az-danger"
            >
              {decisionError}
            </p>
          ) : null}

          {decisionTarget ? (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-az-muted">
              <Pill tone={statusMeta(decisionTarget.status).tone} size="sm">
                {statusMeta(decisionTarget.status).label}
              </Pill>
              {decisionTarget.author_name ? (
                <span>المؤلف: {decisionTarget.author_name}</span>
              ) : null}
              {decisionTarget.final_total_score !== null ? (
                <span>
                  معدل التحكيم: {formatCount(decisionTarget.final_total_score)}
                  /50
                </span>
              ) : null}
            </div>
          ) : null}

          <Field id="publication-decision-status" label="القرار" required>
            <Select
              id="publication-decision-status"
              value={decisionStatus}
              onChange={(event) =>
                setDecisionStatus(
                  event.target.value as PublicationDecisionStatus,
                )
              }
              disabled={decisionBusy}
            >
              <option value="accepted">قبول</option>
              <option value="revisions">طلب تعديلات</option>
              <option value="rejected">رفض</option>
              <option
                value="published"
                disabled={decisionTarget?.status !== "accepted"}
              >
                نشر
              </option>
            </Select>
          </Field>

          <Field
            id="publication-decision-note"
            label="ملاحظة القرار"
            hint="تظهر للمؤلف في لوحة «أبحاثي»."
          >
            <Textarea
              id="publication-decision-note"
              rows={4}
              value={decisionNote}
              onChange={(event) => setDecisionNote(event.target.value)}
              disabled={decisionBusy}
            />
          </Field>

          <p className="rounded-az-sm border border-dashed border-az-line bg-az-subtle px-3 py-2 text-[11px] leading-5 text-az-muted">
            لا يمكن النشر قبل القبول. عند النشر يُسجَّل تاريخ النشر ويظهر البحث
            للقرّاء في الكتالوج العام لاحقًا.
          </p>
        </div>
      </Modal>

      {/* Reviewer: decision */}
      <Modal
        open={reviewTarget !== null}
        onClose={() => {
          if (!reviewBusy) setReviewTarget(null);
        }}
        title={blob?.title || "مراجعة البحث"}
        description={
          reviewTarget
            ? `الجولة ${formatCount(reviewTarget.round)} · تحكيم سري مزدوج`
            : undefined
        }
        size="lg"
        closeOnBackdrop={!reviewBusy}
        closeOnEscape={!reviewBusy}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setReviewTarget(null)}
              disabled={reviewBusy}
            >
              إلغاء
            </Button>
            <Button
              onClick={() => void submitReview()}
              disabled={reviewBusy || !blob}
              aria-busy={reviewBusy}
            >
              {reviewBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="h-4 w-4" aria-hidden="true" />
              )}
              حفظ قرار التحكيم
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {reviewError ? (
            <p
              role="alert"
              className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs text-az-danger"
            >
              {reviewError}
            </p>
          ) : null}

          {blobError ? (
            <EmptyState
              icon={WifiOff}
              title="تعذّر تحميل الملف"
              description={blobError}
            />
          ) : blob === null ? (
            <div className="space-y-2">
              <Skeleton className="h-6 w-2/3" />
              <Skeleton className="h-24 w-full" />
            </div>
          ) : (
            <>
              {blob.abstract_ar ? (
                <div>
                  <h3 className="text-xs font-bold text-az-ink">
                    الملخص العربي
                  </h3>
                  <p className="mt-1 whitespace-pre-wrap text-xs leading-6 text-az-muted">
                    {blob.abstract_ar}
                  </p>
                </div>
              ) : null}
              {blob.abstract_en ? (
                <div>
                  <h3 className="text-xs font-bold text-az-ink">
                    Abstract (EN)
                  </h3>
                  <p
                    dir="ltr"
                    className="mt-1 whitespace-pre-wrap text-left text-xs leading-6 text-az-muted"
                  >
                    {blob.abstract_en}
                  </p>
                </div>
              ) : null}
              {blob.file ? (
                <p className="text-[11px] text-az-muted">
                  ملف التحكيم:{" "}
                  <span dir="ltr" className="font-semibold">
                    {blob.file}
                  </span>
                </p>
              ) : null}

              <div className="grid gap-3 sm:grid-cols-2">
                {SCORE_AXES.map((axis) => (
                  <Field
                    key={axis}
                    id={`score-${axis}`}
                    label={AXIS_LABELS[axis] ?? axis}
                  >
                    <Input
                      id={`score-${axis}`}
                      type="number"
                      min={0}
                      max={10}
                      step={0.5}
                      value={scores[axis] ?? "5"}
                      onChange={(event) =>
                        setScores((current) => ({
                          ...current,
                          [axis]: event.target.value,
                        }))
                      }
                      disabled={reviewBusy}
                    />
                  </Field>
                ))}
              </div>

              <Field id="review-recommendation" label="التوصية" required>
                <Select
                  id="review-recommendation"
                  value={recommendation}
                  onChange={(event) => setRecommendation(event.target.value)}
                  disabled={reviewBusy}
                >
                  {RECOMMENDATIONS.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field id="review-notes" label="ملاحظات المحكّم">
                <Textarea
                  id="review-notes"
                  rows={3}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  disabled={reviewBusy}
                  placeholder="ملاحظات سرية تظهر للمحرر"
                />
              </Field>
            </>
          )}
        </div>
      </Modal>

      <Modal
        open={submitOpen}
        onClose={() => {
          if (!submitBusy) setSubmitOpen(false);
        }}
        title="تقديم بحث"
        size="lg"
        closeOnBackdrop={!submitBusy}
        closeOnEscape={!submitBusy}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setSubmitOpen(false)}
              disabled={submitBusy}
            >
              إلغاء
            </Button>
            <Button
              onClick={() => void saveSubmission()}
              disabled={submitBusy}
              aria-busy={submitBusy}
            >
              {submitBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Upload className="h-4 w-4" aria-hidden="true" />
              )}
              تقديم البحث
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {submitError ? (
            <p
              role="alert"
              className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs leading-5 text-az-danger"
            >
              {submitError}
            </p>
          ) : null}

          <Field id="submit-title" label="عنوان البحث" required>
            <Input
              id="submit-title"
              value={submitTitle}
              onChange={(event) => setSubmitTitle(event.target.value)}
              disabled={submitBusy}
              maxLength={250}
            />
          </Field>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field id="submit-abstract-ar" label="الملخص العربي">
              <Textarea
                id="submit-abstract-ar"
                rows={4}
                value={submitAbstractAr}
                onChange={(event) => setSubmitAbstractAr(event.target.value)}
                disabled={submitBusy}
              />
            </Field>
            <Field id="submit-abstract-en" label="Abstract (EN)">
              <Textarea
                id="submit-abstract-en"
                rows={4}
                value={submitAbstractEn}
                onChange={(event) => setSubmitAbstractEn(event.target.value)}
                disabled={submitBusy}
                dir="ltr"
                className="text-left"
              />
            </Field>
          </div>

          <Field id="submit-keywords" label="الكلمات المفتاحية">
            <Input
              id="submit-keywords"
              value={submitKeywords}
              onChange={(event) => setSubmitKeywords(event.target.value)}
              disabled={submitBusy}
              placeholder="قانون، عقد، التزام…"
            />
          </Field>

          <Field
            id="submit-file"
            label="ملف البحث (PDF/DOCX حتى 25MB)"
            required
          >
            <Input
              id="submit-file"
              type="file"
              accept=".pdf,.doc,.docx"
              onChange={(event) =>
                setSubmitFile(event.target.files?.[0] ?? null)
              }
              disabled={submitBusy}
            />
            {submitFile ? (
              <p className="mt-1 text-[10px] text-az-muted">
                {submitFile.name} · {Math.round(submitFile.size / 1024)} KB
              </p>
            ) : null}
          </Field>

          <p className="rounded-az-sm border border-dashed border-az-line bg-az-subtle px-3 py-2 text-[11px] leading-5 text-az-muted">
            بعد التقديم يظهر البحث في قائمة أبحاثك بحالة «مُقدَّم»، ثم يتولى المالك
            إسناد المحكّمين.
          </p>
        </div>
      </Modal>

      <Modal
        open={revisionTarget !== null}
        onClose={() => {
          if (!revisionBusy) setRevisionTarget(null);
        }}
        title="تقديم نسخة معدلة"
        description={revisionTarget?.title}
        closeOnBackdrop={!revisionBusy}
        closeOnEscape={!revisionBusy}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setRevisionTarget(null)}
              disabled={revisionBusy}
            >
              إلغاء
            </Button>
            <Button
              onClick={() => void saveRevision()}
              disabled={revisionBusy}
              aria-busy={revisionBusy}
            >
              {revisionBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Upload className="h-4 w-4" aria-hidden="true" />
              )}
              إرسال النسخة المعدلة
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {revisionError ? (
            <p
              role="alert"
              className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs leading-5 text-az-danger"
            >
              {revisionError}
            </p>
          ) : null}

          {revisionTarget?.decision_note ? (
            <div className="rounded-az-sm border border-az-warn/25 bg-az-warn-bg px-3 py-2 text-[11px] leading-6 text-az-warn">
              <span className="font-bold">المطلوب من المحرر: </span>
              {revisionTarget.decision_note}
            </div>
          ) : null}

          <Field id="revision-note" label="ملاحظتك على التعديلات">
            <Textarea
              id="revision-note"
              rows={3}
              value={revisionNote}
              onChange={(event) => setRevisionNote(event.target.value)}
              disabled={revisionBusy}
              placeholder="اشرح ما تم تعديله باختصار…"
            />
          </Field>

          <Field
            id="revision-file"
            label="ملف النسخة المعدلة (PDF/DOCX حتى 25MB)"
            required
          >
            <Input
              id="revision-file"
              type="file"
              accept=".pdf,.doc,.docx"
              onChange={(event) =>
                setRevisionFile(event.target.files?.[0] ?? null)
              }
              disabled={revisionBusy}
            />
            {revisionFile ? (
              <p className="mt-1 text-[10px] text-az-muted">
                {revisionFile.name} · {Math.round(revisionFile.size / 1024)} KB
              </p>
            ) : null}
          </Field>

          <p className="rounded-az-sm border border-dashed border-az-line bg-az-subtle px-3 py-2 text-[11px] leading-5 text-az-muted">
            بعد الإرسال يعود البحث إلى حالة «مُقدَّم» ليفحصه المحرر من جديد،
            وتُحفظ النسخة الجديدة في سجل النسخ.
          </p>
        </div>
      </Modal>

      <Modal
        open={extendTarget !== null}
        onClose={() => {
          if (!extendBusy) setExtendTarget(null);
        }}
        title="تمديد مهلة التحكيم"
        description={extendTarget?.title}
        closeOnBackdrop={!extendBusy}
        closeOnEscape={!extendBusy}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setExtendTarget(null)}
              disabled={extendBusy}
            >
              إلغاء
            </Button>
            <Button
              onClick={() => void saveExtend()}
              disabled={extendBusy}
              aria-busy={extendBusy}
            >
              {extendBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <CalendarClock className="h-4 w-4" aria-hidden="true" />
              )}
              تمديد
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {extendError ? (
            <p
              role="alert"
              className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs text-az-danger"
            >
              {extendError}
            </p>
          ) : null}

          {extendTarget?.decision_deadline_at ? (
            <p className="text-[11px] text-az-muted">
              المهلة الحالية:{" "}
              {formatAbsoluteTime(extendTarget.decision_deadline_at)}
            </p>
          ) : null}

          <Field id="extend-days" label="عدد الأيام الإضافية" required>
            <Input
              id="extend-days"
              type="number"
              min={1}
              max={90}
              value={extendDays}
              onChange={(event) => setExtendDays(event.target.value)}
              disabled={extendBusy}
            />
          </Field>
        </div>
      </Modal>

      <Modal
        open={reassignTarget !== null}
        onClose={() => {
          if (!reassignBusy) setReassignTarget(null);
        }}
        title="إعادة إسناد محكّم"
        description={reassignTarget?.title}
        closeOnBackdrop={!reassignBusy}
        closeOnEscape={!reassignBusy}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setReassignTarget(null)}
              disabled={reassignBusy}
            >
              إلغاء
            </Button>
            <Button
              onClick={() => void saveReassign()}
              disabled={reassignBusy}
              aria-busy={reassignBusy}
            >
              {reassignBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <UserCog className="h-4 w-4" aria-hidden="true" />
              )}
              إعادة الإسناد
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {reassignError ? (
            <p
              role="alert"
              className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs text-az-danger"
            >
              {reassignError}
            </p>
          ) : null}

          <div className="flex flex-wrap gap-1.5 text-[11px] text-az-muted">
            {reassignTarget?.reviewer1_name ? (
              <span>الأول: {reassignTarget.reviewer1_name}</span>
            ) : null}
            {reassignTarget?.reviewer2_name ? (
              <span>الثاني: {reassignTarget.reviewer2_name}</span>
            ) : null}
          </div>

          <Field id="reassign-slot" label="الموقع" required>
            <Select
              id="reassign-slot"
              value={reassignSlot}
              onChange={(event) =>
                setReassignSlot(event.target.value === "2" ? "2" : "1")
              }
              disabled={reassignBusy}
            >
              <option value="1">المحكّم الأول</option>
              <option value="2">المحكّم الثاني</option>
            </Select>
          </Field>

          <Field id="reassign-reviewer" label="المحكّم البديل" required>
            <Select
              id="reassign-reviewer"
              value={reassignReviewerId}
              onChange={(event) =>
                setReassignReviewerId(event.target.value)
              }
              disabled={reassignBusy}
            >
              <option value="">— اختر —</option>
              {eligibleReviewers.map((candidate) => (
                <option key={candidate.id} value={candidate.id}>
                  {candidate.name} — {candidate.academic_rank}
                </option>
              ))}
            </Select>
          </Field>

          <p className="rounded-az-sm border border-dashed border-az-line bg-az-subtle px-3 py-2 text-[11px] leading-5 text-az-muted">
            لا يمكن إعادة الإسناد إذا سجّل المحكّم الحالي قراره أو اكتمل
            التحكيم. يُرسل إشعار للمحكّم الجديد تلقائيًا.
          </p>
        </div>
      </Modal>
    </div>
  );
}
